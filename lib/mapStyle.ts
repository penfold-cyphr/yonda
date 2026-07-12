export type LightPreset = 'dawn' | 'day' | 'dusk' | 'night';

// Mapbox Standard has no built-in "auto" lightPreset — it only exposes the
// four fixed values (dawn/day/dusk/night) and expects the app to pick one
// from local time. https://docs.mapbox.com/style-spec/guides/the-standard-style/
export function lightPresetForHour(hour: number): LightPreset {
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'dusk';
  return 'night';
}

export function currentLightPreset(): LightPreset {
  return lightPresetForHour(new Date().getHours());
}

// Auto-tilt as the user zooms in — flat for browsing the world/region,
// tilted enough at street level to read 3D buildings and terrain relief.
export function pitchForZoom(zoom: number) {
  const MIN_ZOOM = 12;
  const MAX_ZOOM = 16;
  const MAX_PITCH = 55;
  if (zoom <= MIN_ZOOM) return 0;
  if (zoom >= MAX_ZOOM) return MAX_PITCH;
  return ((zoom - MIN_ZOOM) / (MAX_ZOOM - MIN_ZOOM)) * MAX_PITCH;
}
