import type { EyeStructureId } from './eyeAnatomy.ts';

export interface VisualPathwayStage {
  id: string;
  step: string;
  label: string;
  shortTitle: string;
  structureId: EyeStructureId | null;
  opticalRole: string;
  summary: string;
  scientificMetric: string;
  beamZ: number;
}

export const VISUAL_PATHWAY_STAGES: VisualPathwayStage[] = [
  {
    id: 'light',
    step: '01',
    label: 'Incident Light',
    shortTitle: 'Light Wavefront',
    structureId: null,
    opticalRole: 'Photon Emission & Reflection',
    summary:
      'Reflected electromagnetic wavelengths (380–740 nm) arrive from the visual field as converging or parallel wavefronts.',
    scientificMetric: 'Visible spectrum: 380–740 nm',
    beamZ: 1.85,
  },
  {
    id: 'cornea',
    step: '02',
    label: 'Cornea',
    shortTitle: 'Primary Refraction',
    structureId: 'cornea',
    opticalRole: 'Fixed Air-Tear Refractive Interface',
    summary:
      'The curved corneal surface bends incoming light rays sharply inward across the air-tear film boundary.',
    scientificMetric: 'Refractive power: ~43 Diopters',
    beamZ: 1.24,
  },
  {
    id: 'pupil',
    step: '03',
    label: 'Pupil',
    shortTitle: 'Aperture Regulation',
    structureId: 'pupil',
    opticalRole: 'Dynamic Irradiance Gating',
    summary:
      'The iris constricts or dilates the pupillary aperture (2–8 mm) to regulate retinal photon flux and depth of focus.',
    scientificMetric: 'Dynamic range: 2.0 – 8.0 mm',
    beamZ: 0.88,
  },
  {
    id: 'lens',
    step: '04',
    label: 'Lens',
    shortTitle: 'Fine Accommodation',
    structureId: 'lens',
    opticalRole: 'Variable Focal Alignment',
    summary:
      'Zonular tension adjusts the biconvex crystalline lens curvature to bring near or distant planes onto the retina.',
    scientificMetric: 'Focal length: ~17 mm optical equivalent',
    beamZ: 0.56,
  },
  {
    id: 'retina',
    step: '05',
    label: 'Retina & Fovea',
    shortTitle: 'Phototransduction',
    structureId: 'fovea',
    opticalRole: 'Photon-to-Electrochemical Conversion',
    summary:
      'Focused inverted imagery activates ~126 million rod and cone photoreceptors, initiating graded neural encoding.',
    scientificMetric: 'Foveal cone density: ~199,000 / mm²',
    beamZ: -0.92,
  },
  {
    id: 'optic_nerve',
    step: '06',
    label: 'Optic Nerve',
    shortTitle: 'Axonal Transmission',
    structureId: 'optic_nerve',
    opticalRole: 'Cranial Nerve II Signal Relay',
    summary:
      'Over 1.2 million retinal ganglion cell axons converge at the optic disc and conduct encoded spikes posteriorly.',
    scientificMetric: 'Conduction: ~1.2M myelinated axons',
    beamZ: -1.65,
  },
  {
    id: 'brain',
    step: '07',
    label: 'Visual Cortex',
    shortTitle: 'Perceptual Synthesis',
    structureId: 'optic_nerve',
    opticalRole: 'Chiasm, LGN & V1 Integration',
    summary:
      'Signals cross the optic chiasm and lateral geniculate nucleus to reach occipital cortex V1–V5 for conscious sight.',
    scientificMetric: 'Bilateral cortical reconstruction',
    beamZ: -2.35,
  },
];

export interface EyeConditionEducation {
  id: string;
  name: string;
  targetStructureId: EyeStructureId;
  affectedRegionLabel: string;
  overlayColorHex: number;
  accentHex: string;
  mechanism: string;
  symptoms: string[];
  earlyAssessmentRationale: string;
  recommendedViewMode: 'external' | 'cutaway' | 'retinal' | 'optic_nerve';
}

