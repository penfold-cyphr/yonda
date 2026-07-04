'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Review, LocationWithImages } from '@/types/database';

type Props = {
  reviews: (Review & { location: { name: string } | null })[];
  locations: LocationWithImages[];
};

export function ReviewsTab({ reviews: initialReviews, locations }: Props) {
  const [reviews, setReviews] = useState(initialReviews);
  const [form, setForm] = useState({
    location_id: locations[0]?.id ?? '',
    author: '',
    rating: '5',
    body: '',
  });
  const [saving, setSaving] = useState(false);

  async function addReview() {
    if (!form.body.trim() || !form.author.trim()) return;
    setSaving(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('reviews')
      .insert({
        location_id: form.location_id,
        author: form.author,
        rating: Number(form.rating),
        body: form.body,
        source: 'editorial',
      })
      .select('*, location:locations(name)')
      .single();
    if (data) setReviews((prev) => [data as Review & { location: { name: string } | null }, ...prev]);
    setForm((f) => ({ ...f, author: '', body: '' }));
    setSaving(false);
  }

  async function deleteReview(id: string) {
    if (!confirm('Delete this review?')) return;
    const supabase = createClient();
    await supabase.from('reviews').delete().eq('id', id);
    setReviews((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div className="space-y-6">
      {/* Add review form */}
      <div className="bg-white rounded-xl border border-stone-200 p-4 space-y-3">
        <h3 className="font-medium text-stone-900 text-sm">Add editorial review</h3>
        <select
          value={form.location_id}
          onChange={(e) => setForm((f) => ({ ...f, location_id: e.target.value }))}
          className="input text-sm w-full"
        >
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <div className="flex gap-2">
          <input
            value={form.author}
            onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
            placeholder="Author"
            className="input flex-1 text-sm"
          />
          <select
            value={form.rating}
            onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
            className="input w-20 text-sm"
          >
            {[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{r} ★</option>)}
          </select>
        </div>
        <textarea
          value={form.body}
          onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          placeholder="Editorial review copy…"
          rows={3}
          className="input w-full text-sm resize-none"
        />
        <button
          onClick={addReview}
          disabled={saving || !form.body.trim() || !form.author.trim()}
          className="w-full py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium disabled:opacity-50"
        >
          <Plus className="w-4 h-4 inline mr-1" />
          Add review
        </button>
      </div>

      {/* Reviews list */}
      <div className="space-y-2">
        {reviews.map((r) => (
          <div key={r.id} className="bg-white rounded-xl border border-stone-200 p-3 flex gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-medium text-stone-600">{r.author}</span>
                <span className="text-amber-500 text-xs">{'★'.repeat(r.rating)}</span>
                <span className="text-xs text-stone-400">{r.location?.name}</span>
              </div>
              <p className="text-sm text-stone-600 italic line-clamp-2">{r.body}</p>
            </div>
            <button
              onClick={() => deleteReview(r.id)}
              className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 text-stone-300 hover:text-red-500"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
