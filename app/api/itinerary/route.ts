// ============================================================================
// Gemini itinerary endpoint with Mapbox Directions
// ============================================================================

import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

function getGenAI() {
  return new GoogleGenAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY! });
}

function getSupabase() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

// ----------------------------------------------------------------------------
// Response schema
// ----------------------------------------------------------------------------
const itinerarySchema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'A one-sentence editorial summary of the day, in the voice of a confident local guide.',
    },
    travelMode: {
      type: Type.STRING,
      enum: ['walking', 'driving', 'cycling'],
      description: 'Primary travel mode, chosen based on distances. Use cycling sparingly.',
    },
    stops: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          locationId: { type: Type.STRING },
          suggestedTime: { type: Type.STRING, description: '24-hour HH:MM' },
          durationMinutes: { type: Type.INTEGER },
          reasoning: { type: Type.STRING, description: 'One editorial sentence.' },
        },
        required: ['locationId', 'suggestedTime', 'durationMinutes', 'reasoning'],
      },
    },
  },
  required: ['summary', 'travelMode', 'stops'],
};

// ----------------------------------------------------------------------------
// Prompts
// ----------------------------------------------------------------------------
function buildSystemPrompt(tenantName: string): string {
  return `You are an editorial concierge for ${tenantName}. You plan thoughtful days from a fixed set of curated locations.

RULES:
1. Only use locationIds from the supplied LOCATIONS list. Never invent IDs.
2. Return between 3 and 6 stops.
3. Match the user's intent precisely. If they ask for "a swim on the south coast followed by traditional fish cutters", the FIRST stop must be a beach in the south, and the SECOND must be a place serving fish cutters. Read tags, neighbourhood, and short_description carefully.
4. Cluster geographically. Minimise back-tracking. Use lat/lng to plan a sensible route.
5. Respect opening_hours when a date is provided. Skip locations closed at the suggested time.
6. Sequence times realistically — leave travel time between stops based on travelMode.
7. The reasoning field is one sentence, editorial in tone — like a friend recommending. No exclamation marks, no "you'll love it", no fluff.
8. The summary frames the day as a coherent arc in one sentence.

Choose travelMode:
- walking if all stops are within ~2km
- driving for larger distances
- cycling only if the location context suggests it

Output strictly matches the JSON schema. No markdown, no preamble.`;
}

type LocationContext = {
  id: string;
  name: string;
  type: string;
  lat: number;
  lng: number;
  neighbourhood: string | null;
  short_description: string | null;
  tags: string[];
  opening_hours: Record<string, string> | null;
};

function buildUserPrompt(
  userPrompt: string,
  date: string | undefined,
  locations: LocationContext[],
  startLocation?: { lat: number; lng: number }
): string {
  const dateNote = date
    ? `Date: ${date} — factor in opening hours for this day.`
    : 'No specific date — assume locations are open.';

  const startNote = startLocation
    ? `User's starting point: lat ${startLocation.lat}, lng ${startLocation.lng}.`
    : 'No starting point — start from the most logical first stop.';

  return `USER REQUEST:
"${userPrompt}"

${dateNote}
${startNote}

LOCATIONS (only use these IDs):
${JSON.stringify(locations)}

Plan the day. Return JSON matching the schema.`;
}

// ----------------------------------------------------------------------------
// Mapbox Directions
// ----------------------------------------------------------------------------
type DirectionsResult = {
  geometry: GeoJSON.LineString;
  distanceMeters: number;
  durationSeconds: number;
  legs: Array<{ distanceMeters: number; durationSeconds: number }>;
};

async function fetchDirections(
  coordinates: Array<[number, number]>,
  travelMode: 'walking' | 'driving' | 'cycling'
): Promise<DirectionsResult | null> {
  if (coordinates.length < 2) return null;

  const profile = travelMode === 'driving' ? 'driving-traffic' : travelMode;
  const coordsStr = coordinates.map((c) => `${c[0]},${c[1]}`).join(';');
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/${profile}/${coordsStr}` +
    `?geometries=geojson&overview=full&access_token=${process.env.MAPBOX_TOKEN}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const route = data.routes?.[0];
    if (!route) return null;

    return {
      geometry: route.geometry,
      distanceMeters: route.distance,
      durationSeconds: route.duration,
      legs: route.legs.map((l: { distance: number; duration: number }) => ({
        distanceMeters: l.distance,
        durationSeconds: l.duration,
      })),
    };
  } catch {
    return null;
  }
}

