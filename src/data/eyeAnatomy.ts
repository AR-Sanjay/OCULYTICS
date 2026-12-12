export type EyeStructureId =
  | 'cornea'
  | 'iris'
  | 'pupil'
  | 'lens'
  | 'sclera'
  | 'retina'
  | 'choroid'
  | 'vitreous_humor'
  | 'optic_disc'
  | 'optic_nerve'
  | 'macula'
  | 'fovea'
  | 'ciliary_body'
  | 'suspensory_ligaments';

export type EyeViewMode =
  | 'external'
  | 'cutaway'
  | 'exploded'
  | 'retinal'
  | 'optic_nerve';

export interface EyeModePreset {
  id: EyeViewMode;
  code: string;
  label: string;
  shortLabel: string;
  description: string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  defaultStructure: EyeStructureId;
}

export const EYE_MODE_PRESETS: EyeModePreset[] = [
  {
    id: 'external',
    code: 'MODE A',
    label: 'External View',
    shortLabel: 'External',
    description:
      'Intact ocular globe with realistic corneal refraction, radial iris fibers, and scleral vasculature.',
    cameraPosition: [2.15, 0.55, 2.95],
    cameraTarget: [0, 0, 0.25],
    defaultStructure: 'cornea',
  },
  {
    id: 'cutaway',
    code: 'MODE B',
    label: 'Cross-Section View',
    shortLabel: 'Cross-Section',
    description:
      'Animated sagittal cutaway revealing the crystalline lens, vitreous chamber, retina, macula, and optic nerve head.',
    cameraPosition: [2.65, 0.78, 2.25],
    cameraTarget: [0, 0, -0.1],
    defaultStructure: 'retina',
  },
  {
    id: 'exploded',
    code: 'MODE C',
    label: 'Exploded Anatomy',
    shortLabel: 'Exploded',
    description:
      'Separates the cornea, iris, lens, zonules, vitreous, retina, choroid, sclera, and optic nerve along the optical axis.',
    cameraPosition: [3.75, 1.05, 1.95],
    cameraTarget: [0, 0, -0.05],
    defaultStructure: 'lens',
  },
  {
    id: 'retinal',
    code: 'MODE D',
    label: 'Retinal Exploration',
    shortLabel: 'Retinal',
    description:
      'Posterior pole inspection focused on the macula, high-acuity fovea, optic disc, and branching retinal vasculature.',
    cameraPosition: [1.75, 0.42, 0.85],
    cameraTarget: [0.02, 0, -0.92],
    defaultStructure: 'macula',
  },
  {
    id: 'optic_nerve',
    code: 'MODE E',
    label: 'Optic Nerve Exploration',
    shortLabel: 'Optic Nerve',
    description:
      'Posterior orbital perspective inspecting Cranial Nerve II, dural sheath, and globe junction.',
    cameraPosition: [2.35, 0.82, -2.65],
    cameraTarget: [-0.28, -0.02, -1.42],
    defaultStructure: 'optic_nerve',
  },
];

export interface EyeStructureInfo {
  id: EyeStructureId;
  name: string;
  layer:
    | 'Anterior Segment'
    | 'Vascular Tunic'
    | 'Neurosensory Layer'
    | 'Optical Media'
    | 'Neural Pathway';
  summary: string;
  biologicalFunction: string;
  importanceToVision: string;
  associatedDiseases: string[];
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
  anchorPoint: [number, number, number];
  explodedOffset: [number, number, number];
  requiresCutaway?: boolean;
}

