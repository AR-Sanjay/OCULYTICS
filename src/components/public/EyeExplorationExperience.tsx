import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Eye,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { Eye3DViewer, type DiseaseOverlayConfig } from '../Eye3DViewer.tsx';
import {
  type EyeStructureId,
  type EyeViewMode,
} from '../../data/eyeAnatomy.ts';
import {
  EYE_CONDITIONS_EDUCATION,
  EYE_HEALTH_KNOWLEDGE_CARDS,
  VISUAL_PATHWAY_STAGES,
} from '../../data/eyeConditions.ts';

export const EyeExplorationExperience: React.FC = () => {
  const [activeExperienceTab, setActiveExperienceTab] = useState<
    'anatomy' | 'pathway' | 'conditions'
  >('anatomy');

  const [controlledMode, setControlledMode] = useState<EyeViewMode>('cutaway');
  const [controlledStructure, setControlledStructure] = useState<EyeStructureId>('retina');

  // Understanding Vision — Visual Pathway Simulator
  const [pathwayIndex, setPathwayIndex] = useState(0);
  const [pathwayPlaying, setPathwayPlaying] = useState(false);

  // When Vision Is At Risk — Educational Condition Visualizer
  const [selectedConditionId, setSelectedConditionId] = useState<string>(
    EYE_CONDITIONS_EDUCATION[0].id,
  );

  useEffect(() => {
    if (!pathwayPlaying || activeExperienceTab !== 'pathway') return;
    const timer = window.setInterval(() => {
      setPathwayIndex((prev) => (prev + 1) % VISUAL_PATHWAY_STAGES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [pathwayPlaying, activeExperienceTab]);

  const currentStage = VISUAL_PATHWAY_STAGES[pathwayIndex] ?? VISUAL_PATHWAY_STAGES[0];
  const currentCondition =
    EYE_CONDITIONS_EDUCATION.find((c) => c.id === selectedConditionId) ??
    EYE_CONDITIONS_EDUCATION[0];

  const handleSelectPathwayStage = (idx: number) => {
    setPathwayIndex(idx);
    const stage = VISUAL_PATHWAY_STAGES[idx];
    setControlledMode('cutaway');
    if (stage.structureId) {
      setControlledStructure(stage.structureId);
    }
  };

  const handleSelectCondition = (condId: string) => {
    setSelectedConditionId(condId);
    const cond = EYE_CONDITIONS_EDUCATION.find((c) => c.id === condId);
    if (cond) {
      setControlledMode(cond.recommendedViewMode);
      setControlledStructure(cond.targetStructureId);
    }
  };

  useEffect(() => {
    if (activeExperienceTab === 'pathway') {
      setControlledMode('cutaway');
      if (currentStage.structureId) {
        setControlledStructure(currentStage.structureId);
      }
    } else if (activeExperienceTab === 'conditions') {
      setControlledMode(currentCondition.recommendedViewMode);
      setControlledStructure(currentCondition.targetStructureId);
    }
  }, [activeExperienceTab, pathwayIndex, selectedConditionId]);

  const activeDiseaseOverlay: DiseaseOverlayConfig | null =
    activeExperienceTab === 'conditions'
      ? {
          targetStructureId: currentCondition.targetStructureId,
          colorHex: currentCondition.overlayColorHex,
          label: currentCondition.name,
        }
      : null;

  const activeBeamZ = activeExperienceTab === 'pathway' ? currentStage.beamZ : null;

  return (
    <div className="space-y-14">
      {/* Experience Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-800/80 pb-8">
        <div className="max-w-3xl">
          <p className="text-xs font-mono text-cyan-400 tracking-wide mb-2">
            EXPLORE THE HUMAN EYE · INTERACTIVE ANATOMY & VISION SCIENCE
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
            Inside the Optical & Neural Architecture of Sight
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Inspect all 14 anatomical structures across 5 interactive 3D modes, trace light from
            the cornea to the visual cortex, and examine how major eye conditions affect specific
            ocular layers.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 p-1 rounded-xl bg-[#0b101d] border border-slate-800 shrink-0 self-start">
          <button
            type="button"
            onClick={() => {
              setActiveExperienceTab('anatomy');
              setPathwayPlaying(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              activeExperienceTab === 'anatomy'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            3D Anatomy Explorer
          </button>
          <button
            type="button"
            onClick={() => setActiveExperienceTab('pathway')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              activeExperienceTab === 'pathway'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Understanding Vision
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveExperienceTab('conditions');
              setPathwayPlaying(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              activeExperienceTab === 'conditions'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            When Vision Is At Risk
          </button>
        </div>
      </div>

      {/* Main 3D Stage */}
      <Eye3DViewer
        variant="explorer"
        initialViewMode="cutaway"
        externalViewMode={controlledMode}
        selectedStructureId={controlledStructure}
        diseaseOverlay={activeDiseaseOverlay}
        pathwayBeamZ={activeBeamZ}
        onViewModeChange={(m) => setControlledMode(m)}
        onStructureSelect={(s) => setControlledStructure(s.id)}
      />

      {/* Contextual Section Panel Below 3D Stage */}
      {activeExperienceTab === 'pathway' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-cyan-400 mb-1">
                UNDERSTANDING VISION · VISUAL PATHWAY SIMULATOR
              </div>
              <h2 className="text-2xl font-semibold text-white">
                How Photons Become Conscious Sight
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPathwayPlaying((p) => !p)}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 self-start"
            >
              {pathwayPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Pause Sequence
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Animate Pathway
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {VISUAL_PATHWAY_STAGES.map((stage, idx) => {
              const active = idx === pathwayIndex;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => handleSelectPathwayStage(idx)}
                  className={`text-left rounded-xl border p-3 transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15'
                      : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                  }`}
                >
                  <div className="text-[11px] font-mono text-cyan-400 mb-1">
                    {stage.step}
                  </div>
                  <div className="text-xs font-semibold text-white leading-snug">
                    {stage.label}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-8 space-y-2">
              <div className="text-xs font-mono text-teal-300">
                Stage {currentStage.step} · {currentStage.opticalRole}
              </div>
              <h3 className="text-lg font-semibold text-white">
                {currentStage.label} — {currentStage.shortTitle}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {currentStage.summary}
              </p>
            </div>
            <div className="md:col-span-4 rounded-lg border border-slate-800 bg-[#0b101d] p-4">
              <div className="text-[11px] font-mono text-slate-400 mb-1">
                PHYSIOLOGICAL BENCHMARK
              </div>
              <div className="text-sm font-semibold text-cyan-300">
                {currentStage.scientificMetric}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeExperienceTab === 'conditions' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-cyan-400 mb-1">
                WHEN VISION IS AT RISK · EDUCATIONAL DISEASE VISUALIZATIONS
              </div>
              <h2 className="text-2xl font-semibold text-white">
                Structural Localization of Major Ophthalmic Conditions
              </h2>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>
                Illustrative educational visualization — not patient-specific diagnostic output.
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {EYE_CONDITIONS_EDUCATION.map((cond) => {
              const active = cond.id === selectedConditionId;
              return (
                <button
                  key={cond.id}
                  type="button"
                  onClick={() => handleSelectCondition(cond.id)}
                  className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {cond.name}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-slate-950/60 p-5 space-y-4">
              <div>
                <div className="text-xs font-mono text-teal-300 mb-1">
                  TARGET STRUCTURE · {currentCondition.affectedRegionLabel}
                </div>
                <h3 className="text-xl font-semibold text-white">{currentCondition.name}</h3>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-200 mb-1">
                  Pathophysiological Mechanism
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {currentCondition.mechanism}
                </p>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-200 mb-1">
                  Why Early Assessment Matters
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {currentCondition.earlyAssessmentRationale}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-950/60 p-5">
              <div className="text-xs font-semibold text-slate-200 mb-3">
                Typical Clinical Manifestations & Warning Signs
              </div>
              <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
                {currentCondition.symptoms.map((sym) => (
                  <li key={sym} className="flex items-start gap-2.5">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />
                    <span>{sym}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Eye Health Knowledge Centre */}
      <div className="space-y-6 pt-4 border-t border-slate-800/80">
        <div className="flex items-center gap-2 text-xs font-mono text-teal-400">
          <BookOpen className="w-4 h-4" />
          <span>EYE HEALTH KNOWLEDGE CENTRE</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EYE_HEALTH_KNOWLEDGE_CARDS.map((card) => (
            <div
              key={card.topic}
              className="rounded-xl border border-slate-800 bg-[#0b101d] p-6 space-y-2.5"
            >
              <div className="text-[11px] font-mono text-cyan-400">{card.tag}</div>
              <h3 className="text-base font-semibold text-white">{card.topic}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{card.summary}</p>
              <p className="text-xs text-teal-300/90 leading-relaxed pt-1 border-t border-slate-800/70">
                {card.keyTakeaway}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