// ----------------------------------------------------------------------------
// POST handler
// ----------------------------------------------------------------------------
export async function POST(req: NextRequest) {
  const genAI = getGenAI();
  const supabase = getSupabase();

  try {
    const body = await req.json();
    const { tenantId, prompt, date, startLocation, sessionId, userId } = body;

    if (!tenantId || !prompt) {
      return NextResponse.json({ error: 'tenantId and prompt are required' }, { status: 400 });
    }

    // 1. Fetch tenant + published locations in parallel
    const [{ data: tenant }, { data: locations, error: locError }] = await Promise.all([
      supabase
        .from('tenants')
        .select('id, name')
        .eq('id', tenantId)
        .eq('is_published', true)
        .single(),
      supabase
        .from('locations')
        .select(`
          id, name, type, lat, lng, neighbourhood, short_description, tags, opening_hours, address,
          location_images ( url, alt, sort_order )
        `)
        .eq('tenant_id', tenantId)
        .eq('is_published', true),
    ]);

    if (!tenant) return NextResponse.json({ error: 'Tenant not found' }, { status: 404 });

    if (locError || !locations || locations.length === 0) {
      return NextResponse.json({ error: 'No locations available' }, { status: 404 });
    }

    const leanLocations: LocationContext[] = locations.map((l) => ({
      id: l.id,
      name: l.name,
      type: l.type,
      lat: l.lat,
      lng: l.lng,
      neighbourhood: l.neighbourhood,
      short_description: l.short_description,
      tags: l.tags,
      opening_hours: l.opening_hours as Record<string, string> | null,
    }));

    const validIds = new Set(locations.map((l) => l.id));

    // 3. Call Gemini 2.5 Flash via new @google/genai SDK
    const userPromptText = buildUserPrompt(prompt, date, leanLocations, startLocation);
    const systemInstruction = buildSystemPrompt(tenant.name);

    let parsed: {
      summary: string;
      travelMode: 'walking' | 'driving' | 'cycling';
      stops: Array<{ locationId: string; suggestedTime: string; durationMinutes: number; reasoning: string }>;
    } | null = null;
    let attempt = 0;

    while (attempt < 2) {
      attempt++;
      const result = await genAI.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: userPromptText,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: itinerarySchema,
          temperature: 0.7,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      const text = result.text ?? '';

      try {
        parsed = JSON.parse(text);
      } catch {
        if (attempt >= 2) {
          return NextResponse.json({ error: 'AI returned invalid JSON' }, { status: 502 });
        }
        continue;
      }

      const invalidStop = parsed!.stops?.find((s) => !validIds.has(s.locationId));
      if (!invalidStop) break;
      if (attempt >= 2) {
        return NextResponse.json({ error: 'AI hallucinated location IDs' }, { status: 502 });
      }
    }

    if (!parsed) return NextResponse.json({ error: 'Failed to generate itinerary' }, { status: 502 });

    // 4. Hydrate stops with full location data + primary image
    const hydratedStops = parsed.stops.map((stop) => {
      const loc = locations.find((l) => l.id === stop.locationId)!;
      const sortedImages = ([...(loc.location_images || [])]).sort(
        (a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order
      );
      const primaryImage = (sortedImages[0] as { url: string } | undefined)?.url ?? null;

      return {
        ...stop,
        location: {
          id: loc.id,
          name: loc.name,
          type: loc.type,
          neighbourhood: loc.neighbourhood,
          short_description: loc.short_description,
          address: loc.address,
          lat: loc.lat,
          lng: loc.lng,
          primaryImage,
          imageAlt: (sortedImages[0] as { alt: string } | undefined)?.alt ?? loc.name,
        },
      };
    });

    // 5. Fetch Mapbox directions
    const coords: Array<[number, number]> = [];
    if (startLocation) coords.push([startLocation.lng, startLocation.lat]);
    hydratedStops.forEach((s) => coords.push([s.location.lng, s.location.lat]));

    const directions = await fetchDirections(coords, parsed.travelMode);

    if (directions) {
      const expectedLegs = coords.length - 1;
      if (directions.legs.length === expectedLegs) {
        hydratedStops.forEach((stop, i) => {
          const legIndex = startLocation ? i : i - 1;
          if (legIndex >= 0 && directions.legs[legIndex]) {
            (stop as typeof stop & { travelToHere?: { distanceMeters: number; durationSeconds: number } }).travelToHere = {
              distanceMeters: directions.legs[legIndex].distanceMeters,
              durationSeconds: directions.legs[legIndex].durationSeconds,
            };
          }
        });
      }
    }

    // 6. Persist
    const { data: itinerary } = await supabase
      .from('itineraries')
      .insert({
        tenant_id: tenantId,
        user_id: userId ?? null,
        session_id: userId ? null : sessionId,
        prompt,
        date: date ?? null,
        stops: parsed.stops,
        travel_mode: parsed.travelMode,
        summary: parsed.summary,
      })
      .select('id, share_slug')
      .single();

    return NextResponse.json({
      id: itinerary?.id,
      shareSlug: itinerary?.share_slug,
      summary: parsed.summary,
      travelMode: parsed.travelMode,
      stops: hydratedStops,
      route: directions
        ? {
            geometry: directions.geometry,
            distanceMeters: directions.distanceMeters,
            durationSeconds: directions.durationSeconds,
          }
        : null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Itinerary endpoint error:', message, err);

    // Surface rate-limit errors with the retry delay
    if (message.includes('429') || message.includes('Too Many Requests') || message.includes('quota')) {
      const retryMatch = message.match(/retry.*?(\d+)s/i) ?? message.match(/(\d+)\.?\d*s/);
      const retrySeconds = retryMatch ? Math.ceil(Number(retryMatch[1])) : 60;
      return NextResponse.json(
        { error: `AI quota reached — try again in ${retrySeconds} seconds.` },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: 'Internal error', detail: message },
      { status: 500 }
    );
  }
}
