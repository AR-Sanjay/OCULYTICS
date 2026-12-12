import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Bot,
  CheckCircle2,
  Eye,
  Globe2,
  Menu,
  Microscope,
  ScanEye,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { Eye3DViewer } from './Eye3DViewer.tsx';
import { EyeExplorationExperience } from './public/EyeExplorationExperience.tsx';
import { RetinalComparisonStudio } from './public/RetinalComparisonStudio.tsx';
import {
  EYE_CONDITIONS_EDUCATION,
  VISUAL_PATHWAY_STAGES,
} from '../data/eyeConditions.ts';

export type PublicPage = 'home' | 'platform' | 'anatomy' | 'research' | 'about' | 'contact';

interface PublicSiteProps {
  activePage: PublicPage;
  onNavigate: (page: PublicPage) => void;
  onOpenAuth: () => void;
  isAuthenticated: boolean;
  onEnterWorkspace: () => void;
}

const FUNDUS_PREVIEW_IMG = '/src/assets/images/fundus_healthy_sample_1797099428508.jpg';
const OCT_PREVIEW_IMG = '/src/assets/images/oct_macula_crosssection_1797099429764.jpg';
const LAB_IMG = '/src/assets/images/ophthalmic_research_lab_1797099431645.jpg';
const PORTABLE_IMG = '/src/assets/images/portable_retinal_camera_1797099431309.jpg';

const PLATFORM_MODULES = [
  {
    code: 'MODULE A',
    name: 'OCULYTICS Detect',
    focus: 'Early Detection & Screening Architecture',
    description:
      'Structured fundus and OCT scan intake with deterministic image-quality validation, disease-specific model boundary hooks (diabetic retinopathy, glaucoma, AMD, cataracts, keratoconus), and clinician review sign-off.',
    icon: <ScanEye className="w-5 h-5 text-cyan-400" />,
  },
  {
    code: 'MODULE B',
    name: 'OCULYTICS Copilot',
    focus: 'Clinician Documentation & Synthesis Assistant',
    description:
      'Conversational workspace grounded in patient records to summarize longitudinal visits, compare measurements, explain terminology, and draft clinical summaries—always preserving physician authority.',
    icon: <Bot className="w-5 h-5 text-teal-400" />,
  },
  {
    code: 'MODULE C',
    name: 'OCULYTICS Track',
    focus: 'Longitudinal Disease Progression Monitoring',
    description:
      'Chronological examination timelines, optical curtain scan comparison, intraocular pressure, RNFL thickness, and macular thickness charts derived strictly from recorded patient measurements.',
    icon: <Activity className="w-5 h-5 text-cyan-400" />,
  },
  {
    code: 'MODULE D',
    name: 'OCULYTICS Research',
    focus: 'Ophthalmic Research Discovery Laboratory',
    description:
      'Literature organization, AI-assisted objective extraction, cross-modality comparison, and structured separation between established therapies, clinical trials, and experimental hypotheses.',
    icon: <Microscope className="w-5 h-5 text-teal-400" />,
  },
  {
    code: 'MODULE E',
    name: 'OCULYTICS Reach',
    focus: 'Global Teleophthalmology & Accessibility',
    description:
      'Remote screening queues, offline-first field clinic capture workflows, multilingual interface architecture, and portable fundus device integration pathways for underserved regions.',
    icon: <Globe2 className="w-5 h-5 text-cyan-400" />,
  },
];

