import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  ScanEye,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface AnalysisJobRow {
  id: number;
  imageId: number;
  patientId: number;
  patientLabel: string;
  patientMrn: string;
  status: string;
  modelIdentifier: string;
  modelConfigured: boolean;
  inferenceNote: string;
  findingsJson: string;
  explainabilityNote: string;
  confidenceScore: number | null;
  reviewStatus: string;
  createdAt: string;
  image: {
    id: number;
    modality: string;
    eyeLaterality: string;
    fileName: string;
    qualityScore: number;
    qualityStatus: string;
    imageUrl: string;
  } | null;
}

const DEMO_SAMPLE_PRESETS = [
  {
    label: 'Posterior Pole Color Fundus',
    modality: 'Color Fundus',
    fileName: 'sample_fundus_posterior_pole.jpg',
    imageUrl: '/src/assets/images/fundus_healthy_sample_1797099428508.jpg',
  },
  {
    label: 'Optic Disc & Vascular Arcade',
    modality: 'Color Fundus',
    fileName: 'sample_fundus_vascular_arcade.jpg',
    imageUrl: '/src/assets/images/fundus_vascular_sample_1797099430131.jpg',
  },
  {
    label: 'Macular SD-OCT B-Scan',
    modality: 'SD-OCT Macula',
    fileName: 'sample_oct_macula_bscan.jpg',
    imageUrl: '/src/assets/images/oct_macula_crosssection_1797099429764.jpg',
  },
];

