import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  analysisJobs,
  auditLogs,
  clinicalNotes,
  clinicalReports,
  examinations,
  followups,
  medicalImages,
  patients,
  reachReferrals,
  researchPapers,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export const DEMO_ACCOUNTS = [
  {
    uid: 'demo-ophthalmologist',
    email: 'dr.chen@oculytics-demo.org',
    displayName: 'Dr. Elena Chen, MD',
    role: 'ophthalmologist',
    specialty: 'Vitreoretinal & Glaucoma',
    institution: 'OCULYTICS Teaching Eye Institute',
    isDemo: true,
  },
  {
    uid: 'demo-researcher',
    email: 'dr.okafor@oculytics-demo.org',
    displayName: 'Dr. Samuel Okafor, PhD',
    role: 'researcher',
    specialty: 'Retinal Neuroprotection & Gene Therapy',
    institution: 'Vision Restoration Discovery Lab',
    isDemo: true,
  },
  {
    uid: 'demo-administrator',
    email: 'admin.ops@oculytics-demo.org',
    displayName: 'Maya Lin, MHA',
    role: 'administrator',
    specialty: 'Clinical Informatics & Governance',
    institution: 'OCULYTICS Platform Operations',
    isDemo: true,
  },
];

export async function ensureSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;
  seedPromise = runSeed().catch((err) => {
    seedPromise = null;
    console.error('Seed check error:', err);
  });
  return seedPromise;
}

