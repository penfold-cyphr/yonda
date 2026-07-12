'use client';

import { useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Tenant, LocationWithImages } from '@/types/database';
import { LocationForm } from './LocationForm';

type Props = {
  tenant: Tenant;
  locations: LocationWithImages[];
};

const TYPE_LABELS: Record<string, string> = {
  restaurant: 'Restaurant', beach: 'Beach', bar: 'Bar', viewpoint: 'Viewpoint',
  activity: 'Activity', shop: 'Shop', cafe: 'Café', hotel: 'Hotel',
};

export function LocationsTab({ tenant, locations }: Props) {
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [list, setList] = useState(locations);
  const router = useRouter();
  const isRoute = tenant.guide_type === 'route';

  const sortedList = isRoute
    ? [...list].sort((a, b) => (a.sequence ?? Infinity) - (b.sequence ?? Infinity))
    : list;

  async function togglePublished(loc: LocationWithImages) {
    const supabase = createClient();
    await supabase.from('locations').update({ is_published: !loc.is_published }).eq('id', loc.id);
    setList((prev) => prev.map((l) => l.id === loc.id ? { ...l, is_published: !l.is_published } : l));
  }

  async function deleteLocation(id: string) {
    if (!confirm('Delete this location?')) return;
    const supabase = createClient();
    await supabase.from('locations').delete().eq('id', id);
    setList((prev) => prev.filter((l) => l.id !== id));
  }

  if (editingId !== null) {
    const editing = editingId === 'new' ? null : list.find((l) => l.id === editingId) ?? null;
    return (
      <LocationForm
        tenant={tenant}
        location={editing}
        onSave={(saved) => {
          if (editingId === 'new') {
            setList((prev) => [...prev, saved as LocationWithImages]);
          } else {
            setList((prev) => prev.map((l) => l.id === saved.id ? saved as LocationWithImages : l));
          }
          setEditingId(null);
          router.refresh();
        }}
        onCancel={() => setEditingId(null)}
      />
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-stone-500">{list.length} locations</p>
        <button
          onClick={() => setEditingId('new')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add location
        </button>
      </div>

      <div className="space-y-2">
        {sortedList.map((loc) => (
          <div
            key={loc.id}
            className={`flex items-center gap-3 bg-white rounded-xl p-3 border ${
              loc.is_published ? 'border-stone-200' : 'border-stone-200 opacity-60'
            }`}
          >
            {isRoute && (
              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-stone-100 text-stone-600 text-xs font-semibold shrink-0 tabular-nums">
                {loc.sequence ?? '–'}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-stone-900 text-sm truncate">{loc.name}</span>
                {loc.featured && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-medium">
                    Featured
                  </span>
                )}
              </div>
              <p className="text-xs text-stone-400 mt-0.5">
                {TYPE_LABELS[loc.type] ?? loc.type}
                {loc.neighbourhood ? ` · ${loc.neighbourhood}` : ''}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => togglePublished(loc)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-stone-100 text-stone-400"
                title={loc.is_published ? 'Unpublish' : 'Publish'}
              >
                {loc.is_published ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setEditingId(loc.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-stone-100 text-stone-400"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => deleteLocation(loc.id)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
