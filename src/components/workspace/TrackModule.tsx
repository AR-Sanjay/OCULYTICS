import React, { useEffect, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  RetinalComparisonStudio,
  type ScanItem,
} from '../public/RetinalComparisonStudio.tsx';

interface ExamPoint {
  id: number;
  examDate: string;
  examType: string;
  iopOd: number;
  iopOs: number;
  vaOd: string;
  vaOs: string;
  rnflThicknessUm: number;
  centralMacularThicknessUm: number;
  cupDiscRatio: number;
  summary: string;
}

interface ScanRow {
  id: number;
  modality: string;
  eyeLaterality: string;
  fileName: string;
  qualityStatus: string;
  imageUrl: string;
  createdAt: string;
}

export const TrackModule: React.FC = () => {
  const { apiFetch } = useAuth();
  const [patients, setPatients] = useState<Array<{ id: number; fullName: string; mrn: string }>>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [exams, setExams] = useState<ExamPoint[]>([]);
  const [scans, setScans] = useState<ScanRow[]>([]);
  const [followups, setFollowups] = useState<
    Array<{ id: number; dueDate: string; priority: string; reason: string; status: string }>
  >([]);

  useEffect(() => {
    apiFetch('/api/patients')
      .then((r) => r.json())
      .then((d) => {
        if (d.patients?.length > 0) {
          setPatients(d.patients);
          setSelectedPatientId(d.patients[0].id);
        }
      });
  }, []);

  useEffect(() => {
    if (!selectedPatientId) return;
    apiFetch(`/api/patients/${selectedPatientId}`)
      .then((r) => r.json())
      .then((d) => {
        setExams(d.examinations || []);
        setScans(d.images || []);
        setFollowups(d.followups || []);
      });
  }, [selectedPatientId]);

  const comparisonScans: ScanItem[] = useMemo(
    () =>
      scans.map((s) => ({
        id: s.id,
        title: `${s.fileName} (${s.eyeLaterality})`,
        modality: s.modality,
        subtitle: `Quality: ${s.qualityStatus}`,
        imageUrl: s.imageUrl,
      })),
    [scans],
  );

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 mb-1">
            <Activity className="w-4 h-4" />
            <span>MODULE C · OCULYTICS TRACK</span>
          </div>
          <h2 className="text-xl font-semibold text-white">
            Longitudinal Disease Progression & Treatment Monitoring
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Plots strictly recorded examination measurements from PostgreSQL—never
            interpolating or fabricating progression trajectories.
          </p>
        </div>

        <div className="min-w-[240px]">
          <label className="block text-[11px] text-slate-400 mb-1">
            Patient Longitudinal Record
          </label>
          <select
            value={selectedPatientId ?? ''}
            onChange={(e) => setSelectedPatientId(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.mrn} — {p.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {exams.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-8 text-center text-xs text-slate-400">
          No recorded examinations found for this patient. Record an examination in Patient
          Management to track longitudinal measurements.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
              <h3 className="text-sm font-semibold text-white mb-1">
                Intraocular Pressure Trajectory (mmHg)
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Recorded bilateral Goldmann tonometry values across visits
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={exams}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="examDate" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} domain={[8, 30]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b101d',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="iopOd"
                      name="IOP OD (mmHg)"
                      stroke="#06b6d4"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="iopOs"
                      name="IOP OS (mmHg)"
                      stroke="#14b8a6"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
              <h3 className="text-sm font-semibold text-white mb-1">
                OCT Structural Biomarkers (µm)
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Retinal Nerve Fiber Layer (RNFL) and Central Macular Thickness (CMT)
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={exams}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="examDate" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0b101d',
                        borderColor: '#334155',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="rnflThicknessUm"
                      name="RNFL Thickness (µm)"
                      stroke="#22d3ee"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="centralMacularThicknessUm"
                      name="Central Macular Thickness (µm)"
                      stroke="#f59e0b"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Retinal Scan Comparison Studio */}
          {comparisonScans.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 text-xs text-slate-400">
              No uploaded scans attached to this patient yet. Upload scans in OCULYTICS
              Detect to compare longitudinally inside the Retinal Scan Comparison Studio.
            </div>
          ) : (
            <RetinalComparisonStudio
              scans={comparisonScans}
              heading="Patient Retinal Scan Comparison Studio"
              caption="Inspect uploaded patient scans via interactive optical split overlay or side-by-side layout."
            />
          )}

          {/* Chronological Timeline & Follow-up Reminders */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
              <h3 className="text-sm font-semibold text-white mb-4">
                Chronological Examination Timeline
              </h3>
              <div className="relative pl-5 border-l border-slate-800 space-y-3">
                {exams.map((ex) => (
                  <div
                    key={ex.id}
                    className="relative rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                  >
                    <span className="absolute -left-[25px] top-5 w-2.5 h-2.5 rounded-full bg-cyan-400 border-2 border-[#0b101d]" />
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-white">{ex.examType}</span>
                      <span className="font-mono text-xs text-cyan-300 tabular-nums">
                        {ex.examDate}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 mb-1.5 tabular-nums">
                      VA: {ex.vaOd}/{ex.vaOs} · IOP: {ex.iopOd}/{ex.iopOs} mmHg · RNFL:{' '}
                      {ex.rnflThicknessUm} µm · C/D: {ex.cupDiscRatio}
                    </div>
                    <p className="text-xs text-slate-300">{ex.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
              <h3 className="text-sm font-semibold text-white mb-4">
                Follow-up Reminders
              </h3>
              {followups.length === 0 ? (
                <p className="text-xs text-slate-500">No active follow-ups scheduled.</p>
              ) : (
                <div className="space-y-2.5">
                  {followups.map((f) => (
                    <div
                      key={f.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
                    >
                      <div className="font-medium text-slate-200">{f.reason}</div>
                      <div className="font-mono text-[11px] text-slate-400 mt-1">
                        Due {f.dueDate} · {f.priority} · {f.status}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
