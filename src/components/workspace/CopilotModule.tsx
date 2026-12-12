import React, { useEffect, useState } from 'react';
import { Bot, Send, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

export const CopilotModule: React.FC = () => {
  const { apiFetch, capabilities } = useAuth();
  const [patients, setPatients] = useState<Array<{ id: number; mrn: string; fullName: string }>>([]);
  const [patientId, setPatientId] = useState<number>(1);
  const [mode, setMode] = useState('Visit Synthesis');
  const [audience, setAudience] = useState('Ophthalmologist');
  const [question, setQuestion] = useState(
    'Summarize longitudinal IOP, RNFL, and macular findings across recorded visits and suggest assistive follow-up checklist items.',
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<
    Array<{
      id: number;
      patientLabel: string;
      mode: string;
      question: string;
      answer: string;
      notice: string;
      modelUsed: string;
    }>
  >([]);

  useEffect(() => {
    apiFetch('/api/patients')
      .then((r) => r.json())
      .then((d) => {
        if (d.patients?.length > 0) {
          setPatients(d.patients);
          setPatientId(d.patients[0].id);
        }
      });
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/copilot/assist', {
        method: 'POST',
        body: JSON.stringify({ patientId, mode, audience, question }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Copilot request failed.');
        return;
      }
      setHistory((prev) => [
        {
          id: Date.now(),
          patientLabel: data.patientLabel,
          mode,
          question,
          answer: data.answer,
          notice: data.generatedNotice,
          modelUsed: data.modelUsed,
        },
        ...prev,
      ]);
    } catch {
      setError('Unable to reach server Copilot endpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 mb-1">
            <Bot className="w-4 h-4" />
            <span>MODULE B · OCULYTICS COPILOT</span>
          </div>
          <h2 className="text-xl font-semibold text-white">
            Record-Grounded Clinical Documentation & Synthesis Assistant
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Server-side Gemini synthesis grounded directly in PostgreSQL examination
            histories and clinician notes. Assistive drafts always require physician
            verification.
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-300 shrink-0">
          Gemini Language Service:{' '}
          <span
            className={
              capabilities.geminiConfigured ? 'text-teal-300 font-mono' : 'text-amber-300 font-mono'
            }
          >
            {capabilities.geminiConfigured ? 'Connected' : 'Configure GEMINI_API_KEY'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleAsk}
          className="lg:col-span-5 rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-4"
        >
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Grounded Patient Record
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
              <label className="block text-[11px] text-slate-400 mb-1">Task Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="Visit Synthesis">Visit Synthesis</option>
                <option value="Progression Summary">Progression Summary</option>
                <option value="Patient-Friendly Explanation">Patient Explanation</option>
                <option value="Referral Letter Draft">Referral Letter Draft</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Audience</label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
              >
                <option value="Ophthalmologist">Ophthalmologist</option>
                <option value="Primary Care Physician">Primary Care</option>
                <option value="Patient">Patient</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Quick Prompts
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Compare baseline vs latest IOP and RNFL thickness.',
                'Draft a clear plain-language explanation of current OCT findings.',
                'Prepare a concise specialist handover summary.',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuestion(chip)}
                  className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950/70 hover:border-cyan-400/50 text-slate-300"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">
              Clinical Prompt
            </label>
            <textarea
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {loading ? 'Synthesizing from Record...' : 'Generate Assistive Draft'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {history.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-8 text-center text-xs text-slate-400">
              Select a synthetic patient record and submit a prompt to generate an
              evidence-grounded draft.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <span className="text-xs font-semibold text-white">
                    {item.patientLabel} · {item.mode}
                  </span>
                  <span className="font-mono text-[11px] text-cyan-400">
                    {item.modelUsed}
                  </span>
                </div>
                <div className="text-xs text-slate-400 italic">“{item.question}”</div>
                <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {item.answer}
                </div>
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  {item.notice}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
