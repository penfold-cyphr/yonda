'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function CreateTenantForm() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', ownerEmail: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  function slugify(val: string) {
    return val.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  }

  async function create() {
    if (!form.name.trim() || !form.slug.trim()) { setError('Name and slug are required'); return; }
    setSaving(true);
    setError('');

    const res = await fetch('/api/admin/tenants', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error ?? 'Failed to create tenant'); setSaving(false); return; }

    setOpen(false);
    setForm({ name: '', slug: '', ownerEmail: '' });
    router.refresh();
    setSaving(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium"
      >
        <Plus className="w-4 h-4" /> New tenant
      </button>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
      <h2 className="font-semibold text-stone-900 text-sm">Create new tenant</h2>
      <input
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value, slug: slugify(e.target.value) }))}
        placeholder="Tenant name"
        className="input w-full text-sm"
      />
      <input
        value={form.slug}
        onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
        placeholder="slug"
        className="input w-full text-sm font-mono"
      />
      <input
        type="email"
        value={form.ownerEmail}
        onChange={(e) => setForm((f) => ({ ...f, ownerEmail: e.target.value }))}
        placeholder="Owner email (optional)"
        className="input w-full text-sm"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2">
        <button onClick={() => setOpen(false)}
          className="flex-1 py-2.5 rounded-full border border-stone-300 text-stone-700 text-sm">
          Cancel
        </button>
        <button onClick={create} disabled={saving}
          className="flex-1 py-2.5 rounded-full bg-stone-900 text-white text-sm font-medium disabled:opacity-50">
          {saving ? 'Creating…' : 'Create'}
        </button>
      </div>
    </div>
  );
}