export const EYE_ANATOMY_STRUCTURES: EyeStructureInfo[] = [
  {
    id: 'cornea',
    name: 'Cornea',
    layer: 'Anterior Segment',
    summary: 'Transparent, avascular curved dome forming the anterior optical window of the eye.',
    biologicalFunction:
      'Organized collagen lamellae and an endothelial pump maintain optical clarity while shielding intraocular tissues from pathogens and UV radiation.',
    importanceToVision:
      'Provides roughly two-thirds (~43 diopters) of the eye’s total refractive focusing power, bending incoming light smoothly through the pupil.',
    associatedDiseases: ['Keratoconus', 'Corneal Ectasia', 'Fuchs Endothelial Dystrophy', 'Infectious Keratitis'],
    cameraPosition: [1.85, 0.62, 3.05],
    cameraTarget: [0, 0, 0.95],
    anchorPoint: [0, 0.34, 1.34],
    explodedOffset: [0, 0, 1.25],
  },
  {
    id: 'iris',
    name: 'Iris',
    layer: 'Vascular Tunic',
    summary: 'Pigmented, contractile muscular diaphragm suspended between the cornea and lens.',
    biologicalFunction:
      'Smooth sphincter and dilator pupillae muscles continuously modulate aperture diameter in response to ambient luminance and autonomic tone.',
    importanceToVision:
      'Controls retinal irradiance, improves depth of field during near tasks, and blocks stray peripheral light rays from degrading image contrast.',
    associatedDiseases: ['Primary Angle-Closure Risk', 'Anterior Uveitis', 'Pigment Dispersion Syndrome'],
    cameraPosition: [1.45, 0.45, 2.85],
    cameraTarget: [0, 0, 0.85],
    anchorPoint: [0.32, 0.14, 0.9],
    explodedOffset: [0, 0, 0.82],
  },
  {
    id: 'pupil',
    name: 'Pupil',
    layer: 'Anterior Segment',
    summary: 'Dynamic central circular aperture bounded by the pupillary margin of the iris.',
    biologicalFunction:
      'Constricts (miosis) in bright illumination via parasympathetic signaling and dilates (mydriasis) in dim environments via sympathetic fibers.',
    importanceToVision:
      'Optimizes the trade-off between photon capture in low light and reduction of optical aberrations for sharp photopic acuity.',
    associatedDiseases: ['Afferent Pupillary Defect', 'Horner Syndrome', 'Optic Neuropathy Screening'],
    cameraPosition: [0.85, 0.36, 2.95],
    cameraTarget: [0, 0, 0.86],
    anchorPoint: [0, 0, 0.92],
    explodedOffset: [0, 0, 0.82],
  },
  {
    id: 'lens',
    name: 'Lens',
    layer: 'Optical Media',
    summary: 'Biconvex, transparent crystalline protein structure positioned behind the iris.',
    biologicalFunction:
      'Elastic capsule and concentric crystallin fibers alter anterior-posterior curvature when ciliary muscle tone shifts.',
    importanceToVision:
      'Supplies dynamic fine accommodation (~15–20 diopters adjustable range in youth) to focus both distant horizons and near text precisely on the fovea.',
    associatedDiseases: ['Age-Related Cataracts', 'Presbyopia', 'Ectopia Lentis'],
    cameraPosition: [2.7, 0.85, 1.75],
    cameraTarget: [0, 0, 0.52],
    anchorPoint: [0, 0.25, 0.58],
    explodedOffset: [0, 0, 0.48],
    requiresCutaway: true,
  },
  {
    id: 'sclera',
    name: 'Sclera',
    layer: 'Anterior Segment',
    summary: 'Dense, fibrous collagenous outer coat maintaining the structural geometry of the globe.',
    biologicalFunction:
      'Cross-linked collagen bundles resist intraocular pressure fluctuations and anchor the six extraocular muscles responsible for conjugate gaze.',
    importanceToVision:
      'Preserves fixed optical axial length (~24 mm) so corneal and retinal focal planes remain aligned across eye movements.',
    associatedDiseases: ['Scleritis', 'High Myopia Axial Elongation', 'Episcleritis'],
    cameraPosition: [3.1, 1.05, 1.65],
    cameraTarget: [0, 0, 0],
    anchorPoint: [0.98, 0.48, 0.12],
    explodedOffset: [0.55, 0.2, -0.55],
  },
  {
    id: 'retina',
    name: 'Retina',
    layer: 'Neurosensory Layer',
    summary: 'Stratified light-sensitive neural membrane lining the posterior interior of the eye.',
    biologicalFunction:
      'Rod and cone photoreceptors perform phototransduction, relaying graded electrical potentials through bipolar, horizontal, amacrine, and ganglion neurons.',
    importanceToVision:
      'Converts optical light patterns into structured neural signals encoding luminance, edge contrast, motion, and trichromatic color.',
    associatedDiseases: ['Diabetic Retinopathy', 'Retinal Detachment', 'Retinitis Pigmentosa', 'Retinal Vein Occlusion'],
    cameraPosition: [2.75, 0.92, 0.65],
    cameraTarget: [0, 0, -0.35],
    anchorPoint: [0.55, 0.5, -0.45],
    explodedOffset: [0, 0, -0.22],
    requiresCutaway: true,
  },
  {
    id: 'choroid',
    name: 'Choroid',
    layer: 'Vascular Tunic',
    summary: 'Highly vascularized, melanin-rich tissue layer sandwiched between the sclera and retina.',
    biologicalFunction:
      'Choriocapillaris perfusion delivers oxygen and metabolic substrates to the outer retina while dissipating thermal load from focused light.',
    importanceToVision:
      'Absorbs scattered intraocular photons to prevent internal glare and keeps high-metabolism photoreceptors functioning continuously.',
    associatedDiseases: ['Choroidal Neovascularization (Wet AMD)', 'Central Serous Chorioretinopathy', 'Choroiditis'],
    cameraPosition: [3.05, 0.78, 0.25],
    cameraTarget: [0, 0, -0.2],
    anchorPoint: [0.84, 0.42, -0.32],
    explodedOffset: [-0.35, 0.12, -0.42],
    requiresCutaway: true,
  },
  {
    id: 'vitreous_humor',
    name: 'Vitreous Humor',
    layer: 'Optical Media',
    summary: 'Clear, viscoelastic collagen-hyaluronan gel occupying ~80% of ocular volume.',
    biologicalFunction:
      'Supports internal retinal apposition against the retinal pigment epithelium and buffers mechanical acceleration forces.',
    importanceToVision:
      'Provides an uninterrupted, optically homogeneous transmission medium between the posterior lens capsule and the macula.',
    associatedDiseases: ['Posterior Vitreous Detachment', 'Vitreous Hemorrhage', 'Vitreomacular Traction'],
    cameraPosition: [2.65, 0.72, 1.15],
    cameraTarget: [0, 0, 0],
    anchorPoint: [0.22, -0.18, 0.08],
    explodedOffset: [0, -0.15, 0.15],
    requiresCutaway: true,
  },
  {
    id: 'macula',
    name: 'Macula',
    layer: 'Neurosensory Layer',
    summary: 'Specialized central retinal zone rich in xanthophyll carotenoids temporal to the optic disc.',
    biologicalFunction:
      'Concentrates cone photoreceptors and protective luteal pigments that filter high-energy blue wavelengths.',
    importanceToVision:
      'Powers high-resolution central vision required for reading, recognizing faces, driving, and discriminating fine color differences.',
    associatedDiseases: ['Age-Related Macular Degeneration', 'Diabetic Macular Edema', 'Epiretinal Membrane'],
    cameraPosition: [1.85, 0.48, 0.95],
    cameraTarget: [0.18, 0, -0.92],
    anchorPoint: [0.18, 0.0, -0.94],
    explodedOffset: [0, 0, -0.28],
    requiresCutaway: true,
  },
  {
    id: 'fovea',
    name: 'Fovea',
    layer: 'Neurosensory Layer',
    summary: 'Avascular central pit at the heart of the macula packed exclusively with cone photoreceptors.',
    biologicalFunction:
      'Lateral displacement of inner retinal layers creates a direct optical pit where light strikes photoreceptors with minimal scattering.',
    importanceToVision:
      'Delivers peak 20/20 spatial visual acuity and 1:1 cone-to-ganglion-cell wiring for precision fixation.',
    associatedDiseases: ['Macular Hole', 'Foveal Hypoplasia', 'Subfoveal Choroidal Neovascularization'],
    cameraPosition: [1.55, 0.35, 0.85],
    cameraTarget: [0.18, 0, -0.94],
    anchorPoint: [0.18, 0.04, -0.95],
    explodedOffset: [0, 0, -0.32],
    requiresCutaway: true,
  },
  {
    id: 'optic_disc',
    name: 'Optic Disc',
    layer: 'Neural Pathway',
    summary: 'Intraocular nerve head where over one million retinal ganglion cell axons exit the globe.',
    biologicalFunction:
      'Forms the lamina cribrosa gateway carrying axonal tracts outward and central retinal arteries/veins inward to perfuse the inner retina.',
    importanceToVision:
      'Serves as the indispensable neural bottleneck linking retinal image encoding to downstream visual cortex processing.',
    associatedDiseases: ['Primary Open-Angle Glaucoma', 'Papilledema', 'Anterior Ischemic Optic Neuropathy'],
    cameraPosition: [1.95, 0.45, 0.95],
    cameraTarget: [-0.26, 0, -0.9],
    anchorPoint: [-0.26, 0.0, -0.92],
    explodedOffset: [0, 0, -0.34],
    requiresCutaway: true,
  },
  {
    id: 'optic_nerve',
    name: 'Optic Nerve',
    layer: 'Neural Pathway',
    summary: 'Cranial Nerve II myelinated fiber bundle extending posteriorly toward the optic chiasm.',
    biologicalFunction:
      'Oligodendrocyte myelin and meninges insulate bundled ganglion axons to sustain rapid saltatory action potential propagation.',
    importanceToVision:
      'Transmits parallel visual channels for luminance, color opponency, spatial orientation, and motion directly to the brain.',
    associatedDiseases: ['Glaucomatous Optic Neuropathy', 'Optic Neuritis', 'Leber Hereditary Optic Neuropathy'],
    cameraPosition: [2.35, 0.82, -2.55],
    cameraTarget: [-0.28, -0.02, -1.48],
    anchorPoint: [-0.32, -0.04, -1.62],
    explodedOffset: [0, 0, -0.78],
  },
  {
    id: 'ciliary_body',
    name: 'Ciliary Body',
    layer: 'Vascular Tunic',
    summary: 'Circumferential muscular and secretory ring encircling the posterior iris root.',
    biologicalFunction:
      'Ciliary processes secrete aqueous humor to nourish the avascular cornea and lens while ciliary muscle contraction slackens zonular tension.',
    importanceToVision:
      'Drives near focusing (accommodation) and sustains the physiological intraocular pressure essential for optical globe stability.',
    associatedDiseases: ['Ocular Hypertension', 'Glaucoma', 'Cyclitis'],
    cameraPosition: [2.5, 1.0, 1.55],
    cameraTarget: [0, 0.28, 0.58],
    anchorPoint: [0.54, 0.42, 0.58],
    explodedOffset: [0, 0, 0.54],
    requiresCutaway: true,
  },
  {
    id: 'suspensory_ligaments',
    name: 'Suspensory Ligaments',
    layer: 'Optical Media',
    summary: 'Radial network of elastic fibrillin zonules bridging the ciliary body to the lens equator.',
    biologicalFunction:
      'Maintains concentric lens centration and transmits circumferential biomechanical tension from the ciliary ring.',
    importanceToVision:
      'Keeps the crystalline lens optically aligned along the visual axis during accommodation and rapid saccadic eye movements.',
    associatedDiseases: ['Pseudoexfoliation Syndrome', 'Marfan Syndrome Zonulopathy', 'Traumatic Subluxation'],
    cameraPosition: [2.4, 0.95, 1.65],
    cameraTarget: [0, 0.24, 0.58],
    anchorPoint: [0.38, 0.36, 0.58],
    explodedOffset: [0, 0, 0.51],
    requiresCutaway: true,
  },
];