async function runSeed(): Promise<void> {
  const [{ value: userCount }] = await db.select({ value: count() }).from(users);
  if (Number(userCount) > 0) {
    return;
  }

  const insertedUsers = await db
    .insert(users)
    .values(DEMO_ACCOUNTS)
    .onConflictDoNothing()
    .returning();

  const clinician =
    insertedUsers.find((u) => u.role === 'ophthalmologist') ?? insertedUsers[0];
  const researcher =
    insertedUsers.find((u) => u.role === 'researcher') ?? insertedUsers[0];
  if (!clinician) return;

  const [{ value: patientCount }] = await db
    .select({ value: count() })
    .from(patients);
  if (Number(patientCount) > 0) return;

  const syntheticPatients = await db
    .insert(patients)
    .values([
      {
        mrn: 'SYN-2026-0101',
        ownerUserId: clinician.id,
        fullName: 'Amina Al-Mansoor (Synthetic)',
        dateOfBirth: '1962-04-18',
        sex: 'Female',
        primaryEye: 'OU',
        riskTier: 'high',
        primaryConditionFocus: 'Non-Proliferative Diabetic Retinopathy',
        contactRegion: 'Metro Eye Clinic A',
        isSynthetic: true,
      },
      {
        mrn: 'SYN-2026-0102',
        ownerUserId: clinician.id,
        fullName: 'Arthur Pendelton (Synthetic)',
        dateOfBirth: '1954-11-02',
        sex: 'Male',
        primaryEye: 'OS',
        riskTier: 'high',
        primaryConditionFocus: 'Primary Open-Angle Glaucoma',
        contactRegion: 'Northern Outreach Hub',
        isSynthetic: true,
      },
      {
        mrn: 'SYN-2026-0103',
        ownerUserId: clinician.id,
        fullName: 'Mei-Ling Zhou (Synthetic)',
        dateOfBirth: '1950-08-29',
        sex: 'Female',
        primaryEye: 'OD',
        riskTier: 'moderate',
        primaryConditionFocus: 'Intermediate Age-Related Macular Degeneration',
        contactRegion: 'Metro Eye Clinic A',
        isSynthetic: true,
      },
      {
        mrn: 'SYN-2026-0104',
        ownerUserId: clinician.id,
        fullName: 'Mateo Morales (Synthetic)',
        dateOfBirth: '1997-02-14',
        sex: 'Male',
        primaryEye: 'OU',
        riskTier: 'moderate',
        primaryConditionFocus: 'Progressive Keratoconus Surveillance',
        contactRegion: 'Coastal Teleophthalmology Unit',
        isSynthetic: true,
      },
      {
        mrn: 'SYN-2026-0105',
        ownerUserId: clinician.id,
        fullName: 'Harpreet Kaur (Synthetic)',
        dateOfBirth: '1958-06-09',
        sex: 'Female',
        primaryEye: 'OD',
        riskTier: 'low',
        primaryConditionFocus: 'Age-Related Nuclear Cataract',
        contactRegion: 'Rural Screening Van 03',
        isSynthetic: true,
      },
      {
        mrn: 'SYN-2026-0106',
        ownerUserId: clinician.id,
        fullName: 'Lucas Lindqvist (Synthetic)',
        dateOfBirth: '1979-09-23',
        sex: 'Male',
        primaryEye: 'OU',
        riskTier: 'low',
        primaryConditionFocus: 'Routine Baseline Retinal Screening',
        contactRegion: 'Main Clinic',
        isSynthetic: true,
      },
    ])
    .returning();

  const [p1, p2, p3, p4, p5, p6] = syntheticPatients;

  const insertedExams = await db
    .insert(examinations)
    .values([
      {
        patientId: p1.id,
        clinicianUserId: clinician.id,
        examDate: '2026-03-14',
        examType: 'Baseline Fundus + SD-OCT',
        iopOd: 15.5,
        iopOs: 16.0,
        vaOd: '20/30',
        vaOs: '20/25',
        rnflThicknessUm: 94,
        centralMacularThicknessUm: 288,
        cupDiscRatio: 0.35,
        summary:
          'Mild macular thickening OD; scattered dot-blot hemorrhages noted in temporal arcade (synthetic baseline).',
        isSynthetic: true,
      },
      {
        patientId: p1.id,
        clinicianUserId: clinician.id,
        examDate: '2026-07-22',
        examType: 'Follow-up Macular OCT',
        iopOd: 16.0,
        iopOs: 15.5,
        vaOd: '20/32',
        vaOs: '20/25',
        rnflThicknessUm: 93,
        centralMacularThicknessUm: 304,
        cupDiscRatio: 0.36,
        summary:
          'Modest central macular thickness increase OD; glycemic counseling reinforced and close interval imaging scheduled.',
        isSynthetic: true,
      },
      {
        patientId: p1.id,
        clinicianUserId: clinician.id,
        examDate: '2026-11-18',
        examType: 'Comprehensive Retinal Review',
        iopOd: 15.0,
        iopOs: 15.5,
        vaOd: '20/25',
        vaOs: '20/25',
        rnflThicknessUm: 93,
        centralMacularThicknessUm: 279,
        cupDiscRatio: 0.36,
        summary:
          'Macular contour improved toward baseline foveal pit depth; continue 12-week imaging surveillance.',
        isSynthetic: true,
      },
      {
        patientId: p2.id,
        clinicianUserId: clinician.id,
        examDate: '2026-04-05',
        examType: 'Glaucoma RNFL & Tonometry',
        iopOd: 19.0,
        iopOs: 23.5,
        vaOd: '20/25',
        vaOs: '20/30',
        rnflThicknessUm: 78,
        centralMacularThicknessUm: 266,
        cupDiscRatio: 0.68,
        summary:
          'Asymmetric elevated IOP OS with inferior RNFL thinning; prostaglandin analog therapy initiated.',
        isSynthetic: true,
      },
      {
        patientId: p2.id,
        clinicianUserId: clinician.id,
        examDate: '2026-09-10',
        examType: 'IOP Response & OCT RNFL',
        iopOd: 17.5,
        iopOs: 18.5,
        vaOd: '20/25',
        vaOs: '20/30',
        rnflThicknessUm: 77,
        centralMacularThicknessUm: 264,
        cupDiscRatio: 0.68,
        summary:
          'IOP reduced by ~21% OS on topical therapy; RNFL stable without acute peripapillary progression.',
        isSynthetic: true,
      },
      {
        patientId: p3.id,
        clinicianUserId: clinician.id,
        examDate: '2026-08-19',
        examType: 'Macular OCT & Drusen Mapping',
        iopOd: 14.5,
        iopOs: 15.0,
        vaOd: '20/30',
        vaOs: '20/25',
        rnflThicknessUm: 90,
        centralMacularThicknessUm: 268,
        cupDiscRatio: 0.4,
        summary:
          'Intermediate macular drusen without subretinal fluid or choroidal neovascularization.',
        isSynthetic: true,
      },
      {
        patientId: p4.id,
        clinicianUserId: clinician.id,
        examDate: '2026-10-03',
        examType: 'Anterior Segment & Corneal Screening',
        iopOd: 13.0,
        iopOs: 13.5,
        vaOd: '20/40',
        vaOs: '20/25',
        rnflThicknessUm: 98,
        centralMacularThicknessUm: 272,
        cupDiscRatio: 0.3,
        summary:
          'Inferior corneal steepening pattern monitored for cross-linking candidacy.',
        isSynthetic: true,
      },
      {
        patientId: p5.id,
        clinicianUserId: clinician.id,
        examDate: '2026-11-04',
        examType: 'Slit-Lamp Lens & Baseline Fundus',
        iopOd: 15.0,
        iopOs: 15.5,
        vaOd: '20/40',
        vaOs: '20/25',
        rnflThicknessUm: 95,
        centralMacularThicknessUm: 271,
        cupDiscRatio: 0.32,
        summary:
          'Grade 2 nuclear sclerosis OD; posterior pole clear and macula intact.',
        isSynthetic: true,
      },
      {
        patientId: p6.id,
        clinicianUserId: clinician.id,
        examDate: '2026-11-28',
        examType: 'Preventive Baseline Screening',
        iopOd: 14.0,
        iopOs: 14.0,
        vaOd: '20/20',
        vaOs: '20/20',
        rnflThicknessUm: 101,
        centralMacularThicknessUm: 274,
        cupDiscRatio: 0.28,
        summary:
          'Normal optic nerve head, intact foveal depression, and clear ocular media OU.',
        isSynthetic: true,
      },
    ])
    .returning();

  const insertedImages = await db
    .insert(medicalImages)
    .values([
      {
        patientId: p1.id,
        examinationId: insertedExams[2]?.id ?? null,
        uploadedByUserId: clinician.id,
        modality: 'Color Fundus',
        eyeLaterality: 'OD',
        fileName: 'fundus_posterior_pole_od_demo.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 248320,
        qualityScore: 92,
        qualityStatus: 'acceptable',
        imageUrl: '/src/assets/images/fundus_healthy_sample_1797099428508.jpg',
        isSynthetic: true,
      },
      {
        patientId: p1.id,
        examinationId: insertedExams[2]?.id ?? null,
        uploadedByUserId: clinician.id,
        modality: 'SD-OCT Macula',
        eyeLaterality: 'OD',
        fileName: 'oct_macular_fovea_od_demo.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 214900,
        qualityScore: 95,
        qualityStatus: 'acceptable',
        imageUrl: '/src/assets/images/oct_macula_crosssection_1797099429764.jpg',
        isSynthetic: true,
      },
      {
        patientId: p2.id,
        examinationId: insertedExams[4]?.id ?? null,
        uploadedByUserId: clinician.id,
        modality: 'Color Fundus',
        eyeLaterality: 'OS',
        fileName: 'fundus_optic_disc_os_demo.jpg',
        mimeType: 'image/jpeg',
        fileSizeBytes: 261440,
        qualityScore: 89,
        qualityStatus: 'acceptable',
        imageUrl: '/src/assets/images/fundus_vascular_sample_1797099430131.jpg',
        isSynthetic: true,
      },
    ])
    .returning();

  const insertedJobs = await db
    .insert(analysisJobs)
    .values([
      {
        imageId: insertedImages[0].id,
        patientId: p1.id,
        requestedByUserId: clinician.id,
        status: 'model_unconfigured',
        modelIdentifier: 'unconfigured-demonstration-boundary',
        modelConfigured: false,
        inferenceNote:
          'AI inference unavailable — demonstration mode. Set RETINAL_INFERENCE_ENDPOINT on the server to connect a validated computer-vision model.',
        findingsJson: JSON.stringify({
          mode: 'demonstration',
          qualityCheck: 'Passed deterministic intake verification (92/100)',
          diagnosticPredictions: null,
        }),
        explainabilityNote:
          'No automated pathology score generated because no validated retinal inference endpoint is configured.',
        confidenceScore: null,
        reviewStatus: 'pending_review',
        isSynthetic: true,
      },
      {
        imageId: insertedImages[1].id,
        patientId: p1.id,
        requestedByUserId: clinician.id,
        status: 'model_unconfigured',
        modelIdentifier: 'unconfigured-demonstration-boundary',
        modelConfigured: false,
        inferenceNote:
          'AI inference unavailable — demonstration mode. Set OCT_INFERENCE_ENDPOINT on the server to connect a validated macular OCT model.',
        findingsJson: JSON.stringify({
          mode: 'demonstration',
          qualityCheck: 'Passed deterministic intake verification (95/100)',
          diagnosticPredictions: null,
        }),
        explainabilityNote:
          'Clinician review completed using structural B-scan inspection.',
        confidenceScore: null,
        reviewStatus: 'clinician_approved',
        reviewedByUserId: clinician.id,
        isSynthetic: true,
      },
      {
        imageId: insertedImages[2].id,
        patientId: p2.id,
        requestedByUserId: clinician.id,
        status: 'model_unconfigured',
        modelIdentifier: 'unconfigured-demonstration-boundary',
        modelConfigured: false,
        inferenceNote:
          'AI inference unavailable — demonstration mode. Set RETINAL_INFERENCE_ENDPOINT on the server to connect a validated optic nerve model.',
        findingsJson: JSON.stringify({
          mode: 'demonstration',
          qualityCheck: 'Passed deterministic intake verification (89/100)',
          diagnosticPredictions: null,
        }),
        explainabilityNote:
          'Optic nerve head vascularity & RNFL baseline queued for ophthalmologist verification.',
        confidenceScore: null,
        reviewStatus: 'pending_review',
        isSynthetic: true,
      },
    ])
    .returning();

  await db.insert(clinicalReports).values({
    patientId: p1.id,
    analysisJobId: insertedJobs[1].id,
    authorUserId: clinician.id,
    title: 'SD-OCT Macular Baseline Review (OD)',
    structuredFindings:
      'Foveal contour preserved on synthetic demonstration B-scan; central macular thickness trending down from 304 µm to 279 µm.',
    clinicianNotes:
      'Reviewed directly by ophthalmologist. Continue routine 12-week macular OCT follow-up.',
    status: 'signed',
    isSynthetic: true,
  });

  await db.insert(clinicalNotes).values([
    {
      patientId: p1.id,
      authorUserId: clinician.id,
      category: 'Retinal Surveillance',
      noteText:
        'Synthetic baseline record: patient educated on Amsler grid self-monitoring and glycemic control targets.',
      isSynthetic: true,
    },
    {
      patientId: p2.id,
      authorUserId: clinician.id,
      category: 'Glaucoma Therapy',
      noteText:
        'Topical prostaglandin drop adherence confirmed; repeat visual field testing scheduled next visit.',
      isSynthetic: true,
    },
  ]);

  await db.insert(followups).values([
    {
      patientId: p1.id,
      assignedUserId: clinician.id,
      dueDate: '2026-12-28',
      priority: 'priority',
      reason: 'Repeat Macular SD-OCT & Visual Acuity Check',
      status: 'scheduled',
      isSynthetic: true,
    },
    {
      patientId: p2.id,
      assignedUserId: clinician.id,
      dueDate: '2026-12-20',
      priority: 'urgent',
      reason: 'Goldmann Tonometry IOP Re-check & RNFL Comparison',
      status: 'scheduled',
      isSynthetic: true,
    },
    {
      patientId: p3.id,
      assignedUserId: clinician.id,
      dueDate: '2027-01-15',
      priority: 'routine',
      reason: '6-month Intermediate AMD Surveillance',
      status: 'scheduled',
      isSynthetic: true,
    },
  ]);

  await db.insert(researchPapers).values([
    {
      addedByUserId: researcher.id,
      title:
        'Subretinal AAV2 Gene Augmentation Outcomes in Inherited RPE65 Retinal Dystrophy: Multi-Year Visual Field Durability',
      authors: 'V. Patel, S. Lindholm, R. Takahashi',
      journal: 'Translational Vision Science & Medicine',
      publicationYear: 2025,
      category: 'Gene Therapy',
      evidenceStage: 'Clinical Trial (Phase III / Approved Indication Context)',
      abstractText:
        'Longitudinal evaluation of RPE65 gene augmentation demonstrates sustained full-field stimulus threshold improvements across 5 years in carefully genotyped cohorts, while highlighting outer nuclear layer preservation prerequisites.',
      keyFindings:
        'Durable mobility performance gains depend on viable baseline photoreceptor architecture.',
      citation: 'TVSM 2025; 14(3): 112-128 (Demonstration Corpus)',
      isSynthetic: true,
    },
    {
      addedByUserId: researcher.id,
      title:
        'Induced Pluripotent Stem-Cell Derived RPE Monolayer Scaffolds in Geographic Atrophy Safety Cohorts',
      authors: 'K. Watanabe, M. Alvarez, E. Rossi',
      journal: 'Ophthalmic Regenerative Letters',
      publicationYear: 2025,
      category: 'Stem-Cell Research',
      evidenceStage: 'Early Clinical Trial (Phase I/IIa)',
      abstractText:
        'Biodegradable polymeric scaffolds seeded with polarized iPSC-RPE cells showed surgical feasibility and absence of teratoma formation over 18 months in small safety cohorts.',
      keyFindings:
        'Safety and integration imaging endpoints met in early-stage trials; efficacy remains investigational.',
      citation: 'ORL 2025; 9(2): 44-59 (Demonstration Corpus)',
      isSynthetic: true,
    },
    {
      addedByUserId: researcher.id,
      title:
        'Muller Glia Reprogramming Factors and Chromatin Accessibility in Mammalian Retinal Regeneration Models',
      authors: 'H. Zhang, L. Moreau',
      journal: 'Experimental Retinal Neurobiology',
      publicationYear: 2026,
      category: 'Retinal Regeneration',
      evidenceStage: 'Preclinical / Experimental Hypothesis',
      abstractText:
        'Combinatorial transcription factor delivery in murine models induced limited bipolar-like and photoreceptor-precursor marker expression following excitotoxic injury.',
      keyFindings:
        'Strict preclinical hypothesis only; human clinical translation requires safety and functional synaptic validation.',
      citation: 'ERN 2026; 22(1): 19-33 (Demonstration Corpus)',
      isSynthetic: true,
    },
    {
      addedByUserId: researcher.id,
      title:
        'Mitochondrial Nicotinamide Riboside Neuroprotection in Retinal Ganglion Cell Axonal Stress',
      authors: 'D. Mensah, C. Kowalski',
      journal: 'Glaucoma & Optic Nerve Investigation',
      publicationYear: 2025,
      category: 'Optic Nerve Neuroprotection',
      evidenceStage: 'Ongoing Clinical Trial (Phase II)',
      abstractText:
        'Randomized placebo-controlled trial testing NAD+ precursor supplementation alongside standard IOP-lowering therapy in open-angle glaucoma cohorts.',
      keyFindings:
        'Short-term electroretinography metrics suggest potential metabolic buffering of inner retinal neurons.',
      citation: 'GONI 2025; 11(4): 201-214 (Demonstration Corpus)',
      isSynthetic: true,
    },
    {
      addedByUserId: researcher.id,
      title:
        'Optogenetic Channelrhodopsin Expression for Inner Retinal Photosensitization in Advanced Outer Retinal Degeneration',
      authors: 'J. Benitez, A. Sorensen',
      journal: 'Neuro-Ophthalmic Engineering',
      publicationYear: 2025,
      category: 'Optogenetic Restoration',
      evidenceStage: 'Early Clinical Trial (Phase I/II)',
      abstractText:
        'Intravitreal delivery of red-shifted microbial opsin paired with light-amplifying goggles enabled coarse object localization in individuals with bare light perception.',
      keyFindings:
        'Proof-of-concept visual perception achieved with external optical stimulator glasses.',
      citation: 'NOE 2025; 7(1): 88-102 (Demonstration Corpus)',
      isSynthetic: true,
    },
    {
      addedByUserId: researcher.id,
      title:
        'Complement Factor Inhibition in Geographic Atrophy Secondary to Age-Related Macular Degeneration',
      authors: 'R. Goldstein, F. Nguyen',
      journal: 'Retinal Therapeutics Review',
      publicationYear: 2024,
      category: 'Age-Related Macular Degeneration',
      evidenceStage: 'Established / Approved Clinical Intervention',
      abstractText:
        'Periodic intravitreal complement inhibition modestly slows geographic atrophy lesion growth rates on fundus autofluorescence, though visual acuity rescue remains limited.',
      keyFindings:
        'Slows anatomical lesion expansion without reversing existing photoreceptor loss.',
      citation: 'RTR 2024; 18(6): 305-319 (Demonstration Corpus)',
      isSynthetic: true,
    },
    {
      addedByUserId: researcher.id,
      title:
        'Federated Non-Mydriatic Fundus Screening Pipelines in Rural Primary Care Teleophthalmology',
      authors: 'S. Nair, P. Boateng, Y. Cho',
      journal: 'Global Teleophthalmology Informatics',
      publicationYear: 2026,
      category: 'Diabetic Retinopathy & Reach',
      evidenceStage: 'Clinical Implementation Study',
      abstractText:
        'Offline-capable store-and-forward retinal capture workflows reduced specialist referral lag by 48% across multi-lingual rural outreach clinics.',
      keyFindings:
        'Store-and-forward triage improves referral completeness when paired with image-quality gating.',
      citation: 'GTI 2026; 5(2): 71-85 (Demonstration Corpus)',
      isSynthetic: true,
    },
  ]);

  await db.insert(reachReferrals).values([
    {
      screeningCentre: 'Highland Mobile Eye Van 02',
      regionCode: 'SEA-NORTH',
      languageCode: 'id',
      patientAlias: 'Outreach Case #408 (Synthetic)',
      urgency: 'urgent',
      remoteReviewerStatus: 'awaiting_review',
      offlineQueued: true,
      notes:
        'Reduced visual acuity 20/80 OD with suspected optic disc pallor on handheld fundus capture; queued offline at rural clinic.',
      isSynthetic: true,
    },
    {
      screeningCentre: 'Delta Primary Health Post',
      regionCode: 'SA-WEST',
      languageCode: 'hi',
      patientAlias: 'Outreach Case #412 (Synthetic)',
      urgency: 'priority',
      remoteReviewerStatus: 'in_review',
      offlineQueued: false,
      notes:
        '12-year history of type 2 diabetes; non-mydriatic posterior pole capture submitted for grading.',
      isSynthetic: true,
    },
    {
      screeningCentre: 'Andean Community Clinic',
      regionCode: 'LATAM-04',
      languageCode: 'es',
      patientAlias: 'Outreach Case #419 (Synthetic)',
      urgency: 'routine',
      remoteReviewerStatus: 'triaged',
      offlineQueued: false,
      notes:
        'Baseline cataract & IOP screening completed; cleared for routine 6-month follow-up.',
      isSynthetic: true,
    },
  ]);

  await db.insert(auditLogs).values({
    actorUid: clinician.uid,
    actorEmail: clinician.email,
    actorRole: clinician.role,
    action: 'SEED_WORKSPACE',
    entityType: 'system',
    entityId: 'synthetic-demo-v2',
    detail: 'Initialized OCULYTICS synthetic clinical & research demonstration dataset.',
  });
}