export const EYE_CONDITIONS_EDUCATION: EyeConditionEducation[] = [
  {
    id: 'diabetic_retinopathy',
    name: 'Diabetic Retinopathy',
    targetStructureId: 'retina',
    affectedRegionLabel: 'Retinal Microvasculature & Macula',
    overlayColorHex: 0xf43f5e,
    accentHex: '#fb7185',
    mechanism:
      'Chronic hyperglycemia damages retinal pericytes and capillary endothelium, creating microaneurysms, capillary non-perfusion, vascular leakage, and fragile neovascularization.',
    symptoms: [
      'Often completely asymptomatic during early non-proliferative stages',
      'Intermittent blurring or central distortion if diabetic macular edema develops',
      'Sudden dark floaters or visual curtain in advanced vitreous hemorrhage',
    ],
    earlyAssessmentRationale:
      'Periodic dilated fundus photography and OCT screening detect microvascular changes years before irreversible macular injury occurs.',
    recommendedViewMode: 'retinal',
  },
  {
    id: 'glaucoma',
    name: 'Glaucoma',
    targetStructureId: 'optic_disc',
    affectedRegionLabel: 'Optic Nerve Head & RNFL',
    overlayColorHex: 0xf59e0b,
    accentHex: '#fbbf24',
    mechanism:
      'Progressive apoptosis of retinal ganglion cells and thinning of the retinal nerve fiber layer (RNFL), frequently associated with elevated intraocular pressure or vascular vulnerability at the lamina cribrosa.',
    symptoms: [
      'Painless, silent peripheral visual field constriction in open-angle disease',
      'Central reading acuity often remains preserved until late structural loss',
      'Halos, brow ache, or abrupt vision drop in acute angle-closure crises',
    ],
    earlyAssessmentRationale:
      'Because lost ganglion axons cannot currently be regenerated, longitudinal OCT RNFL thickness and optic disc cup-to-disc monitoring are vital to preserve remaining sight.',
    recommendedViewMode: 'optic_nerve',
  },
  {
    id: 'amd',
    name: 'Age-Related Macular Degeneration',
    targetStructureId: 'macula',
    affectedRegionLabel: 'Macula, Fovea & Choroid',
    overlayColorHex: 0xf97316,
    accentHex: '#fb923c',
    mechanism:
      'Accumulation of subretinal drusen deposits and retinal pigment epithelium dysfunction (dry AMD), or abnormal submacular choroidal neovascular fluid leakage (wet AMD).',
    symptoms: [
      'Wavy or distorted straight lines (metamorphopsia) on an Amsler grid',
      'Difficulty reading fine print or recognizing faces straight ahead',
      'Central grey or blurred scotoma while peripheral navigation persists',
    ],
    earlyAssessmentRationale:
      'High-resolution macular SD-OCT detects early subretinal fluid or drusen volume changes so timely anti-VEGF therapy can protect foveal photoreceptors in exudative cases.',
    recommendedViewMode: 'retinal',
  },
  {
    id: 'cataracts',
    name: 'Cataracts',
    targetStructureId: 'lens',
    affectedRegionLabel: 'Crystalline Lens',
    overlayColorHex: 0x94a3b8,
    accentHex: '#cbd5e1',
    mechanism:
      'Oxidative cross-linking and aggregation of lens crystallin proteins scatter incoming photons instead of transmitting a crisp optical image to the retina.',
    symptoms: [
      'Gradual clouding, yellowing, or loss of contrast sensitivity',
      'Marked glare and starburst halos around headlights at night',
      'Frequent shifts in eyeglass prescription without lasting clarity',
    ],
    earlyAssessmentRationale:
      'Routine anterior segment evaluation confirms whether visual decline stems purely from treatable lens opacification or concurrent retinal pathology.',
    recommendedViewMode: 'cutaway',
  },
  {
    id: 'keratoconus',
    name: 'Keratoconus',
    targetStructureId: 'cornea',
    affectedRegionLabel: 'Anterior Corneal Stroma',
    overlayColorHex: 0x38bdf8,
    accentHex: '#38bdf8',
    mechanism:
      'Progressive biomechanical weakening and stromal thinning cause the normally spherical cornea to bulge outward into an asymmetric cone, inducing irregular astigmatism.',
    symptoms: [
      'Progressive nearsightedness and rapidly changing astigmatism in adolescence or young adulthood',
      'Ghosting, monocular double vision, and light sensitivity',
      'Unsatisfactory sharpness with standard spherical spectacles',
    ],
    earlyAssessmentRationale:
      'Corneal topography screening identifies early posterior elevation changes when corneal collagen cross-linking can halt structural progression.',
    recommendedViewMode: 'external',
  },
];

export interface KnowledgeArticle {
  topic: string;
  tag: string;
  summary: string;
  keyTakeaway: string;
}

export const EYE_HEALTH_KNOWLEDGE_CARDS: KnowledgeArticle[] = [
  {
    topic: 'Understanding OCT vs. Fundus Photography',
    tag: 'Diagnostic Imaging',
    summary:
      'Color fundus photography captures a surface map of retinal vessels, macula, and optic disc, while Spectral-Domain OCT resolves micrometer-scale cross-sectional layers.',
    keyTakeaway:
      'Combining surface vascular maps with cross-sectional RNFL and macular thickness metrics provides complementary clinical context.',
  },
  {
    topic: 'Why Silent Progression Matters',
    tag: 'Preventive Ophthalmology',
    summary:
      'Conditions like open-angle glaucoma and early diabetic retinopathy rarely cause pain or early central blur because the brain compensates across overlapping visual fields.',
    keyTakeaway:
      'Baseline imaging in at-risk adults establishes a structural reference before irreversible axonal or photoreceptor loss occurs.',
  },
  {
    topic: 'Evidence Tiers in Vision Restoration',
    tag: 'Scientific Literacy',
    summary:
      'Ophthalmic progress spans established therapies (anti-VEGF, cross-linking), active Phase I–III trials (gene vectors, RPE scaffolds), and preclinical hypotheses (endogenous retinal regeneration).',
    keyTakeaway:
      'Distinguishing proven standard-of-care treatments from experimental research protects patients from misinformation.',
  },
  {
    topic: 'Teleophthalmology & Portable Screening',
    tag: 'Global Health Access',
    summary:
      'Handheld non-mydriatic cameras paired with asynchronous specialist triage allow primary clinics to flag high-risk retinal findings without onsite tertiary equipment.',
    keyTakeaway:
      'Structured image quality checks and low-bandwidth referral queues bridge specialist shortages in underserved regions.',
  },
];
