import { createServiceClient } from '@/lib/supabase/server';
import type { Profile } from '@/types/database';
import { RoleSelector } from './RoleSelector';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const roleBadgeClass: Record<Profile['role'], string> = {
  admin: 'bg-amber-100 text-amber-800',
  local: 'bg-emerald-100 text-emerald-800',
  user: 'bg-stone-100 text-stone-600',
};

export default async function UsersPage() {
  const service = await createServiceClient();
  const { data: profiles } = await service
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  const rows = (profiles ?? []) as Profile[];

  return (
    <div className="max-w-4xl mx-auto px-5 pt-10 pb-16">
      <p className="text-xs text-amber-700 font-semibold uppercase tracking-widest mb-1">Admin</p>
      <h1 className="font-serif text-2xl font-semibold text-stone-900 mb-8">Users</h1>

      {rows.length === 0 ? (
        <p className="text-stone-400 text-sm">No users yet.</p>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="text-left px-5 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider">Email</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider">Role</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-stone-400 uppercase tracking-wider hidden sm:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((profile) => (
                <tr key={profile.id} className="hover:bg-stone-50 transition-colors">
                  <td className="px-5 py-3.5 text-stone-800 font-medium truncate max-w-xs">
                    {profile.email ?? <span className="text-stone-400 italic">no email</span>}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${roleBadgeClass[profile.role]}`}
                      >
                        {profile.role}
                      </span>
                      <RoleSelector userId={profile.id} currentRole={profile.role} />
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-stone-400 text-xs hidden sm:table-cell">
                    {formatDate(profile.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
