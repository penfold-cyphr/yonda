'use client';

import { useState, useTransition } from 'react';
import { updateUserRole } from './actions';
import type { Profile } from '@/types/database';

type Props = {
  userId: string;
  currentRole: Profile['role'];
};

export function RoleSelector({ userId, currentRole }: Props) {
  const [role, setRole] = useState<Profile['role']>(currentRole);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [isPending, startTransition] = useTransition();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newRole = e.target.value as Profile['role'];
    setRole(newRole);
    setStatus('saving');

    startTransition(async () => {
      const result = await updateUserRole(userId, newRole);
      if (result.error) {
        setStatus('error');
        // revert optimistic update
        setRole(currentRole);
      } else {
        setStatus('saved');
        setTimeout(() => setStatus('idle'), 2000);
      }
    });
  }

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={role}
        onChange={handleChange}
        disabled={isPending}
        className="text-xs border border-stone-200 rounded-lg px-2 py-1 bg-white text-stone-700 focus:outline-none focus:ring-2 focus:ring-stone-900 disabled:opacity-50"
      >
        <option value="user">user</option>
        <option value="local">local</option>
        <option value="admin">admin</option>
      </select>
      {status === 'saving' && (
        <span className="text-xs text-stone-400">Saving…</span>
      )}
      {status === 'saved' && (
        <span className="text-xs text-emerald-600">Saved</span>
      )}
      {status === 'error' && (
        <span className="text-xs text-red-500">Error</span>
      )}
    </div>
  );
}
