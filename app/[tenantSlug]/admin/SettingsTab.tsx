'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Tenant } from '@/types/database';

type Props = { tenant: Tenant };

export function SettingsTab({ tenant }: Props) {
  const [form, setForm] = useState({
    name: tenant.name,
    description: tenant.description ?? '',
    brand_color: tenant.brand_color ?? '#92400e',
    map_style: tenant.map_style ?? 'mapbox://styles/mapbox/streets-v12',
    default_lat: tenant.default_lat.toString(),
    default_lng: tenant.default_lng.toString(),
    default_zoom: tenant.default_zoom.toString(),
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function set(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    const supabase = createClient();
    await supabase.from('tenants').update({
      name: form.name,
      description: form.description || null,
      brand_color: form.brand_color,
      map_style: form.map_style,
      default_lat: parseFloat(form.default_lat),
      default_lng: parseFloat(form.default_lng),
      default_zoom: parseInt(form.default_zoom),
    }).eq('id', tenant.id);
    setSaving(false);
    setSaved(true);
  }

  return (
    <div className="space-y-4">
      <Field label="Guide name">
        <input value={form.name} onChange={(e) => set('name', e.target.value)} className="input" />
      </Field>
      <Field label="Description">
        <textarea value={form.description} onChange={(e) => set('description', e.target.value)}
          rows={3} className="input resize-none" />
      </Field>
      <Field label="Brand colour">
        <div className="flex items-center gap-2">
          <input type="color" value={form.brand_color}
            onChange={(e) => set('brand_color', e.target.value)}
            className="w-10 h-10 rounded-lg border border-stone-300 cursor-pointer p-1" />
          <input value={form.brand_color} onChange={(e) => set('brand_color', e.target.value)}
            className="input flex-1 text-sm font-mono" />
        </div>
      </Field>
      <Field label="Mapbox style URL">
        <input value={form.map_style} onChange={(e) => set('map_style', e.target.value)}
          className="input text-sm font-mono" placeholder="mapbox://styles/…" />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Default lat">
          <input type="number" step="any" value={form.default_lat}
            onChange={(e) => set('default_lat', e.target.value)} className="input text-sm" />
        </Field>
        <Field label="Default lng">
          <input type="number" step="any" value={form.default_lng}
            onChange={(e) => set('default_lng', e.target.value)} className="input text-sm" />
        </Field>
        <Field label="Default zoom">
          <input type="number" min={1} max={20} value={form.default_zoom}
            onChange={(e) => set('default_zoom', e.target.value)} className="input text-sm" />
        </Field>
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="w-full py-3 rounded-full bg-stone-900 text-white text-sm font-medium disabled:opacity-50 mt-2"
      >
        {saving ? 'Saving…' : saved ? 'Saved ✓' : 'Save settings'}
      </button>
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
