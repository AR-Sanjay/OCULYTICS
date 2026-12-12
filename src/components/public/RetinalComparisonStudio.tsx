import React, { useState } from 'react';
import { Columns2, MoveHorizontal } from 'lucide-react';

export interface ScanItem {
  id: string | number;
  title: string;
  modality: string;
  subtitle: string;
  imageUrl: string;
}

const DEFAULT_DEMO_SCANS: ScanItem[] = [
  {
    id: 'fundus-baseline',
    title: 'Posterior Pole Baseline',
    modality: 'Color Fundus',
    subtitle: 'Normal macular luteal reflex & clear media',
    imageUrl: '/src/assets/images/fundus_healthy_sample_1797099428508.jpg',
  },
  {
    id: 'fundus-vascular',
    title: 'Optic Disc & Vascular Arcade',
    modality: 'Color Fundus',
    subtitle: 'High-contrast arteriovenous branching reference',
    imageUrl: '/src/assets/images/fundus_vascular_sample_1797099430131.jpg',
  },
  {
    id: 'oct-macula',
    title: 'Foveal Cross-Sectional B-Scan',
    modality: 'SD-OCT',
    subtitle: 'Stratified retinal pigment epithelium & photoreceptor layer',
    imageUrl: '/src/assets/images/oct_macula_crosssection_1797099429764.jpg',
  },
];

interface RetinalComparisonStudioProps {
  scans?: ScanItem[];
  heading?: string;
  caption?: string;
}

export const RetinalComparisonStudio: React.FC<RetinalComparisonStudioProps> = ({
  scans,
  heading = 'Retinal Scan Comparison Studio',
  caption = 'Compare baseline and longitudinal retinal captures side-by-side or via an interactive optical split curtain. Demonstration imagery only.',
}) => {
  const items = scans && scans.length > 0 ? scans : DEFAULT_DEMO_SCANS;
  const [mode, setMode] = useState<'curtain' | 'side_by_side'>('curtain');
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(items.length > 1 ? 1 : 0);
  const [splitPercent, setSplitPercent] = useState(50);

  const leftScan = items[leftIdx] ?? items[0];
  const rightScan = items[rightIdx] ?? items[0];

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#0b101d] p-6 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white">{heading}</h3>
          <p className="text-xs text-slate-400 mt-1">{caption}</p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setMode('curtain')}
            className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              mode === 'curtain'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
            Split Overlay
          </button>
          <button
            type="button"
            onClick={() => setMode('side_by_side')}
            className={`px-3 py-1.5 rounded text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              mode === 'side_by_side'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Side-by-Side
          </button>
        </div>
      </div>

      {/* Selector Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
          <span className="text-xs font-mono text-cyan-300 shrink-0">SCAN A</span>
          <select
            value={leftIdx}
            onChange={(e) => setLeftIdx(Number(e.target.value))}
            className="bg-transparent text-xs text-white focus:outline-none truncate max-w-[230px]"
          >
            {items.map((item, idx) => (
              <option key={item.id} value={idx} className="bg-[#0b101d]">
                {item.modality} — {item.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
          <span className="text-xs font-mono text-teal-300 shrink-0">SCAN B</span>
          <select
            value={rightIdx}
            onChange={(e) => setRightIdx(Number(e.target.value))}
            className="bg-transparent text-xs text-white focus:outline-none truncate max-w-[230px]"
          >
            {items.map((item, idx) => (
              <option key={item.id} value={idx} className="bg-[#0b101d]">
                {item.modality} — {item.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === 'curtain' ? (
        <div className="space-y-3">
          <div className="relative aspect-[16/9] max-h-[420px] w-full rounded-xl overflow-hidden border border-slate-800 bg-black select-none">
            <img
              src={rightScan.imageUrl}
              alt={rightScan.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={leftScan.imageUrl}
                alt={leftScan.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-black"
              />
            </div>

            {/* Split Divider Line */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-cyan-400"
              style={{ left: `${splitPercent}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#060911] border border-cyan-400 flex items-center justify-center text-cyan-300">
                <MoveHorizontal className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 rounded bg-[#060911]/90 border border-slate-800 text-[11px] text-cyan-300 font-mono">
              A: {leftScan.title}
            </div>
            <div className="pointer-events-none absolute bottom-3 right-3 px-2.5 py-1 rounded bg-[#060911]/90 border border-slate-800 text-[11px] text-teal-300 font-mono">
              B: {rightScan.title}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="font-mono text-[11px] whitespace-nowrap">Curtain Position</span>
            <input
              type="range"
              min={5}
              max={95}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              className="flex-1 accent-cyan-400 cursor-pointer"
              aria-label="Scan comparison split curtain slider"
            />
            <span className="font-mono text-cyan-300 w-10 text-right tabular-nums">
              {splitPercent}%
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { tag: 'SCAN A', color: 'text-cyan-300', scan: leftScan },
            { tag: 'SCAN B', color: 'text-teal-300', scan: rightScan },
          ].map((slot) => (
            <div
              key={slot.tag}
              className="rounded-xl border border-slate-800 bg-black overflow-hidden"
            >
              <div className="aspect-video flex items-center justify-center">
                <img
                  src={slot.scan.imageUrl}
                  alt={slot.scan.title}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className={`font-mono mr-2 ${slot.color}`}>{slot.tag}</span>
                  <span className="text-white font-medium">{slot.scan.title}</span>
                </div>
                <span className="text-slate-400 font-mono text-[11px]">{slot.scan.modality}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