export const DetectModule: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [patients, setPatients] = useState<Array<{ id: number; mrn: string; fullName: string }>>([]);
  const [jobs, setJobs] = useState<AnalysisJobRow[]>([]);
  const [selectedJob, setSelectedJob] = useState<AnalysisJobRow | null>(null);

  const [patientId, setPatientId] = useState<number>(1);
  const [modality, setModality] = useState('Color Fundus');
  const [eyeLaterality, setEyeLaterality] = useState('OD');
  const [fileName, setFileName] = useState(DEMO_SAMPLE_PRESETS[0].fileName);
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [fileSizeBytes, setFileSizeBytes] = useState(248320);
  const [dims, setDims] = useState({ width: 1280, height: 720 });
  const [imageUrl, setImageUrl] = useState(DEMO_SAMPLE_PRESETS[0].imageUrl);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [reviewForm, setReviewForm] = useState({
    reportTitle: '',
    structuredFindings: '',
    clinicianNotes: '',
    signReport: true,
  });

  const isClinicianOrAdmin =
    user?.role === 'ophthalmologist' || user?.role === 'administrator';

  const loadData = async () => {
    const [pRes, jRes] = await Promise.all([
      apiFetch('/api/patients'),
      apiFetch('/api/detect/jobs'),
    ]);
    const pJson = await pRes.json();
    const jJson = await jRes.json();
    if (pRes.ok && pJson.patients?.length > 0) {
      setPatients(pJson.patients);
      setPatientId((prev) => prev || pJson.patients[0].id);
    }
    if (jRes.ok) {
      setJobs(jJson.jobs || []);
      if (!selectedJob && jJson.jobs?.length > 0) {
        setSelectedJob(jJson.jobs[0]);
      }
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setMimeType(file.type || 'image/jpeg');
    setFileSizeBytes(file.size);

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImageUrl(dataUrl);
      const img = new Image();
      img.onload = () => {
        setDims({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitIntake = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiFetch('/api/detect/analyze', {
        method: 'POST',
        body: JSON.stringify({
          patientId,
          modality,
          eyeLaterality,
          fileName,
          mimeType,
          fileSizeBytes,
          widthPx: dims.width,
          heightPx: dims.height,
          imageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: data.error || 'Intake validation rejected scan.' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: `${data.validation.reason} Job #${data.job.id} queued (${data.job.status}).`,
      });
      await loadData();
      setSelectedJob({
        ...data.job,
        patientLabel:
          patients.find((p) => p.id === patientId)?.fullName || `Patient #${patientId}`,
        patientMrn: patients.find((p) => p.id === patientId)?.mrn || '',
        image: data.image,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = async (
    e: React.FormEvent,
    reviewStatus: 'clinician_approved' | 'needs_rescan',
  ) => {
    e.preventDefault();
    if (!selectedJob) return;
    setFeedback(null);
    const res = await apiFetch(`/api/analysis-jobs/${selectedJob.id}/review`, {
      method: 'POST',
      body: JSON.stringify({
        reviewStatus,
        reportTitle:
          reviewForm.reportTitle ||
          `${selectedJob.image?.modality || 'Retinal'} Clinician Review (${selectedJob.image?.eyeLaterality || 'OU'})`,
        structuredFindings: reviewForm.structuredFindings,
        clinicianNotes: reviewForm.clinicianNotes,
        signReport: reviewForm.signReport,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: data.error || 'Could not save review.' });
      return;
    }
    setFeedback({
      type: 'ok',
      text: `Job #${selectedJob.id} updated to ${reviewStatus.replace('_', ' ')}${
        data.report ? ` and clinical report #${data.report.id} saved.` : '.'
      }`,
    });
    setReviewForm({
      reportTitle: '',
      structuredFindings: '',
      clinicianNotes: '',
      signReport: true,
    });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 mb-1">
              <ScanEye className="w-4 h-4" />
              <span>MODULE A · OCULYTICS DETECT</span>
            </div>
            <h2 className="text-xl font-semibold text-white">
              Ophthalmic Scan Intake, Quality Validation & Review Boundary
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Validates MIME format, payload size, and spatial resolution deterministically.
              When no external CV model endpoint is configured, jobs honestly enter
              demonstration mode with zero fabricated predictions.
            </p>
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2 shrink-0">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>AI inference unavailable — demonstration mode</span>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            feedback.type === 'ok'
              ? 'border-teal-500/40 bg-teal-500/10 text-teal-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Quality Check Form */}
        <form
          onSubmit={handleSubmitIntake}
          className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-4"
        >
          <h3 className="text-sm font-semibold text-white">New Scan Intake</h3>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Synthetic Patient Record
            </label>
            <select
              value={patientId}
              onChange={(e) => setPatientId(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.mrn} — {p.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Modality</label>
              <select
                value={modality}
                onChange={(e) => setModality(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="Color Fundus">Color Fundus</option>
                <option value="SD-OCT Macula">SD-OCT Macula</option>
                <option value="Anterior Segment">Anterior Segment</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Laterality</label>
              <select
                value={eyeLaterality}
                onChange={(e) => setEyeLaterality(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="OD">OD (Right Eye)</option>
                <option value="OS">OS (Left Eye)</option>
                <option value="OU">OU (Both Eyes)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1.5">
              Select Demonstration Capture or Upload Image
            </label>
            <div className="grid grid-cols-1 gap-1.5 mb-3">
              {DEMO_SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.fileName}
                  type="button"
                  onClick={() => {
                    setFileName(preset.fileName);
                    setModality(preset.modality);
                    setImageUrl(preset.imageUrl);
                    setMimeType('image/jpeg');
                    setFileSizeBytes(245000);
                    setDims({ width: 1280, height: 720 });
                  }}
                  className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                    imageUrl === preset.imageUrl
                      ? 'border-cyan-400 bg-cyan-500/10 text-cyan-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 hover:border-cyan-400 bg-slate-950/60 py-3 px-4 text-xs text-slate-300 cursor-pointer">
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>Upload Custom Fundus / OCT File</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/tiff"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-800 bg-black overflow-hidden">
            <div className="aspect-video flex items-center justify-center">
              <img
                src={imageUrl}
                alt={fileName}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="px-3 py-2 border-t border-slate-800 bg-slate-950 text-[11px] font-mono text-slate-400 flex justify-between">
              <span className="truncate">{fileName}</span>
              <span>
                {dims.width}×{dims.height}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-50"
          >
            {submitting ? 'Validating & Queuing...' : 'Validate Quality & Queue Scan'}
          </button>
        </form>

        {/* Queue & Clinician Review Workbench */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6">
            <h3 className="text-sm font-semibold text-white mb-3">
              Queued Imaging Analysis Jobs ({jobs.length})
            </h3>
            <div className="space-y-2.5 max-h-64 overflow-y-auto">
              {jobs.map((job) => {
                const active = selectedJob?.id === job.id;
                return (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setSelectedJob(job)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors flex items-center justify-between gap-3 ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">
                        #{job.id} · {job.patientLabel}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {job.image?.modality} ({job.image?.eyeLaterality}) · Quality{' '}
                        {job.image?.qualityScore}/100 ({job.image?.qualityStatus})
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-cyan-300 shrink-0">
                      {job.reviewStatus.replace('_', ' ')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedJob && (
            <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-cyan-400">
                    JOB #{selectedJob.id} · {selectedJob.patientMrn}
                  </div>
                  <h3 className="text-base font-semibold text-white">
                    {selectedJob.image?.modality} ({selectedJob.image?.eyeLaterality}) —{' '}
                    {selectedJob.patientLabel}
                  </h3>
                </div>
                <span className="font-mono text-xs text-teal-300">
                  {selectedJob.reviewStatus.replace('_', ' ')}
                </span>
              </div>

              {selectedJob.image?.imageUrl && (
                <div className="rounded-xl border border-slate-800 bg-black aspect-video flex items-center justify-center overflow-hidden">
                  <img
                    src={selectedJob.image.imageUrl}
                    alt={selectedJob.image.fileName}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2 text-xs">
                <div className="font-semibold text-amber-300">
                  Model Boundary Status: {selectedJob.status}
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {selectedJob.inferenceNote}
                </p>
                <p className="text-slate-400 leading-relaxed">
                  {selectedJob.explainabilityNote}
                </p>
              </div>

              {isClinicianOrAdmin && (
                <form
                  onSubmit={(e) => handleReviewSubmit(e, 'clinician_approved')}
                  className="border-t border-slate-800 pt-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <FileCheck2 className="w-4 h-4 text-teal-400" />
                    <span>Clinician Verification & Report Sign-Off</span>
                  </div>
                  <input
                    type="text"
                    value={reviewForm.reportTitle}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, reportTitle: e.target.value }))
                    }
                    placeholder="Report Title (e.g., Macular SD-OCT Review OD)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    required
                    value={reviewForm.structuredFindings}
                    onChange={(e) =>
                      setReviewForm((p) => ({
                        ...p,
                        structuredFindings: e.target.value,
                      }))
                    }
                    placeholder="Structured clinical observations from direct visual inspection..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    value={reviewForm.clinicianNotes}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, clinicianNotes: e.target.value }))
                    }
                    placeholder="Follow-up recommendation / clinician notes..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-slate-300">
                      <input
                        type="checkbox"
                        checked={reviewForm.signReport}
                        onChange={(e) =>
                          setReviewForm((p) => ({ ...p, signReport: e.target.checked }))
                        }
                        className="accent-cyan-400"
                      />
                      Sign clinical report immediately
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleReviewSubmit(e, 'needs_rescan')}
                        className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-amber-400 text-xs text-slate-300"
                      >
                        Flag Needs Rescan
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve & Save Report
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
