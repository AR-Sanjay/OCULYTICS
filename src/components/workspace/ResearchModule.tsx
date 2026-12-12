import React, { useEffect, useState } from 'react';
import { GitCompare, Microscope, Plus, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface PaperRow {
  id: number;
  title: string;
  authors: string;
  journal: string;
  publicationYear: number;
  category: string;
  evidenceStage: string;
  abstractText: string;
  aiSummary: string;
  keyFindings: string;
  citation: string;
}

interface ResearchNoteRow {
  id: number;
  noteTitle: string;
  content: string;
  createdAt: string;
}

export const ResearchModule: React.FC = () => {
  const { apiFetch } = useAuth();
  const [papers, setPapers] = useState<PaperRow[]>([]);
  const [notes, setNotes] = useState<ResearchNoteRow[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [comparison, setComparison] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');

  const loadResearch = async () => {
    const res = await apiFetch('/api/research/papers');
    const data = await res.json();
    if (res.ok) {
      setPapers(data.papers || []);
      setNotes(data.notes || []);
    }
  };

  useEffect(() => {
    loadResearch();
  }, []);

  const categories = ['All', ...Array.from(new Set(papers.map((p) => p.category)))];
  const visiblePapers =
    categoryFilter === 'All'
      ? papers
      : papers.filter((p) => p.category === categoryFilter);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-3), id],
    );
  };

  const handleSummarize = async (id: number) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await apiFetch(`/api/research/papers/${id}/summarize`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not generate AI summary.');
        return;
      }
      await loadResearch();
    } finally {
      setBusyId(null);
    }
  };

  const handleCompare = async () => {
    if (selectedIds.length < 2) return;
    setComparing(true);
    setError(null);
    try {
      const res = await apiFetch('/api/research/compare', {
        method: 'POST',
        body: JSON.stringify({ paperIds: selectedIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Comparison failed.');
        return;
      }
      setComparison(data.comparison);
    } finally {
      setComparing(false);
    }
  };

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim() || !newNoteContent.trim()) return;
    const res = await apiFetch('/api/research/notes', {
      method: 'POST',
      body: JSON.stringify({
        noteTitle: newNoteTitle,
        content: newNoteContent,
      }),
    });
    if (res.ok) {
      setNewNoteTitle('');
      setNewNoteContent('');
      loadResearch();
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-teal-400 mb-1">
            <Microscope className="w-4 h-4" />
            <span>MODULE D · OCULYTICS RESEARCH</span>
          </div>
          <h2 className="text-xl font-semibold text-white">
            Vision Restoration & Ophthalmic Literature Discovery Laboratory
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Explicitly distinguishes established clinical interventions from ongoing
            trials and preclinical hypotheses.
          </p>
        </div>

        <button
          type="button"
          disabled={selectedIds.length < 2 || comparing}
          onClick={handleCompare}
          className="px-4 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 disabled:opacity-40 shrink-0"
        >
          <GitCompare className="w-4 h-4" />
          {comparing
            ? 'Comparing Approaches...'
            : `Compare Selected (${selectedIds.length})`}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {comparison && (
        <div className="rounded-2xl border border-cyan-500/40 bg-[#0b101d] p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-cyan-300">
              AI Comparative Analysis (Server-Side Gemini Synthesis)
            </h3>
            <button
              type="button"
              onClick={() => setComparison(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
          <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
            {comparison}
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg border text-xs transition-colors ${
              categoryFilter === cat
                ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {visiblePapers.map((paper) => {
            const checked = selectedIds.includes(paper.id);
            return (
              <div
                key={paper.id}
                className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="text-cyan-400">{paper.category}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-teal-300">{paper.evidenceStage}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">
                      {paper.title}
                    </h3>
                    <div className="text-xs text-slate-400">
                      {paper.authors} · {paper.journal} ({paper.publicationYear})
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSelect(paper.id)}
                      className="accent-cyan-400"
                    />
                    Compare
                  </label>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {paper.abstractText}
                </p>

                {paper.aiSummary ? (
                  <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-4 space-y-1.5">
                    <div className="text-[11px] font-mono text-teal-300">
                      Gemini Research Synthesis
                    </div>
                    <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed">
                      {paper.aiSummary}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === paper.id}
                    onClick={() => handleSummarize(paper.id)}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-700 hover:border-cyan-400 text-xs text-cyan-300 inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {busyId === paper.id ? 'Summarizing...' : 'Synthesize with Gemini'}
                  </button>
                )}

                <div className="text-[11px] font-mono text-slate-500">
                  Citation: {paper.citation}
                </div>
              </div>
            );
          })}
        </div>

        {/* Lab Notes Panel */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0b101d] p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">Research Lab Notes</h3>
          <form onSubmit={handleSaveNote} className="space-y-2.5">
            <input
              type="text"
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              placeholder="Hypothesis or experiment note title"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <textarea
              rows={3}
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              placeholder="Document observations, protocol constraints, or trial biomarkers..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Research Note
            </button>
          </form>

          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            {notes.length === 0 ? (
              <p className="text-xs text-slate-500">No research notes saved yet.</p>
            ) : (
              notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-1"
                >
                  <div className="text-xs font-semibold text-white">{n.noteTitle}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{n.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
