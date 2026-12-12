import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export const AdminModule: React.FC = () => {
  const { apiFetch } = useAuth();
  const [users, setUsers] = useState<
    Array<{
      id: number;
      email: string;
      displayName: string;
      role: string;
      institution: string;
      isDemo: boolean;
    }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: number;
      actorEmail: string;
      actorRole: string;
      action: string;
      entityType: string;
      detail: string;
      createdAt: string;
    }>
  >([]);
  const [messages, setMessages] = useState<
    Array<{
      id: number;
      fullName: string;
      organization: string;
      email: string;
      roleInterest: string;
      message: string;
      createdAt: string;
    }>
  >([]);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = async () => {
    const res = await apiFetch('/api/admin/overview');
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Unable to load administration view.');
      return;
    }
    setUsers(data.users || []);
    setAuditLogs(data.auditLogs || []);
    setMessages(data.contactMessages || []);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleRoleChange = async (id: number, role: string) => {
    const res = await apiFetch(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
    if (res.ok) loadOverview();
  };

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-xs text-rose-200">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
        <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 mb-1">
          <ShieldCheck className="w-4 h-4" />
          <span>ADMINISTRATION · RBAC & AUDIT TRAIL</span>
        </div>
        <h2 className="text-xl font-semibold text-white">
          Access Governance, Activity Audit Logs & Public Inquiries
        </h2>
      </div>

      {/* Role Governance */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
        <h3 className="text-sm font-semibold text-white mb-4">
          Registered Accounts & Role Assignment ({users.length})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5 font-medium">Name</th>
                <th className="pb-2.5 font-medium">Email</th>
                <th className="pb-2.5 font-medium">Institution</th>
                <th className="pb-2.5 font-medium">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-3 font-medium text-white">{u.displayName}</td>
                  <td className="py-3 pr-3 text-slate-400">{u.email}</td>
                  <td className="py-3 pr-3 text-slate-300">{u.institution}</td>
                  <td className="py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-cyan-300"
                    >
                      <option value="ophthalmologist">ophthalmologist</option>
                      <option value="researcher">researcher</option>
                      <option value="administrator">administrator</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Audit Trail */}
        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Immutable Security & Clinical Audit Log
          </h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-cyan-400">{log.action}</span>
                  <span className="text-slate-500">{log.actorRole}</span>
                </div>
                <div className="text-slate-200">{log.detail}</div>
                <div className="text-[11px] text-slate-500">{log.actorEmail}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Contact Submissions */}
        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-3">
          <h3 className="text-sm font-semibold text-white">
            Public Contact & Collaboration Submissions ({messages.length})
          </h3>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500">No contact inquiries submitted yet.</p>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{m.fullName}</span>
                    <span className="font-mono text-[11px] text-teal-300">
                      {m.roleInterest}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {m.organization} · {m.email}
                  </div>
                  <p className="text-slate-300 leading-relaxed">{m.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
