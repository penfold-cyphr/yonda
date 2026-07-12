'use client';

import { useState } from 'react';
import { ArrowLeft, MapPin } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import Map, { Marker } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import type { Tenant, Location, LocationWithImages } from '@/types/database';

const TYPES = ['restaurant', 'beach', 'bar', 'viewpoint', 'activity', 'shop', 'cafe', 'hotel'];

type Props = {
  tenant: Tenant;
  location: LocationWithImages | null;
  onSave: (loc: Location) => void;
  onCancel: () => void;
};

export function LocationForm({ tenant, location, onSave, onCancel }: Props) {
  const isNew = !location;
  const [form, setForm] = useState({
    name: location?.name ?? '',
    type: location?.type ?? 'restaurant',
    short_description: location?.short_description ?? '',
    description: location?.description ?? '',
    address: location?.address ?? '',
    neighbourhood: location?.neighbourhood ?? '',
    lat: location?.lat ?? tenant.default_lat,
    lng: location?.lng ?? tenant.default_lng,
    tags: location?.tags.join(', ') ?? '',
    price_level: location?.price_level?.toString() ?? '',
    website: location?.website ?? '',
    phone: location?.phone ?? '',
    featured: location?.featured ?? false,
    is_published: location?.is_published ?? true,
    sequence: location?.sequence?.toString() ?? '',
    show_hours: location?.show_hours ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function set(key: string, value: string | boolean | number) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    if (!form.name.trim()) { setError('Name is required'); return; }
    setSaving(true);
    setError('');

    const payload = {
      tenant_id: tenant.id,
      name: form.name.trim(),
      type: form.type,
      short_description: form.short_description.trim() || null,
      description: form.description.trim() || null,
      address: form.address.trim() || null,
      neighbourhood: form.neighbourhood.trim() || null,
      lat: Number(form.lat),
      lng: Number(form.lng),
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      price_level: form.price_level ? Number(form.price_level) : null,
      website: form.website.trim() || null,
      phone: form.phone.trim() || null,
      featured: form.featured,
      is_published: form.is_published,
      sequence: form.sequence ? Number(form.sequence) : null,
      show_hours: form.show_hours,
    };

    const supabase = createClient();
    let data: Location | null = null;

    if (isNew) {
      const { data: created, error: err } = await supabase
        .from('locations')
        .insert(payload)
        .select('*')
        .single();
      if (err) { setError(err.message); setSaving(false); return; }
      data = created;
    } else {
      const { data: updated, error: err } = await supabase
        .from('locations')
        .update(payload)
        .eq('id', location.id)
        .select('*')
        .single();
      if (err) { setError(err.message); setSaving(false); return; }
      data = updated;
    }

    setSaving(false);
    onSave(data!);
  }

  return (
    <div>
      <button
        onClick={onCancel}
        className="flex items-center gap-2 text-sm text-stone-500 hover:text-stone-700 mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to locations
      </button>

      <h2 className="font-serif text-xl font-semibold text-stone-900 mb-5">
        {isNew ? 'New location' : `Edit: ${location.name}`}
      </h2>

      <div className="space-y-4">
        <Field label="Name *">
          <input value={form.name} onChange={(e) => set('name', e.target.value)}
            className="input" placeholder="Es Trenc" />
        </Field>

        <Field label="Type">
          <select value={form.type} onChange={(e) => set('type', e.target.value)} className="input">
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>

        <Field label="Short description">
          <input value={form.short_description} onChange={(e) => set('short_description', e.target.value)}
            className="input" placeholder="One-line editorial description" />
        </Field>

        <Field label="Full description">
          <textarea value={form.description} onChange={(e) => set('description', e.target.value)}
            rows={4} className="input resize-none" placeholder="Longer editorial copy…" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Neighbourhood">
            <input value={form.neighbourhood} onChange={(e) => set('neighbourhood', e.target.value)}
              className="input" placeholder="Old Town" />
          </Field>
          <Field label="Price level (1–4)">
            <input type="number" min={1} max={4} value={form.price_level}
              onChange={(e) => set('price_level', e.target.value)} className="input" />
          </Field>
        </div>

        <Field label="Address">
          <input value={form.address} onChange={(e) => set('address', e.target.value)}
            className="input" placeholder="Carrer de…" />
        </Field>

        <Field label="Tags (comma-separated)">
          <input value={form.tags} onChange={(e) => set('tags', e.target.value)}
            className="input" placeholder="beach, swimming, nature" />
        </Field>

        {tenant.guide_type === 'route' && (
          <Field label="Stop order">
            <input type="number" min={1} value={form.sequence}
              onChange={(e) => set('sequence', e.target.value)} className="input"
              placeholder="1" />
            <p className="text-xs text-stone-400 mt-1">
              Position in the route — stop 1 comes first, and so on.
            </p>
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Field label="Website">
            <input value={form.website} onChange={(e) => set('website', e.target.value)}
              className="input" placeholder="https://…" />
          </Field>
          <Field label="Phone">
            <input value={form.phone} onChange={(e) => set('phone', e.target.value)}
              className="input" placeholder="+34 …" />
          </Field>
        </div>

        {/* Map picker */}
        <Field label="Location (click map to set pin)">
          <div className="rounded-xl overflow-hidden border border-stone-200 h-56">
            <Map
              mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
              mapStyle="mapbox://styles/mapbox/streets-v12"
              initialViewState={{ longitude: form.lng, latitude: form.lat, zoom: 12 }}
              style={{ width: '100%', height: '100%' }}
              onClick={(e) => {
                set('lat', e.lngLat.lat);
                set('lng', e.lngLat.lng);
              }}
            >
              <Marker longitude={form.lng} latitude={form.lat} anchor="bottom">
                <MapPin className="w-6 h-6 text-amber-700 fill-amber-700" />
              </Marker>
            </Map>
          </div>
          <div className="flex gap-2 mt-2">
            <input type="number" step="any" value={form.lat} onChange={(e) => set('lat', parseFloat(e.target.value))}
              className="input text-xs" placeholder="lat" />
            <input type="number" step="any" value={form.lng} onChange={(e) => set('lng', parseFloat(e.target.value))}
              className="input text-xs" placeholder="lng" />
          </div>
        </Field>

        <div className="flex items-center gap-6">
          <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)}
              className="rounded border-stone-300" />
            Featured
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
            <input type="checkbox" checked={form.is_published} onChange={(e) => set('is_published', e.target.checked)}
              className="rounded border-stone-300" />
            Published
          </label>
        </div>

        <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer">
          <input type="checkbox" checked={form.show_hours} onChange={(e) => set('show_hours', e.target.checked)}
            className="rounded border-stone-300" />
          Show opening hours
        </label>
        <p className="text-xs text-stone-400 -mt-3">
          Only turn this on if the hours are genuinely useful to a visitor — skip it for spots that are simply always open.
        </p>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-2 pt-2">
          <button onClick={onCancel}
            className="flex-1 py-3 rounded-full border border-stone-300 text-stone-700 text-sm font-medium">
            Cancel
          </button>
          <button onClick={save} disabled={saving}
            className="flex-1 py-3 rounded-full bg-stone-900 text-white text-sm font-medium disabled:opacity-50">
            {saving ? 'Saving…' : 'Save location'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-semibold text-stone-500 uppercase tracking-wide block mb-1">
        {label}
      </label>
      {children}
    </div>
  );
}