const RESEARCH_DIRECTIONS = [
  {
    area: 'Retinal Degeneration',
    stage: 'Ongoing Clinical Trials & Preclinical',
    summary:
      'Investigating photoreceptor survival pathways, metabolic support, and cell preservation in inherited rod-cone dystrophies and dry geographic atrophy.',
  },
  {
    area: 'Optic Nerve Damage & Neuroprotection',
    stage: 'Experimental & Translational Research',
    summary:
      'Studying retinal ganglion cell axon survival factors, mitochondrial resilience, and optic nerve head biomechanics beyond intraocular pressure reduction.',
  },
  {
    area: 'Glaucoma',
    stage: 'Established Diagnostics & Clinical Care',
    summary:
      'Longitudinal RNFL OCT thickness monitoring, cup-to-disc evaluation, and structured screening queues to identify silent peripheral vision loss earlier.',
  },
  {
    area: 'Diabetic Retinopathy',
    stage: 'Established Screening & AI Boundary',
    summary:
      'Structured retinal photography workflows designed to connect validated microvascular grading models with timely specialist referral.',
  },
  {
    area: 'Age-Related Macular Degeneration',
    stage: 'Established Anti-VEGF & Trial Pipelines',
    summary:
      'Distinguishing proven exudative anti-VEGF management from investigational RPE cell replacement and complement modulation trials.',
  },
  {
    area: 'Corneal Disorders',
    stage: 'Established Topography & Cross-Linking',
    summary:
      'Early keratoconus progression tracking and anterior segment anatomical modeling to protect refractive integrity.',
  },
  {
    area: 'Retinal Regeneration',
    stage: 'Experimental Hypothesis',
    summary:
      'Preclinical exploration of Muller glia reprogramming and endogenous cellular regeneration pathways; not yet clinically validated in humans.',
  },
  {
    area: 'Gene Therapy & Stem-Cell Research',
    stage: 'Targeted Clinical Trials & Research',
    summary:
      'Evaluating AAV vector delivery, optogenetic sensitization, and iPSC-derived retinal pigment epithelium scaffolds under strict trial safety protocols.',
  },
];

