import React, { useEffect, useState } from 'react';
import { Edit3, FileText, Plus, Search, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface PatientRow {
  id: number;
  mrn: string;
  fullName: string;
  dateOfBirth: string;
  sex: string;
  primaryEye: string;
  riskTier: string;
  primaryConditionFocus: string;
  contactRegion: string;
  isSynthetic: boolean;
}

interface PatientDetailPayload {
  patient: PatientRow;
  examinations: Array<{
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
  }>;
  images: Array<{
    id: number;
    modality: string;
    eyeLaterality: string;
    fileName: string;
    qualityScore: number;
    qualityStatus: string;
    imageUrl: string;
  }>;
  reports: Array<{
    id: number;
    reportTitle: string;
    structuredFindings: string;
    clinicianNotes: string;
    signedByClinician: boolean;
    createdAt: string;
  }>;
  notes: Array<{
    id: number;
    category: string;
    noteText: string;
    createdAt: string;
  }>;
  followups: Array<{
    id: number;
    dueDate: string;
    priority: string;
    reason: string;
    status: string;
  }>;
}

export const PatientsView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<PatientDetailPayload | null>(null);
  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState(false);
  const [patientForm, setPatientForm] = useState({
    fullName: '',
    dateOfBirth: '1970-01-01',
    sex: 'Female',
    primaryEye: 'OU',
    riskTier: 'moderate',
    primaryConditionFocus: 'Retinal Screening',
    contactRegion: 'Main Clinic',
  });

  const [noteText, setNoteText] = useState('');
  const [followupForm, setFollowupForm] = useState({
    dueDate: '2026-12-30',
    priority: 'routine',
    reason: 'Routine OCT & IOP check',
  });
  const [examForm, setExamForm] = useState({
    examDate: '2026-12-12',
    examType: 'Clinical Slit-Lamp + OCT',
    iopOd: '16.0',
    iopOs: '16.5',
    vaOd: '20/25',
    vaOs: '20/25',
    rnflThicknessUm: '92',
    centralMacularThicknessUm: '274',
    cupDiscRatio: '0.40',
    summary: '',
  });

  const isClinicianOrAdmin = user?.role === 'ophthalmologist' || user?.role === 'administrator';

  const loadPatients = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(
        `/api/patients?q=${encodeURIComponent(search)}&risk=${encodeURIComponent(riskFilter)}`,
      );
      const data = await res.json();
      if (res.ok) {
        setPatients(data.patients || []);
        if (!selectedId && data.patients?.length > 0) {
          setSelectedId(data.patients[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const loadDetail = async (id: number) => {
    const res = await apiFetch(`/api/patients/${id}`);
    const data = await res.json();
    if (res.ok) {
      setDetail(data);
    }
  };

  useEffect(() => {
    loadPatients();
  }, [search, riskFilter]);

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId);
    }
  }, [selectedId]);

  const handleSaveNewPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const res = await apiFetch('/api/patients', {
      method: 'POST',
      body: JSON.stringify(patientForm),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback(data.error || 'Could not add patient.');
      return;
    }
    setShowAddModal(false);
    setFeedback(`Created synthetic patient record ${data.patient.mrn}.`);
    await loadPatients();
    setSelectedId(data.patient.id);
  };

  const handleUpdatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const res = await apiFetch(`/api/patients/${detail.patient.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patientForm),
    });
    if (res.ok) {
      setEditingPatient(false);
      setFeedback('Updated patient record.');
      loadPatients();
      loadDetail(detail.patient.id);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !noteText.trim()) return;
    const res = await apiFetch(`/api/patients/${detail.patient.id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ category: 'Clinician Observation', noteText }),
    });
    if (res.ok) {
      setNoteText('');
      loadDetail(detail.patient.id);
    }
  };

  const handleAddFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const res = await apiFetch(`/api/patients/${detail.patient.id}/followups`, {
      method: 'POST',
      body: JSON.stringify(followupForm),
    });
    if (res.ok) {
      loadDetail(detail.patient.id);
    }
  };

  const handleAddExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    const res = await apiFetch(`/api/patients/${detail.patient.id}/examinations`, {
      method: 'POST',
      body: JSON.stringify({
        ...examForm,
        iopOd: Number(examForm.iopOd),
        iopOs: Number(examForm.iopOs),
        rnflThicknessUm: Number(examForm.rnflThicknessUm),
        centralMacularThicknessUm: Number(examForm.centralMacularThicknessUm),
        cupDiscRatio: Number(examForm.cupDiscRatio),
      }),
    });
    if (res.ok) {
      setExamForm((prev) => ({ ...prev, summary: '' }));
      loadDetail(detail.patient.id);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient name, MRN, or focus..."
              className="w-full rounded-lg border border-slate-800 bg-[#0b101d] pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0b101d] border border-slate-800">
            {['all', 'high', 'moderate', 'low'].map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setRiskFilter(tier)}
                className={`px-3 py-1.5 rounded text-xs font-medium capitalize transition-colors ${
                  riskFilter === tier
                    ? 'bg-cyan-500/20 text-cyan-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>
        </div>

        {isClinicianOrAdmin && (
          <button
            type="button"
            onClick={() => {
              setPatientForm({
                fullName: '',
                dateOfBirth: '1970-01-01',
                sex: 'Female',
                primaryEye: 'OU',
                riskTier: 'moderate',
                primaryConditionFocus: 'Retinal Screening',
                contactRegion: 'Main Clinic',
              });
              setShowAddModal(true);
            }}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Synthetic Patient
          </button>
        )}
      </div>

      {feedback && (
        <div className="rounded-xl border border-teal-500/40 bg-teal-500/10 px-4 py-2.5 text-xs text-teal-200">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Patient List */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0b101d] divide-y divide-slate-800/80 max-h-[740px] overflow-y-auto">
          {loading ? (
            <div className="p-6 text-xs text-slate-400">Loading patient registry...</div>
          ) : patients.length === 0 ? (
            <div className="p-6 text-xs text-slate-400">No matching patient records.</div>
          ) : (
            patients.map((p) => {
              const active = p.id === selectedId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    setEditingPatient(false);
                  }}
                  className={`w-full text-left p-4 transition-colors ${
                    active ? 'bg-cyan-500/10' : 'hover:bg-slate-900/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-semibold text-white truncate">
                      {p.fullName}
                    </span>
                    <span className="font-mono text-[11px] text-cyan-300 shrink-0">
                      {p.mrn}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {p.primaryConditionFocus}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    Risk: {p.riskTier} · Eye: {p.primaryEye} · {p.contactRegion}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Patient Profile */}
        <div className="lg:col-span-8 space-y-6">
          {!detail ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-8 text-center text-sm text-slate-400">
              Select a patient profile to inspect clinical history.
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-cyan-400 mb-1">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Synthetic Clinical Record · MRN {detail.patient.mrn}</span>
                    </div>
                    <h2 className="text-2xl font-semibold text-white">
                      {detail.patient.fullName}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      DOB: {detail.patient.dateOfBirth} · Sex: {detail.patient.sex} ·
                      Primary Eye: {detail.patient.primaryEye} · Risk Tier:{' '}
                      <span className="text-slate-200 font-medium capitalize">
                        {detail.patient.riskTier}
                      </span>
                    </p>
                    <p className="text-xs text-teal-300 mt-1.5">
                      Focus: {detail.patient.primaryConditionFocus}
                    </p>
                  </div>

                  {isClinicianOrAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setPatientForm({
                          fullName: detail.patient.fullName,
                          dateOfBirth: detail.patient.dateOfBirth,
                          sex: detail.patient.sex,
                          primaryEye: detail.patient.primaryEye,
                          riskTier: detail.patient.riskTier,
                          primaryConditionFocus: detail.patient.primaryConditionFocus,
                          contactRegion: detail.patient.contactRegion,
                        });
                        setEditingPatient((prev) => !prev);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-400 text-xs text-slate-200 inline-flex items-center gap-1.5 self-start"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Profile
                    </button>
                  )}
                </div>

                {editingPatient && (
                  <form
                    onSubmit={handleUpdatePatient}
                    className="mt-5 pt-5 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <input
                      type="text"
                      value={patientForm.fullName}
                      onChange={(e) =>
                        setPatientForm((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      placeholder="Full Name"
                    />
                    <select
                      value={patientForm.riskTier}
                      onChange={(e) =>
                        setPatientForm((prev) => ({ ...prev, riskTier: e.target.value }))
                      }
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                    >
                      <option value="low">Low Risk</option>
                      <option value="moderate">Moderate Risk</option>
                      <option value="high">High Risk</option>
                    </select>
                    <input
                      type="text"
                      value={patientForm.primaryConditionFocus}
                      onChange={(e) =>
                        setPatientForm((prev) => ({
                          ...prev,
                          primaryConditionFocus: e.target.value,
                        }))
                      }
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                      placeholder="Condition focus"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-3 justify-self-start px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs"
                    >
                      Save Changes
                    </button>
                  </form>
                )}
              </div>

              {/* Clinical Timeline / Examinations */}
              <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
                <h3 className="text-sm font-semibold text-white mb-4">
                  Clinical Timeline & Examination History ({detail.examinations.length})
                </h3>
                <div className="relative pl-5 border-l border-slate-800 space-y-4 mb-5">
                  {detail.examinations.map((ex) => (
                    <div
                      key={ex.id}
                      className="relative rounded-xl border border-slate-800 bg-slate-950/60 p-4"
                    >
                      <span className="absolute -left-[25px] top-5 w-2.5 h-2.5 rounded-full bg-cyan-400 border-2 border-[#0b101d]" />
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-white">
                          {ex.examType}
                        </span>
                        <span className="font-mono text-xs text-cyan-300 tabular-nums">
                          {ex.examDate}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-slate-400 tabular-nums mb-1.5">
                        IOP: {ex.iopOd}/{ex.iopOs} mmHg · VA: {ex.vaOd}/{ex.vaOs} · RNFL:{' '}
                        {ex.rnflThicknessUm} µm · CMT: {ex.centralMacularThicknessUm} µm · C/D:{' '}
                        {ex.cupDiscRatio}
                      </div>
                      <p className="text-xs text-slate-300">{ex.summary}</p>
                    </div>
                  ))}
                </div>

                {isClinicianOrAdmin && (
                  <form
                    onSubmit={handleAddExam}
                    className="border-t border-slate-800 pt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5"
                  >
                    <input
                      type="date"
                      value={examForm.examDate}
                      onChange={(e) =>
                        setExamForm((prev) => ({ ...prev, examDate: e.target.value }))
                      }
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={examForm.examType}
                      onChange={(e) =>
                        setExamForm((prev) => ({ ...prev, examType: e.target.value }))
                      }
                      placeholder="Exam Type"
                      className="col-span-2 sm:col-span-3 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={examForm.iopOd}
                      onChange={(e) =>
                        setExamForm((prev) => ({ ...prev, iopOd: e.target.value }))
                      }
                      placeholder="IOP OD"
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={examForm.iopOs}
                      onChange={(e) =>
                        setExamForm((prev) => ({ ...prev, iopOs: e.target.value }))
                      }
                      placeholder="IOP OS"
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      value={examForm.rnflThicknessUm}
                      onChange={(e) =>
                        setExamForm((prev) => ({
                          ...prev,
                          rnflThicknessUm: e.target.value,
                        }))
                      }
                      placeholder="RNFL µm"
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="number"
                      value={examForm.centralMacularThicknessUm}
                      onChange={(e) =>
                        setExamForm((prev) => ({
                          ...prev,
                          centralMacularThicknessUm: e.target.value,
                        }))
                      }
                      placeholder="CMT µm"
                      className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      required
                      value={examForm.summary}
                      onChange={(e) =>
                        setExamForm((prev) => ({ ...prev, summary: e.target.value }))
                      }
                      placeholder="Clinical exam summary..."
                      className="col-span-2 sm:col-span-3 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs py-1.5 px-3"
                    >
                      Record Exam
                    </button>
                  </form>
                )}
              </div>

              {/* Clinical Reports Section */}
              <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
                <div className="flex items-center gap-2 text-sm font-semibold text-white mb-4">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span>Clinical Reports ({detail.reports?.length ?? 0})</span>
                </div>
                {!detail.reports || detail.reports.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No signed clinical reports saved yet. Generate and sign reports during scan
                    review in OCULYTICS Detect.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {detail.reports.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-white">
                            #{rep.id} · {rep.reportTitle}
                          </span>
                          <span className="font-mono text-[11px] text-teal-300">
                            {rep.signedByClinician ? 'Clinician Signed' : 'Draft'}
                          </span>
                        </div>
                        <p className="text-slate-400">{rep.structuredFindings}</p>
                        <p className="text-slate-200">{rep.clinicianNotes}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Notes & Followups */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
                  <h3 className="text-sm font-semibold text-white mb-3">
                    Clinical Notes
                  </h3>
                  {user?.role === 'researcher' ? (
                    <p className="text-xs text-slate-400">
                      Private clinical notes are restricted in de-identified researcher view.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2.5 mb-4 max-h-48 overflow-y-auto">
                        {detail.notes.length === 0 ? (
                          <p className="text-xs text-slate-500">No notes logged yet.</p>
                        ) : (
                          detail.notes.map((n) => (
                            <div
                              key={n.id}
                              className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs text-slate-300"
                            >
                              <div className="text-[11px] text-cyan-400 mb-1">
                                {n.category}
                              </div>
                              {n.noteText}
                            </div>
                          ))
                        )}
                      </div>
                      <form onSubmit={handleAddNote} className="space-y-2">
                        <textarea
                          rows={2}
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Add clinician note..."
                          className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs text-white"
                        >
                          Save Note
                        </button>
                      </form>
                    </>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
                  <h3 className="text-sm font-semibold text-white mb-3">
                    Follow-up Schedule
                  </h3>
                  <div className="space-y-2 mb-4">
                    {detail.followups.map((f) => (
                      <div
                        key={f.id}
                        className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs"
                      >
                        <div className="text-slate-200 font-medium">{f.reason}</div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          Due {f.dueDate} · {f.priority} · {f.status}
                        </div>
                      </div>
                    ))}
                  </div>
                  {isClinicianOrAdmin && (
                    <form onSubmit={handleAddFollowup} className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={followupForm.dueDate}
                          onChange={(e) =>
                            setFollowupForm((prev) => ({
                              ...prev,
                              dueDate: e.target.value,
                            }))
                          }
                          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                        />
                        <select
                          value={followupForm.priority}
                          onChange={(e) =>
                            setFollowupForm((prev) => ({
                              ...prev,
                              priority: e.target.value,
                            }))
                          }
                          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                        >
                          <option value="routine">Routine</option>
                          <option value="priority">Priority</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        value={followupForm.reason}
                        onChange={(e) =>
                          setFollowupForm((prev) => ({
                            ...prev,
                            reason: e.target.value,
                          }))
                        }
                        placeholder="Follow-up objective..."
                        className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs"
                      >
                        Schedule Follow-up
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Patient Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveNewPatient}
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-4"
          >
            <h3 className="text-lg font-semibold text-white">
              Add Synthetic Demonstration Patient
            </h3>
            <input
              type="text"
              required
              value={patientForm.fullName}
              onChange={(e) =>
                setPatientForm((prev) => ({ ...prev, fullName: e.target.value }))
              }
              placeholder="Full Name (labeled Synthetic automatically)"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={patientForm.dateOfBirth}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, dateOfBirth: e.target.value }))
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              />
              <select
                value={patientForm.sex}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, sex: e.target.value }))
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={patientForm.primaryEye}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, primaryEye: e.target.value }))
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="OU">OU (Both Eyes)</option>
                <option value="OD">OD (Right Eye)</option>
                <option value="OS">OS (Left Eye)</option>
              </select>
              <select
                value={patientForm.riskTier}
                onChange={(e) =>
                  setPatientForm((prev) => ({ ...prev, riskTier: e.target.value }))
                }
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="low">Low Risk</option>
                <option value="moderate">Moderate Risk</option>
                <option value="high">High Risk</option>
              </select>
            </div>
            <input
              type="text"
              value={patientForm.primaryConditionFocus}
              onChange={(e) =>
                setPatientForm((prev) => ({
                  ...prev,
                  primaryConditionFocus: e.target.value,
                }))
              }
              placeholder="Primary Condition Focus"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-semibold text-xs"
              >
                Create Record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
