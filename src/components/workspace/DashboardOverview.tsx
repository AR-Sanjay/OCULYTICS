import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  FileSearch,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface DashboardData {
  role: string;
  isSyntheticEnvironment: boolean;
  metrics: {
    totalPatients: number;
    pendingScanReviews: number;
    patientsRequiringFollowup: number;
    totalExaminations: number;
    totalPapers: number;
    activeReachReferrals: number;
  };
  riskDistribution: Array<{ tier: string; count: number }>;
  screeningActivity: Array<{ month: string; fundus: number; oct: number }>;
  recentExaminations: Array<{
    id: number;
    patientLabel: string;
    patientMrn: string;
    examDate: string;
    examType: string;
    iopOd: number;
    iopOs: number;
    rnflThicknessUm: number;
  }>;
  recentAnalysisJobs: Array<{
    id: number;
    patientLabel: string;
    modality: string;
    eyeLaterality: string;
    status: string;
    reviewStatus: string;
    qualityStatus: string;
  }>;
  upcomingFollowups: Array<{
    id: number;
    patientLabel: string;
    dueDate: string;
    priority: string;
    reason: string;
    status: string;
  }>;
}

interface DashboardOverviewProps {
  onQuickNavigate: (tab: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onQuickNavigate }) => {
  const { apiFetch, user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/dashboard');
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Failed to load dashboard.');
        return;
      }
      setData(json);
    } catch {
      setError('Unable to reach server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const markFollowupComplete = async (id: number) => {
    try {
      const res = await apiFetch(`/api/followups/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      });
      if (res.ok) {
        loadDashboard();
      }
    } catch {
      // handled silently
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-14 rounded-2xl bg-[#0b101d] border border-slate-800/80" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-[#0b101d] border border-slate-800/80" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-[#0b101d] border border-slate-800/80" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300">
        <span>
          Simulated Demonstration Data · All preloaded patient records, measurements, and
          screening metrics in this workspace are synthetic educational records.
        </span>
        <span className="font-mono text-cyan-300 whitespace-nowrap capitalize">
          Perspective: {user?.role}
        </span>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>{user?.role === 'researcher' ? 'De-identified Cohorts' : 'Registered Patients'}</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-mono font-semibold text-white tabular-nums">
            {data.metrics.totalPatients}
          </div>
          <button
            type="button"
            onClick={() => onQuickNavigate('patients')}
            className="mt-2 text-xs text-cyan-400 hover:text-cyan-300"
          >
            View registry
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Pending Scan Reviews</span>
            <FileSearch className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-mono font-semibold text-white tabular-nums">
            {data.metrics.pendingScanReviews}
          </div>
          <button
            type="button"
            onClick={() => onQuickNavigate('detect')}
            className="mt-2 text-xs text-cyan-400 hover:text-cyan-300"
          >
            Open Detect queue
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Requiring Follow-up</span>
            <CalendarClock className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-3xl font-mono font-semibold text-white tabular-nums">
            {data.metrics.patientsRequiringFollowup}
          </div>
          <button
            type="button"
            onClick={() => onQuickNavigate('track')}
            className="mt-2 text-xs text-cyan-400 hover:text-cyan-300"
          >
            Inspect longitudinal track
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Recorded Examinations</span>
            <AlertCircle className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="text-3xl font-mono font-semibold text-white tabular-nums">
            {data.metrics.totalExaminations}
          </div>
          <span className="mt-2 block text-xs text-slate-500">
            {data.metrics.totalPapers} research entries · {data.metrics.activeReachReferrals} Reach pending
          </span>
        </div>
      </div>

      {/* Animated Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Ophthalmic Imaging Volume (Synthetic Demo)
              </h3>
              <p className="text-xs text-slate-400">
                Monthly fundus photography and SD-OCT intake trajectories
              </p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.screeningActivity}>
                <defs>
                  <linearGradient id="fundusGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="octGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b101d',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="fundus"
                  name="Retinal Fundus"
                  stroke="#06b6d4"
                  strokeWidth={2}
                  fill="url(#fundusGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="oct"
                  name="Macular / RNFL OCT"
                  stroke="#14b8a6"
                  strokeWidth={2}
                  fill="url(#octGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-white">
              Cohort Risk Tier Distribution (Synthetic)
            </h3>
            <p className="text-xs text-slate-400">
              Stratified across active PostgreSQL demonstration records
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.riskDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                <YAxis type="category" dataKey="tier" stroke="#94a3b8" fontSize={12} width={100} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0b101d',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="count" name="Cases" fill="#22d3ee" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Exams & Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
          <h3 className="text-sm font-semibold text-white mb-4">
            Recent Ophthalmic Examinations
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Patient</th>
                  <th className="pb-2.5 font-medium">Date</th>
                  <th className="pb-2.5 font-medium">Exam</th>
                  <th className="pb-2.5 font-medium text-right">IOP (OD/OS)</th>
                  <th className="pb-2.5 font-medium text-right">RNFL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {data.recentExaminations.map((exam) => (
                  <tr key={exam.id} className="hover:bg-slate-900/40">
                    <td className="py-3 pr-3 font-medium text-slate-200">
                      {exam.patientLabel}
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-400 tabular-nums">
                      {exam.examDate}
                    </td>
                    <td className="py-3 pr-3 text-slate-300">{exam.examType}</td>
                    <td className="py-3 pr-3 font-mono text-right text-slate-200 tabular-nums">
                      {exam.iopOd}/{exam.iopOs}
                    </td>
                    <td className="py-3 font-mono text-right text-cyan-300 tabular-nums">
                      {exam.rnflThicknessUm} µm
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
          <h3 className="text-sm font-semibold text-white mb-4">
            Follow-up & Review Schedule
          </h3>
          <div className="space-y-3">
            {data.upcomingFollowups.map((f) => (
              <div
                key={f.id}
                className="rounded-xl border border-slate-800/90 bg-slate-950/50 p-3.5 flex items-start justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    {f.patientLabel}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{f.reason}</div>
                  <div className="text-[11px] font-mono text-slate-400 mt-1.5">
                    Due {f.dueDate} · Priority: {f.priority} · Status: {f.status}
                  </div>
                </div>
                {f.status !== 'completed' && user?.role !== 'researcher' && (
                  <button
                    type="button"
                    onClick={() => markFollowupComplete(f.id)}
                    title="Mark completed"
                    className="p-1.5 rounded border border-slate-700 hover:border-teal-400 text-slate-300 hover:text-teal-300 transition-colors shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent AI Analysis Jobs */}
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white">
            Recent Imaging Analysis Jobs
          </h3>
          <button
            type="button"
            onClick={() => onQuickNavigate('detect')}
            className="text-xs text-cyan-400 hover:text-cyan-300"
          >
            Upload or Review Scans
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5 font-medium">Job</th>
                <th className="pb-2.5 font-medium">Patient</th>
                <th className="pb-2.5 font-medium">Modality</th>
                <th className="pb-2.5 font-medium">Image Quality</th>
                <th className="pb-2.5 font-medium">Model Status</th>
                <th className="pb-2.5 font-medium">Clinician Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.recentAnalysisJobs.map((job) => (
                <tr key={job.id} className="hover:bg-slate-900/40">
                  <td className="py-3 pr-3 font-mono text-slate-300">#{job.id}</td>
                  <td className="py-3 pr-3 text-slate-200">{job.patientLabel}</td>
                  <td className="py-3 pr-3 text-slate-300">
                    {job.modality} ({job.eyeLaterality})
                  </td>
                  <td className="py-3 pr-3 text-teal-300">{job.qualityStatus}</td>
                  <td className="py-3 pr-3 text-amber-300">
                    {job.status === 'model_unconfigured'
                      ? 'Demo mode (inference unconfigured)'
                      : job.status}
                  </td>
                  <td className="py-3 text-slate-300">{job.reviewStatus.replace('_', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