export const PublicSite: React.FC<PublicSiteProps> = ({
  activePage,
  onNavigate,
  onOpenAuth,
  isAuthenticated,
  onEnterWorkspace,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const heroGlowRef = useRef<HTMLDivElement | null>(null);

  const [contactForm, setContactForm] = useState({
    fullName: '',
    organization: '',
    email: '',
    roleInterest: 'Clinical Collaboration',
    message: '',
  });
  const [contactStatus, setContactStatus] = useState<{
    submitting: boolean;
    success?: string;
    error?: string;
  }>({ submitting: false });

  const handlePrimaryWorkspaceAction = () => {
    if (isAuthenticated) {
      onEnterWorkspace();
    } else {
      onOpenAuth();
    }
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!heroGlowRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    heroGlowRef.current.style.background = `radial-gradient(620px circle at ${x}px ${y}px, rgba(34, 211, 238, 0.085), transparent 65%)`;
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactStatus({ submitting: true });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setContactStatus({
          submitting: false,
          error: data.error || 'Please check your input and try again.',
        });
        return;
      }
      setContactStatus({
        submitting: false,
        success: `Inquiry logged (Reference #${data.referenceId}). Our team will review your submission.`,
      });
      setContactForm({
        fullName: '',
        organization: '',
        email: '',
        roleInterest: 'Clinical Collaboration',
        message: '',
      });
    } catch {
      setContactStatus({
        submitting: false,
        error: 'Network error while submitting form.',
      });
    }
  };

  const navItems: Array<{ page: PublicPage; label: string }> = [
    { page: 'platform', label: 'Platform' },
    { page: 'anatomy', label: 'Explore Eye' },
    { page: 'research', label: 'Research' },
    { page: 'about', label: 'About' },
    { page: 'contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen bg-[#060911] text-[#f4f7fb] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060911]/95">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-cyan-400" />
            <span>OCULYTICS</span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            {navItems.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => onNavigate(item.page)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  activePage === item.page
                    ? 'text-cyan-300 border-cyan-400'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handlePrimaryWorkspaceAction}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Enter Workspace' : 'Open Workspace'}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg border border-slate-800 text-slate-300 hover:text-white"
              aria-label="Toggle navigation menu"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileNavOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-slate-800 bg-[#080d18] overflow-hidden"
            >
              <div className="px-6 py-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('home');
                    setMobileNavOpen(false);
                  }}
                  className="text-left text-sm text-slate-200 py-1"
                >
                  Home
                </button>
                {navItems.map((item) => (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => {
                      onNavigate(item.page);
                      setMobileNavOpen(false);
                    }}
                    className="text-left text-sm text-slate-200 py-1"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === 'home' && (
            <motion.div
              key="page-home"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {/* Signature OCULYTICS 2.0 Hero Section */}
              <section
                onPointerMove={handleHeroPointerMove}
                className="relative overflow-hidden border-b border-slate-800/80 bg-scientific-grid"
              >
                <div
                  ref={heroGlowRef}
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                />

                <div className="relative mx-auto max-w-7xl px-6 py-12 lg:py-16">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    {/* Left Column: Typography & CTAs */}
                    <motion.div
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.45 }}
                      className="lg:col-span-5"
                    >
                      <p className="text-xs font-mono font-medium text-cyan-400 tracking-[0.16em] uppercase mb-4">
                        ADVANCED OPHTHALMIC INTELLIGENCE
                      </p>
                      <h1
                        className="font-display font-bold tracking-tight text-white leading-[1.04] mb-5"
                        style={{
                          fontSize: 'clamp(2.35rem, 4.1vw, 3.85rem)',
                          textWrap: 'balance',
                        }}
                      >
                        THE FUTURE OF VISION STARTS HERE.
                      </h1>
                      <p className="text-base text-slate-300 leading-relaxed max-w-xl mb-7">
                        OCULYTICS unites an anatomically detailed, cursor-responsive 3D human eye
                        with clinical ophthalmology workflows, longitudinal OCT & fundus tracking,
                        and vision restoration research intelligence.
                      </p>

                      <div className="flex flex-wrap items-center gap-3.5 mb-7">
                        <button
                          type="button"
                          onClick={() => onNavigate('platform')}
                          className="px-6 py-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-transform hover:-translate-y-0.5 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                        >
                          Explore Platform
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('research')}
                          className="px-6 py-3 rounded-lg border border-slate-700 hover:border-cyan-400/60 bg-slate-900/70 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
                        >
                          Discover Research
                        </button>
                      </div>

                      <div className="mb-7">
                        <button
                          type="button"
                          onClick={() => onNavigate('anatomy')}
                          className="text-xs font-mono text-teal-300 hover:text-cyan-300 inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Launch Full 5-Mode 3D Eye Explorer & Pathway Simulator
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Clean Imaging Modality Preview Pair */}
                      <div className="grid grid-cols-2 gap-3.5 max-w-md">
                        <div className="rounded-xl border border-slate-800 bg-[#0b101d] p-2.5">
                          <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-950 mb-2">
                            <img
                              src={FUNDUS_PREVIEW_IMG}
                              alt="Retinal fundus demonstration preview"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="text-[11px] font-medium text-slate-200">
                            Retinal Fundus Intake
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Vascular & optic disc map
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-800 bg-[#0b101d] p-2.5">
                          <div className="aspect-[16/10] rounded-lg overflow-hidden bg-slate-950 mb-2">
                            <img
                              src={OCT_PREVIEW_IMG}
                              alt="OCT macular cross-section demonstration preview"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="text-[11px] font-medium text-slate-200">
                            Macular SD-OCT Scan
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Stratified foveal profile
                          </div>
                        </div>
                      </div>
                    </motion.div>

                    {/* Right Column: Dominant Interactive Cursor-Responsive 3D Human Eye */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.55 }}
                      className="lg:col-span-7"
                    >
                      <Eye3DViewer variant="hero" initialViewMode="external" />
                    </motion.div>
                  </div>
                </div>
              </section>

              {/* Architecture Metrics Strip */}
              <section className="border-b border-slate-800/80 bg-[#080c16]">
                <div className="mx-auto max-w-7xl px-6 py-10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                    <h2 className="text-xs font-mono text-slate-300 uppercase tracking-wider">
                      Platform Architecture Capacity · Demonstration Environment
                    </h2>
                    <span className="text-xs text-slate-400">
                      Simulated environment metrics · Not clinical validation claims
                    </span>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
                    {[
                      {
                        label: 'Selectable 3D Structures',
                        value: '14',
                        sub: '5 interactive exploration modes',
                        accent: 'text-cyan-400',
                      },
                      {
                        label: 'Intelligence Modules',
                        value: '05',
                        sub: 'Detect · Copilot · Track · Research · Reach',
                        accent: 'text-teal-400',
                      },
                      {
                        label: 'Synthetic Cohort Cases',
                        value: '06',
                        sub: 'Persistent PostgreSQL longitudinal records',
                        accent: 'text-slate-300',
                      },
                      {
                        label: 'Authorized Role Views',
                        value: '03',
                        sub: 'Ophthalmologist · Researcher · Admin',
                        accent: 'text-slate-300',
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-xl border border-slate-800 bg-[#0b101d] p-5"
                      >
                        <div className="text-xs text-slate-400 mb-1">{stat.label}</div>
                        <div className="text-3xl font-mono font-semibold text-white tabular-nums">
                          {stat.value}
                        </div>
                        <div className={`text-xs mt-1 ${stat.accent}`}>{stat.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Understanding Vision & When Vision Is At Risk Interactive Preview */}
              <section className="mx-auto max-w-7xl px-6 py-16 lg:py-20 border-b border-slate-800/80 space-y-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-6 space-y-4">
                    <p className="text-xs font-mono text-teal-400 tracking-wide">
                      UNDERSTANDING VISION · INTERACTIVE ANATOMICAL PATHWAY
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      Follow every photon from the cornea to the visual cortex.
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Step through our 7-stage visual pathway simulator and inspect how
                      conditions such as diabetic retinopathy, glaucoma, AMD, cataracts, and
                      keratoconus affect distinct structures in 3D space.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      {EYE_CONDITIONS_EDUCATION.map((cond) => (
                        <button
                          key={cond.id}
                          type="button"
                          onClick={() => onNavigate('anatomy')}
                          className="px-3 py-1.5 rounded-lg border border-slate-800 bg-[#0b101d] hover:border-cyan-400/60 text-xs text-slate-200 transition-colors"
                        >
                          {cond.name}
                        </button>
                      ))}
                    </div>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('anatomy')}
                        className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Open Interactive 3D Eye & Disease Visualizer
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {VISUAL_PATHWAY_STAGES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onNavigate('anatomy')}
                        className="text-left rounded-xl border border-slate-800 hover:border-cyan-500/50 bg-[#0b101d] p-4 transition-colors"
                      >
                        <div className="font-mono text-xs text-cyan-400 mb-1">{st.step}</div>
                        <div className="text-xs font-semibold text-white mb-1">{st.label}</div>
                        <div className="text-[11px] text-slate-400 leading-snug">
                          {st.shortTitle}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Five Platform Pillars */}
              <section className="mx-auto max-w-7xl px-6 py-16 lg:py-20 border-b border-slate-800/80">
                <div className="max-w-2xl mb-12">
                  <p className="text-xs font-mono text-cyan-400 mb-2">
                    INTEGRATED CLINICAL & RESEARCH ECOSYSTEM
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-white mb-3">
                    Five connected modules built for ophthalmic workflows.
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    Every module shares persistent PostgreSQL clinical records and transparent AI
                    boundaries so validated computer-vision models and clinical teams operate
                    cleanly together.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {PLATFORM_MODULES.map((mod, idx) => (
                    <motion.div
                      key={mod.name}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.15 }}
                      transition={{ duration: 0.35, delay: idx * 0.04 }}
                      className="rounded-2xl border border-slate-800 hover:border-cyan-500/40 bg-[#0b101d] p-6 flex flex-col justify-between transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs font-mono text-slate-400">{mod.code}</span>
                          {mod.icon}
                        </div>
                        <h3 className="text-lg font-semibold text-white mb-1">{mod.name}</h3>
                        <p className="text-xs text-teal-400 mb-3">{mod.focus}</p>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {mod.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handlePrimaryWorkspaceAction}
                        className="mt-6 text-left text-xs font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1.5"
                      >
                        Launch module in workspace
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </section>

              {/* Retinal Scan Comparison Studio Showcase */}
              <section className="mx-auto max-w-7xl px-6 py-16 lg:py-20 border-b border-slate-800/80">
                <div className="max-w-2xl mb-8">
                  <p className="text-xs font-mono text-cyan-400 mb-2">
                    SIGNATURE DIAGNOSTIC WORKFLOW
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-white mb-2">
                    Compare retinal fundus & SD-OCT scans interactively.
                  </h2>
                  <p className="text-sm text-slate-300">
                    Drag the optical comparison curtain across baseline retinal imagery and macular
                    OCT cross-sections, or switch to dual side-by-side inspection.
                  </p>
                </div>
                <RetinalComparisonStudio />
              </section>

              {/* Clinical Safeguards & AI Boundary */}
              <section className="mx-auto max-w-7xl px-6 py-16 lg:py-20 border-b border-slate-800/80">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                  <div className="lg:col-span-5">
                    <p className="text-xs font-mono text-cyan-400 mb-2">
                      CLINICAL SAFEGUARDS & WORKFLOW
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-white mb-4">
                      Transparent AI architecture with physician review at the center.
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed mb-6">
                      OCULYTICS strictly separates general-purpose language intelligence from
                      validated computer-vision diagnostic endpoints. When no validated imaging
                      model is connected, the platform explicitly operates in demonstration mode
                      and never fabricates diagnostic predictions.
                    </p>
                    <div className="rounded-xl border border-slate-800 bg-[#0b101d] p-4 flex items-start gap-3">
                      <Shield className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
                      <div className="text-xs text-slate-300 leading-relaxed">
                        Every AI-assisted draft note or research summary is labeled as generated
                        output and requires clinician verification before inclusion in signed
                        reports.
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        step: '01',
                        title: 'Scan Intake & Quality Check',
                        body: 'Fundus and OCT uploads undergo MIME, payload size, and spatial resolution verification prior to queuing.',
                      },
                      {
                        step: '02',
                        title: 'Model Boundary Execution',
                        body: 'Configured endpoints process imaging; unconfigured deployments surface transparent demonstration state.',
                      },
                      {
                        step: '03',
                        title: 'Clinician Review & Copilot Draft',
                        body: 'Ophthalmologists review scans, inspect longitudinal IOP/RNFL trends, and draft structured reports.',
                      },
                      {
                        step: '04',
                        title: 'Longitudinal Track & Reach',
                        body: 'Follow-up schedules and remote teleophthalmology referrals close the loop across clinic and outreach sites.',
                      },
                    ].map((item) => (
                      <div
                        key={item.step}
                        className="rounded-xl border border-slate-800 bg-[#0b101d] p-5"
                      >
                        <div className="font-mono text-xs text-cyan-400 mb-2">{item.step}</div>
                        <h3 className="text-base font-semibold text-white mb-2">{item.title}</h3>
                        <p className="text-xs text-slate-400 leading-relaxed">{item.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Global Vision Initiative */}
              <section className="mx-auto max-w-7xl px-6 py-16 lg:py-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                  <div className="lg:col-span-6">
                    <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                      <img
                        src={PORTABLE_IMG}
                        alt="Portable handheld retinal imaging camera hardware"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <div className="lg:col-span-6">
                    <p className="text-xs font-mono text-teal-400 mb-2">
                      GLOBAL VISION INITIATIVE
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-white mb-4">
                      Extending ophthalmic screening beyond tertiary hospitals.
                    </h2>
                    <p className="text-sm text-slate-300 leading-relaxed mb-6">
                      Through OCULYTICS Reach, community screening clinics can queue retinal
                      captures offline, tag regional language preferences, and prioritize
                      referrals for remote ophthalmologist review—bridging specialist shortages
                      without overclaiming clinical automation.
                    </p>
                    <button
                      type="button"
                      onClick={handlePrimaryWorkspaceAction}
                      className="px-5 py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm transition-colors inline-flex items-center gap-2"
                    >
                      Explore Reach Queue in Workspace
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {activePage === 'anatomy' && (
            <motion.section
              key="page-anatomy"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl px-6 py-12 lg:py-16"
            >
              <EyeExplorationExperience />
            </motion.section>
          )}

          {activePage === 'platform' && (
            <motion.section
              key="page-platform"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl px-6 py-12 lg:py-16 space-y-12"
            >
              <div className="max-w-3xl">
                <p className="text-xs font-mono text-cyan-400 mb-2">PLATFORM ARCHITECTURE</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-4">
                  Five Intelligence Modules Unified on One Clinical Data Layer
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Built with role-based access control, PostgreSQL clinical persistence,
                  server-side Gemini language intelligence, and modular imaging model interfaces.
                </p>
              </div>

              <div className="space-y-5">
                {PLATFORM_MODULES.map((mod) => (
                  <div
                    key={mod.name}
                    className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
                  >
                    <div className="lg:col-span-4">
                      <div className="flex items-center gap-2.5 mb-2">
                        {mod.icon}
                        <span className="text-xs font-mono text-slate-400">{mod.code}</span>
                      </div>
                      <h2 className="text-2xl font-semibold text-white">{mod.name}</h2>
                      <p className="text-xs text-teal-400 mt-1">{mod.focus}</p>
                    </div>
                    <div className="lg:col-span-6 text-sm text-slate-300 leading-relaxed">
                      {mod.description}
                    </div>
                    <div className="lg:col-span-2 flex lg:justify-end">
                      <button
                        type="button"
                        onClick={handlePrimaryWorkspaceAction}
                        className="px-4 py-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        Open Module
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <RetinalComparisonStudio />
            </motion.section>
          )}

          {activePage === 'research' && (
            <motion.section
              key="page-research"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl px-6 py-12 lg:py-16"
            >
              <div className="max-w-3xl mb-10">
                <p className="text-xs font-mono text-teal-400 mb-2">
                  RESEARCH DISCOVERY LABORATORY
                </p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-4">
                  Separating Established Evidence from Experimental Frontiers
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  OCULYTICS Research organizes literature across retinal preservation, optic
                  nerve neuroprotection, and regenerative hypotheses while strictly distinguishing
                  proven clinical standards from ongoing trials and preclinical concepts.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                {RESEARCH_DIRECTIONS.map((dir) => (
                  <div
                    key={dir.area}
                    className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6"
                  >
                    <div className="text-xs font-mono text-cyan-400 mb-2">{dir.stage}</div>
                    <h2 className="text-xl font-semibold text-white mb-2">{dir.area}</h2>
                    <p className="text-sm text-slate-300 leading-relaxed">{dir.summary}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">
                    Open the OCULYTICS Research Discovery Laboratory
                  </h3>
                  <p className="text-sm text-slate-400">
                    Search categorized manuscripts, generate AI-assisted summaries, and compare
                    experimental approaches with verifiable citations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePrimaryWorkspaceAction}
                  className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  Launch Research Workspace
                </button>
              </div>
            </motion.section>
          )}

          {activePage === 'about' && (
            <motion.section
              key="page-about"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-7xl px-6 py-12 lg:py-16"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center mb-14">
                <div className="lg:col-span-6">
                  <p className="text-xs font-mono text-cyan-400 mb-2">ABOUT OCULYTICS</p>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-4">
                    Addressing Preventable Vision Loss Through Connected Clinical Intelligence
                  </h1>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">
                    Millions of people experience avoidable visual impairment because early
                    retinal and optic nerve changes often progress silently before symptoms
                    appear, while ophthalmic imaging, longitudinal records, and specialist
                    expertise remain fragmented.
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    OCULYTICS is engineered to unify early screening workflows, clinician
                    documentation support, longitudinal tracking, translational research
                    intelligence, and remote screening access in a single auditable platform.
                  </p>
                </div>
                <div className="lg:col-span-6">
                  <div className="aspect-video rounded-2xl overflow-hidden border border-slate-800 bg-slate-950">
                    <img
                      src={LAB_IMG}
                      alt="Ophthalmic research and optical coherence tomography laboratory"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    title: 'Preventable Vision Loss',
                    text: 'Conditions such as diabetic retinopathy and open-angle glaucoma benefit substantially from earlier detection and consistent follow-up adherence.',
                  },
                  {
                    title: 'Specialist Access Shortage',
                    text: 'Remote and underserved clinics often lack onsite ophthalmologists. Structured teleophthalmology referral queues help prioritize scarce specialist time.',
                  },
                  {
                    title: 'Evidence-First Engineering',
                    text: 'Every module respects regulatory boundaries: synthetic demo data is clearly labeled, and AI outputs never replace qualified medical judgment.',
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6"
                  >
                    <h2 className="text-lg font-semibold text-white mb-2">{card.title}</h2>
                    <p className="text-sm text-slate-300 leading-relaxed">{card.text}</p>
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {activePage === 'contact' && (
            <motion.section
              key="page-contact"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-4xl px-6 py-12 lg:py-16"
            >
              <div className="mb-10">
                <p className="text-xs font-mono text-cyan-400 mb-2">CONTACT & COLLABORATION</p>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-3">
                  Connect with the OCULYTICS Team
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Reach out regarding clinical research collaborations, teleophthalmology pilot
                  architecture, or technical evaluation. Submissions are stored directly in our
                  PostgreSQL database.
                </p>
              </div>

              <form
                onSubmit={handleContactSubmit}
                className="rounded-2xl border border-slate-800 bg-[#0b101d] p-6 sm:p-8 space-y-5"
              >
                {contactStatus.success && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-teal-500/40 bg-teal-500/10 p-4 text-sm text-teal-200">
                    <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>{contactStatus.success}</span>
                  </div>
                )}
                {contactStatus.error && (
                  <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
                    {contactStatus.error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.fullName}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      placeholder="Dr. Jordan Patel"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Institution / Clinic
                    </label>
                    <input
                      type="text"
                      value={contactForm.organization}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, organization: e.target.value }))
                      }
                      placeholder="Department of Ophthalmology"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, email: e.target.value }))
                      }
                      placeholder="clinician@institution.org"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Area of Interest
                    </label>
                    <select
                      value={contactForm.roleInterest}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, roleInterest: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    >
                      <option value="Clinical Collaboration">Clinical Collaboration</option>
                      <option value="Ophthalmic Research">Ophthalmic Research</option>
                      <option value="Teleophthalmology Outreach">Teleophthalmology Outreach</option>
                      <option value="AI Model Integration">AI Model Integration</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={contactForm.message}
                    onChange={(e) =>
                      setContactForm((prev) => ({ ...prev, message: e.target.value }))
                    }
                    placeholder="Share details regarding your clinical workflow or research inquiry..."
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactStatus.submitting}
                  className="px-6 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm transition-colors disabled:opacity-60"
                >
                  {contactStatus.submitting ? 'Submitting...' : 'Submit Inquiry'}
                </button>
              </form>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#05070d]">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-800/70">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2 text-white font-bold text-base mb-2">
                <Eye className="w-4 h-4 text-cyan-400" />
                OCULYTICS
              </div>
              <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                Intelligence for Every Vision. Software architecture for ophthalmology
                workflows, longitudinal tracking, and vision restoration research.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
              {navItems.map((n) => (
                <button
                  key={n.page}
                  type="button"
                  onClick={() => onNavigate(n.page)}
                  className="hover:text-white transition-colors"
                >
                  {n.label}
                </button>
              ))}
            </div>
            <div className="md:col-span-3 text-xs text-slate-400">
              <div>contact@oculytics.org</div>
              <div className="mt-1">Global Ophthalmic Intelligence Platform</div>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>
              Medical Disclaimer: OCULYTICS is an informational and research workflow platform,
              not a substitute for licensed ophthalmic diagnosis or clinical care.
            </span>
            <span>© 2026 OCULYTICS</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
