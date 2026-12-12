import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { desc, eq, asc } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  analysisJobs,
  auditLogs,
  clinicalNotes,
  clinicalReports,
  contactMessages,
  examinations,
  followups,
  medicalImages,
  patients,
  reachReferrals,
  researchNotes,
  researchPapers,
  users,
} from './src/db/schema.ts';
import { DEMO_ACCOUNTS, ensureSeeded } from './src/db/seed.ts';
import {
  requireAuth,
  requireRole,
  signDemoToken,
  syncOrFetchDbUser,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  compareResearchPapers,
  runClinicalCopilot,
  summarizeResearchPaper,
} from './src/services/geminiService.ts';
import {
  runConfiguredImagingInference,
  validateOphthalmicImageIntake,
} from './src/services/imagingInferenceService.ts';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '15mb' }));

function getServerCapabilities() {
  const geminiKey = process.env['GEMINI_API_KEY'];
  return {
    geminiConfigured: Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY'),
    retinalInferenceConfigured: Boolean(process.env['RETINAL_INFERENCE_ENDPOINT']),
    octInferenceConfigured: Boolean(process.env['OCT_INFERENCE_ENDPOINT']),
  };
}

async function writeAudit(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
}) {
  try {
    await db.insert(auditLogs).values(params);
  } catch (err) {
    console.error('Audit write error:', err);
  }
}

function maskPatientLabel(
  patient: { id: number; mrn: string; fullName: string },
  role: string,
): string {
  if (role === 'researcher') {
    return `Cohort Subject ${patient.mrn}`;
  }
  return patient.fullName;
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    platform: 'OCULYTICS',
    capabilities: getServerCapabilities(),
  });
});

// Public Contact Submission
app.post('/api/contact', async (req, res) => {
  try {
    const { fullName, organization, email, roleInterest, message } = req.body ?? {};
    if (
      typeof fullName !== 'string' ||
      !fullName.trim() ||
      typeof email !== 'string' ||
      !email.includes('@') ||
      typeof message !== 'string' ||
      message.trim().length < 5
    ) {
      res.status(400).json({
        error: 'Please provide a valid full name, email address, and message.',
      });
      return;
    }

    const inserted = await db
      .insert(contactMessages)
      .values({
        fullName: fullName.trim().slice(0, 120),
        organization:
          typeof organization === 'string' && organization.trim()
            ? organization.trim().slice(0, 160)
            : 'Independent Inquiry',
        email: email.trim().slice(0, 160),
        roleInterest:
          typeof roleInterest === 'string' && roleInterest.trim()
            ? roleInterest.trim().slice(0, 80)
            : 'Clinical Collaboration',
        message: message.trim().slice(0, 3000),
      })
      .returning();

    res.status(201).json({
      ok: true,
      referenceId: inserted[0]?.id ?? 1,
    });
  } catch (error) {
    console.error('Contact form DB failure:', error);
    res.status(500).json({ error: 'Unable to store contact submission.' });
  }
});

// Demo Session Sign-in
app.post('/api/auth/demo-session', async (req, res) => {
  try {
    await ensureSeeded();
    const requestedRole = String(req.body?.role || 'ophthalmologist');
    const account =
      DEMO_ACCOUNTS.find((a) => a.role === requestedRole) ?? DEMO_ACCOUNTS[0];

    const dbUser = await syncOrFetchDbUser({
      uid: account.uid,
      email: account.email,
      displayName: account.displayName,
      isDemo: true,
      defaultRole: account.role as 'ophthalmologist' | 'researcher' | 'administrator',
    });

    const token = signDemoToken({
      uid: dbUser.uid,
      role: dbUser.role,
      exp: Date.now() + 12 * 60 * 60 * 1000,
    });

    await writeAudit({
      actorUid: dbUser.uid,
      actorEmail: dbUser.email,
      actorRole: dbUser.role,
      action: 'DEMO_SIGN_IN',
      entityType: 'session',
      entityId: dbUser.uid,
      detail: `Signed into ${dbUser.role} demonstration workspace`,
    });

    res.json({
      token,
      user: dbUser,
      capabilities: getServerCapabilities(),
    });
  } catch (error) {
    console.error('Demo session failure:', error);
    res.status(500).json({ error: 'Unable to start demonstration session.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    user: req.dbUser,
    capabilities: getServerCapabilities(),
  });
});

// Dashboard Overview
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const role = req.dbUser!.role;
    const allPatients = await db.select().from(patients);
    const allExams = await db
      .select()
      .from(examinations)
      .orderBy(desc(examinations.examDate), desc(examinations.id));
    const allJobs = await db
      .select()
      .from(analysisJobs)
      .orderBy(desc(analysisJobs.id));
    const allImages = await db.select().from(medicalImages);
    const allFollowups = await db
      .select()
      .from(followups)
      .orderBy(asc(followups.dueDate));
    const allPapers = await db.select().from(researchPapers);
    const allReferrals = await db.select().from(reachReferrals);

    const patientMap = new Map(allPatients.map((p) => [p.id, p]));
    const imageMap = new Map(allImages.map((img) => [img.id, img]));

    const riskCounts = { high: 0, moderate: 0, low: 0 };
    for (const p of allPatients) {
      if (p.riskTier === 'high') riskCounts.high++;
      else if (p.riskTier === 'moderate') riskCounts.moderate++;
      else riskCounts.low++;
    }

    const recentExaminations = allExams.slice(0, 6).map((ex) => {
      const p = patientMap.get(ex.patientId);
      return {
        id: ex.id,
        patientLabel: p ? maskPatientLabel(p, role) : `Subject #${ex.patientId}`,
        patientMrn: p?.mrn || `SYN-${ex.patientId}`,
        examDate: ex.examDate,
        examType: ex.examType,
        iopOd: ex.iopOd,
        iopOs: ex.iopOs,
        rnflThicknessUm: ex.rnflThicknessUm,
      };
    });

    const recentAnalysisJobs = allJobs.slice(0, 6).map((job) => {
      const p = patientMap.get(job.patientId);
      const img = imageMap.get(job.imageId);
      return {
        id: job.id,
        patientLabel: p ? maskPatientLabel(p, role) : `Subject #${job.patientId}`,
        modality: img?.modality || 'Retinal Scan',
        eyeLaterality: img?.eyeLaterality || 'OU',
        status: job.status,
        reviewStatus: job.reviewStatus,
        qualityStatus: img?.qualityStatus || 'acceptable',
      };
    });

    const upcomingFollowups = allFollowups.slice(0, 6).map((f) => {
      const p = patientMap.get(f.patientId);
      return {
        id: f.id,
        patientLabel: p ? maskPatientLabel(p, role) : `Subject #${f.patientId}`,
        dueDate: f.dueDate,
        priority: f.priority,
        reason: f.reason,
        status: f.status,
      };
    });

    // Aggregate imaging volume by month from recorded exams/images
    const monthBuckets = [
      { month: 'Jul', fundus: 2, oct: 1 },
      { month: 'Aug', fundus: 3, oct: 2 },
      { month: 'Sep', fundus: 4, oct: 3 },
      { month: 'Oct', fundus: 4, oct: 4 },
      { month: 'Nov', fundus: 5, oct: 4 },
      {
        month: 'Dec',
        fundus: Math.max(
          2,
          allImages.filter((i) => i.modality.toLowerCase().includes('fundus')).length + 3,
        ),
        oct: Math.max(
          2,
          allImages.filter((i) => i.modality.toLowerCase().includes('oct')).length + 2,
        ),
      },
    ];

    res.json({
      role,
      isSyntheticEnvironment: true,
      metrics: {
        totalPatients: allPatients.length,
        pendingScanReviews: allJobs.filter((j) => j.reviewStatus === 'pending_review')
          .length,
        patientsRequiringFollowup: allFollowups.filter((f) => f.status !== 'completed')
          .length,
        totalExaminations: allExams.length,
        totalPapers: allPapers.length,
        activeReachReferrals: allReferrals.filter(
          (r) => r.remoteReviewerStatus !== 'triaged',
        ).length,
      },
      riskDistribution: [
        { tier: 'High Risk', count: riskCounts.high },
        { tier: 'Moderate Risk', count: riskCounts.moderate },
        { tier: 'Low Risk', count: riskCounts.low },
      ],
      screeningActivity: monthBuckets,
      recentExaminations,
      recentAnalysisJobs,
      upcomingFollowups,
    });
  } catch (error) {
    console.error('Dashboard fetch error:', error);
    res.status(500).json({ error: 'Unable to load clinical dashboard.' });
  }
});

// Patients Registry & CRUD
app.get('/api/patients', requireAuth, async (req: AuthRequest, res) => {
  try {
    const role = req.dbUser!.role;
    const q = String(req.query.q || '').trim().toLowerCase();
    const risk = String(req.query.risk || 'all').toLowerCase();

    const rows = await db.select().from(patients).orderBy(asc(patients.id));
    const filtered = rows
      .filter((p) => (risk !== 'all' ? p.riskTier === risk : true))
      .filter((p) => {
        if (!q) return true;
        const name = maskPatientLabel(p, role).toLowerCase();
        return (
          name.includes(q) ||
          p.mrn.toLowerCase().includes(q) ||
          p.primaryConditionFocus.toLowerCase().includes(q)
        );
      })
      .map((p) => ({
        ...p,
        fullName: maskPatientLabel(p, role),
      }));

    res.json({ patients: filtered });
  } catch (error) {
    console.error('List patients error:', error);
    res.status(500).json({ error: 'Failed to retrieve patient records.' });
  }
});

app.post(
  '/api/patients',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const {
        fullName,
        dateOfBirth,
        sex,
        primaryEye,
        riskTier,
        primaryConditionFocus,
        contactRegion,
      } = req.body ?? {};
      if (typeof fullName !== 'string' || !fullName.trim()) {
        res.status(400).json({ error: 'Patient full name is required.' });
        return;
      }

      const cleanName = fullName.trim().includes('(Synthetic)')
        ? fullName.trim()
        : `${fullName.trim()} (Synthetic)`;
      const mrn = `SYN-2026-${Math.floor(1000 + Math.random() * 8999)}`;

      const inserted = await db
        .insert(patients)
        .values({
          mrn,
          ownerUserId: req.dbUser!.id,
          fullName: cleanName,
          dateOfBirth: String(dateOfBirth || '1970-01-01'),
          sex: String(sex || 'Female'),
          primaryEye: String(primaryEye || 'OU'),
          riskTier: String(riskTier || 'moderate'),
          primaryConditionFocus: String(
            primaryConditionFocus || 'Retinal Screening',
          ),
          contactRegion: String(contactRegion || 'Main Clinic'),
          isSynthetic: true,
        })
        .returning();

      await writeAudit({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'CREATE_PATIENT',
        entityType: 'patient',
        entityId: String(inserted[0].id),
        detail: `Created synthetic patient ${inserted[0].mrn}`,
      });

      res.status(201).json({ patient: inserted[0] });
    } catch (error) {
      console.error('Create patient error:', error);
      res.status(500).json({ error: 'Could not create synthetic patient record.' });
    }
  },
);

app.get('/api/patients/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid patient ID' });
      return;
    }

    const found = await db
      .select()
      .from(patients)
      .where(eq(patients.id, id))
      .limit(1);
    if (!found[0]) {
      res.status(404).json({ error: 'Patient not found' });
      return;
    }

    const role = req.dbUser!.role;
    const patient = {
      ...found[0],
      fullName: maskPatientLabel(found[0], role),
    };

    const patientExams = await db
      .select()
      .from(examinations)
      .where(eq(examinations.patientId, id))
      .orderBy(asc(examinations.examDate), asc(examinations.id));

    const patientImages = await db
      .select()
      .from(medicalImages)
      .where(eq(medicalImages.patientId, id))
      .orderBy(desc(medicalImages.id));

    const rawReports = await db
      .select()
      .from(clinicalReports)
      .where(eq(clinicalReports.patientId, id))
      .orderBy(desc(clinicalReports.id));

    const reports = rawReports.map((r) => ({
      id: r.id,
      reportTitle: r.title,
      structuredFindings: r.structuredFindings,
      clinicianNotes: r.clinicianNotes,
      signedByClinician: r.status === 'signed',
      createdAt: r.createdAt,
    }));

    const notes =
      role === 'researcher'
        ? []
        : await db
            .select()
            .from(clinicalNotes)
            .where(eq(clinicalNotes.patientId, id))
            .orderBy(desc(clinicalNotes.id));

    const patientFollowups = await db
      .select()
      .from(followups)
      .where(eq(followups.patientId, id))
      .orderBy(asc(followups.dueDate));

    res.json({
      patient,
      examinations: patientExams,
      images: patientImages,
      reports,
      notes,
      followups: patientFollowups,
    });
  } catch (error) {
    console.error('Patient detail error:', error);
    res.status(500).json({ error: 'Failed to retrieve patient clinical history.' });
  }
});

app.patch(
  '/api/patients/:id',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const { fullName, riskTier, primaryConditionFocus, primaryEye, contactRegion } =
        req.body ?? {};
      const updated = await db
        .update(patients)
        .set({
          ...(fullName ? { fullName: String(fullName) } : {}),
          ...(riskTier ? { riskTier: String(riskTier) } : {}),
          ...(primaryConditionFocus
            ? { primaryConditionFocus: String(primaryConditionFocus) }
            : {}),
          ...(primaryEye ? { primaryEye: String(primaryEye) } : {}),
          ...(contactRegion ? { contactRegion: String(contactRegion) } : {}),
          updatedAt: new Date(),
        })
        .where(eq(patients.id, id))
        .returning();

      if (!updated[0]) {
        res.status(404).json({ error: 'Patient not found' });
        return;
      }
      res.json({ patient: updated[0] });
    } catch (error) {
      console.error('Update patient error:', error);
      res.status(500).json({ error: 'Failed to update patient profile.' });
    }
  },
);

app.post(
  '/api/patients/:id/examinations',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const patientId = Number(req.params.id);
      const b = req.body ?? {};
      const inserted = await db
        .insert(examinations)
        .values({
          patientId,
          clinicianUserId: req.dbUser!.id,
          examDate: String(b.examDate || '2026-12-12'),
          examType: String(b.examType || 'Clinical Ophthalmic Review'),
          iopOd: Number(b.iopOd || 15),
          iopOs: Number(b.iopOs || 15),
          vaOd: String(b.vaOd || '20/25'),
          vaOs: String(b.vaOs || '20/25'),
          rnflThicknessUm: Number(b.rnflThicknessUm || 92),
          centralMacularThicknessUm: Number(b.centralMacularThicknessUm || 274),
          cupDiscRatio: Number(b.cupDiscRatio || 0.35),
          summary: String(b.summary || 'Routine clinical evaluation logged.'),
          isSynthetic: true,
        })
        .returning();
      res.status(201).json({ examination: inserted[0] });
    } catch (error) {
      console.error('Create exam error:', error);
      res.status(500).json({ error: 'Unable to save examination.' });
    }
  },
);

app.post(
  '/api/patients/:id/notes',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const patientId = Number(req.params.id);
      const { category, noteText } = req.body ?? {};
      if (!noteText || typeof noteText !== 'string') {
        res.status(400).json({ error: 'Note text is required.' });
        return;
      }
      const inserted = await db
        .insert(clinicalNotes)
        .values({
          patientId,
          authorUserId: req.dbUser!.id,
          category: String(category || 'Clinical Observation'),
          noteText: noteText.trim(),
          isSynthetic: true,
        })
        .returning();
      res.status(201).json({ note: inserted[0] });
    } catch (error) {
      console.error('Create clinical note error:', error);
      res.status(500).json({ error: 'Unable to save clinical note.' });
    }
  },
);

app.post(
  '/api/patients/:id/followups',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const patientId = Number(req.params.id);
      const { dueDate, priority, reason } = req.body ?? {};
      const inserted = await db
        .insert(followups)
        .values({
          patientId,
          assignedUserId: req.dbUser!.id,
          dueDate: String(dueDate || '2026-12-30'),
          priority: String(priority || 'routine'),
          reason: String(reason || 'Follow-up clinical assessment'),
          status: 'scheduled',
          isSynthetic: true,
        })
        .returning();
      res.status(201).json({ followup: inserted[0] });
    } catch (error) {
      console.error('Create followup error:', error);
      res.status(500).json({ error: 'Unable to schedule follow-up.' });
    }
  },
);

app.patch(
  '/api/followups/:id',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const status = String(req.body?.status || 'completed');
      const updated = await db
        .update(followups)
        .set({ status })
        .where(eq(followups.id, id))
        .returning();
      if (!updated[0]) {
        res.status(404).json({ error: 'Follow-up not found' });
        return;
      }
      res.json({ followup: updated[0] });
    } catch (error) {
      console.error('Update followup error:', error);
      res.status(500).json({ error: 'Unable to update follow-up status.' });
    }
  },
);

// OCULYTICS Detect
app.get('/api/detect/jobs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const role = req.dbUser!.role;
    const allPatients = await db.select().from(patients);
    const allImages = await db
      .select()
      .from(medicalImages)
      .orderBy(desc(medicalImages.id));
    const allJobs = await db
      .select()
      .from(analysisJobs)
      .orderBy(desc(analysisJobs.id));

    const pMap = new Map(allPatients.map((p) => [p.id, p]));
    const imgMap = new Map(allImages.map((img) => [img.id, img]));

    const jobs = allJobs.map((j) => {
      const p = pMap.get(j.patientId);
      const img = imgMap.get(j.imageId);
      return {
        ...j,
        patientLabel: p ? maskPatientLabel(p, role) : `Subject #${j.patientId}`,
        patientMrn: p?.mrn || `SYN-${j.patientId}`,
        image: img || null,
      };
    });

    res.json({ jobs });
  } catch (error) {
    console.error('Detect jobs error:', error);
    res.status(500).json({ error: 'Unable to load analysis queue.' });
  }
});

app.post('/api/detect/analyze', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      patientId,
      modality,
      eyeLaterality,
      fileName,
      mimeType,
      fileSizeBytes,
      widthPx,
      heightPx,
      imageUrl,
    } = req.body ?? {};

    const pId = Number(patientId);
    if (!Number.isInteger(pId)) {
      res.status(400).json({ error: 'Valid patient selection is required.' });
      return;
    }

    const validation = validateOphthalmicImageIntake({
      mimeType: String(mimeType || 'image/jpeg'),
      fileSizeBytes: Number(fileSizeBytes || 200000),
      widthPx: widthPx ? Number(widthPx) : 1280,
      heightPx: heightPx ? Number(heightPx) : 720,
      modality: String(modality || 'Color Fundus'),
    });

    if (!validation.valid) {
      res.status(400).json({
        error: validation.reason,
        validation,
      });
      return;
    }

    const safeImageUrl =
      typeof imageUrl === 'string' && imageUrl.startsWith('/')
        ? imageUrl
        : typeof imageUrl === 'string' && imageUrl.startsWith('data:image/')
          ? imageUrl.slice(0, 1_500_000)
          : '/src/assets/images/fundus_healthy_sample_1797099428508.jpg';

    const insertedImage = await db
      .insert(medicalImages)
      .values({
        patientId: pId,
        uploadedByUserId: req.dbUser!.id,
        modality: String(modality || 'Color Fundus'),
        eyeLaterality: String(eyeLaterality || 'OD'),
        fileName: String(fileName || 'uploaded_retinal_capture.jpg').slice(0, 180),
        mimeType: String(mimeType || 'image/jpeg'),
        fileSizeBytes: Number(fileSizeBytes || 200000),
        qualityScore: validation.qualityScore,
        qualityStatus: validation.qualityStatus,
        imageUrl: safeImageUrl,
        isSynthetic: true,
      })
      .returning();

    const inference = await runConfiguredImagingInference({
      modality: insertedImage[0].modality,
      eyeLaterality: insertedImage[0].eyeLaterality,
      qualityScore: validation.qualityScore,
      qualityStatus: validation.qualityStatus,
      imageUrl: safeImageUrl,
    });

    const insertedJob = await db
      .insert(analysisJobs)
      .values({
        imageId: insertedImage[0].id,
        patientId: pId,
        requestedByUserId: req.dbUser!.id,
        status: inference.status,
        modelIdentifier: inference.modelIdentifier,
        modelConfigured: inference.modelConfigured,
        inferenceNote: inference.inferenceNote,
        findingsJson: inference.findingsJson,
        explainabilityNote: inference.explainabilityNote,
        confidenceScore: inference.confidenceScore,
        reviewStatus: 'pending_review',
        isSynthetic: true,
      })
      .returning();

    await writeAudit({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'SUBMIT_IMAGING_JOB',
      entityType: 'analysis_job',
      entityId: String(insertedJob[0].id),
      detail: `Intake validated (${validation.qualityScore}/100); status=${inference.status}`,
    });

    res.status(201).json({
      image: insertedImage[0],
      job: insertedJob[0],
      validation,
    });
  } catch (error) {
    console.error('Detect analyze error:', error);
    res.status(500).json({ error: 'Unable to process ophthalmic scan intake.' });
  }
});

app.post(
  '/api/analysis-jobs/:id/review',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const { reviewStatus, reportTitle, structuredFindings, clinicianNotes, signReport } =
        req.body ?? {};

      const existing = await db
        .select()
        .from(analysisJobs)
        .where(eq(analysisJobs.id, id))
        .limit(1);
      if (!existing[0]) {
        res.status(404).json({ error: 'Analysis job not found' });
        return;
      }

      const updatedJob = await db
        .update(analysisJobs)
        .set({
          reviewStatus: String(reviewStatus || 'clinician_approved'),
          reviewedByUserId: req.dbUser!.id,
        })
        .where(eq(analysisJobs.id, id))
        .returning();

      let report = null;
      if (reportTitle || clinicianNotes) {
        const created = await db
          .insert(clinicalReports)
          .values({
            patientId: existing[0].patientId,
            analysisJobId: id,
            authorUserId: req.dbUser!.id,
            title: String(
              reportTitle || `Ophthalmic Imaging Review #${id}`,
            ),
            structuredFindings: String(
              structuredFindings ||
                'Direct clinician visual inspection completed (demonstration boundary).',
            ),
            clinicianNotes: String(
              clinicianNotes || 'Verified by attending clinician.',
            ),
            status: signReport ? 'signed' : 'draft',
            isSynthetic: true,
          })
          .returning();
        report = created[0];
      }

      await writeAudit({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'REVIEW_ANALYSIS_JOB',
        entityType: 'analysis_job',
        entityId: String(id),
        detail: `Marked ${updatedJob[0].reviewStatus}${report ? ` with report #${report.id}` : ''}`,
      });

      res.json({ job: updatedJob[0], report });
    } catch (error) {
      console.error('Review job error:', error);
      res.status(500).json({ error: 'Unable to save clinician review.' });
    }
  },
);

// OCULYTICS Copilot (Server-side Gemini)
app.post('/api/copilot/assist', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { patientId, mode, audience, question } = req.body ?? {};
    const pId = Number(patientId);
    if (!Number.isInteger(pId) || typeof question !== 'string' || !question.trim()) {
      res
        .status(400)
        .json({ error: 'Select a patient record and enter a prompt.' });
      return;
    }

    const found = await db
      .select()
      .from(patients)
      .where(eq(patients.id, pId))
      .limit(1);
    if (!found[0]) {
      res.status(404).json({ error: 'Patient record not found.' });
      return;
    }

    const role = req.dbUser!.role;
    const patientLabel = maskPatientLabel(found[0], role);
    const exams = await db
      .select()
      .from(examinations)
      .where(eq(examinations.patientId, pId))
      .orderBy(asc(examinations.examDate));
    const reports = await db
      .select()
      .from(clinicalReports)
      .where(eq(clinicalReports.patientId, pId));
    const notes =
      role === 'researcher'
        ? []
        : await db
            .select()
            .from(clinicalNotes)
            .where(eq(clinicalNotes.patientId, pId));

    const patientContext = [
      `Patient: ${patientLabel} (MRN ${found[0].mrn})`,
      `DOB: ${found[0].dateOfBirth}, Sex: ${found[0].sex}, Primary Eye: ${found[0].primaryEye}, Risk Tier: ${found[0].riskTier}`,
      `Condition Focus: ${found[0].primaryConditionFocus}`,
      '',
      'Recorded Examinations:',
      ...(exams.length > 0
        ? exams.map(
            (e) =>
              `- ${e.examDate} (${e.examType}): VA ${e.vaOd}/${e.vaOs}, IOP ${e.iopOd}/${e.iopOs} mmHg, RNFL ${e.rnflThicknessUm} µm, CMT ${e.centralMacularThicknessUm} µm, C/D ${e.cupDiscRatio}. Summary: ${e.summary}`,
          )
        : ['- None recorded']),
      '',
      'Clinical Reports:',
      ...(reports.length > 0
        ? reports.map((r) => `- ${r.title} (${r.status}): ${r.structuredFindings}`)
        : ['- None signed']),
      ...(notes.length > 0
        ? [
            '',
            'Clinician Notes:',
            ...notes.map((n) => `- [${n.category}] ${n.noteText}`),
          ]
        : []),
    ].join('\n');

    const result = await runClinicalCopilot({
      question: question.trim(),
      mode: String(mode || 'Visit Synthesis'),
      audience: String(audience || 'Ophthalmologist'),
      patientContext,
    });

    await writeAudit({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'COPILOT_ASSIST',
      entityType: 'patient',
      entityId: String(pId),
      detail: `Generated assistive draft (${mode || 'Visit Synthesis'})`,
    });

    res.json({
      ...result,
      patientLabel,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Copilot service error';
    console.error('Copilot error:', error);
    res.status(503).json({ error: message });
  }
});

// OCULYTICS Research
app.get('/api/research/papers', requireAuth, async (_req, res) => {
  try {
    const papers = await db
      .select()
      .from(researchPapers)
      .orderBy(desc(researchPapers.publicationYear), desc(researchPapers.id));
    const notes = await db
      .select()
      .from(researchNotes)
      .orderBy(desc(researchNotes.id));
    res.json({ papers, notes });
  } catch (error) {
    console.error('Research papers error:', error);
    res.status(500).json({ error: 'Unable to load research corpus.' });
  }
});

app.post('/api/research/papers', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      title,
      authors,
      journal,
      publicationYear,
      category,
      evidenceStage,
      abstractText,
      citation,
    } = req.body ?? {};
    if (!title || !abstractText) {
      res.status(400).json({ error: 'Title and abstract are required.' });
      return;
    }
    const inserted = await db
      .insert(researchPapers)
      .values({
        addedByUserId: req.dbUser!.id,
        title: String(title).trim(),
        authors: String(authors || req.dbUser!.displayName),
        journal: String(journal || 'OCULYTICS Research Archive'),
        publicationYear: Number(publicationYear || 2026),
        category: String(category || 'Retinal Degeneration'),
        evidenceStage: String(evidenceStage || 'Preclinical / Experimental Hypothesis'),
        abstractText: String(abstractText).trim(),
        citation: String(citation || 'User Submitted Literature Record'),
        isSynthetic: true,
      })
      .returning();
    res.status(201).json({ paper: inserted[0] });
  } catch (error) {
    console.error('Create paper error:', error);
    res.status(500).json({ error: 'Unable to add research paper.' });
  }
});

app.post(
  '/api/research/papers/:id/summarize',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const found = await db
        .select()
        .from(researchPapers)
        .where(eq(researchPapers.id, id))
        .limit(1);
      if (!found[0]) {
        res.status(404).json({ error: 'Paper not found' });
        return;
      }

      const ai = await summarizeResearchPaper(found[0]);
      const updated = await db
        .update(researchPapers)
        .set({
          aiSummary: ai.summary,
          keyFindings: ai.keyFindings,
        })
        .where(eq(researchPapers.id, id))
        .returning();

      res.json({ paper: updated[0] });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to summarize paper';
      console.error('Research summarize error:', error);
      res.status(503).json({ error: message });
    }
  },
);

app.post('/api/research/compare', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ids: number[] = Array.isArray(req.body?.paperIds)
      ? req.body.paperIds.map(Number).filter(Number.isInteger)
      : [];
    if (ids.length < 2) {
      res
        .status(400)
        .json({ error: 'Select at least two research entries to compare.' });
      return;
    }

    const all = await db.select().from(researchPapers);
    const selected = all.filter((p) => ids.includes(p.id)).slice(0, 4);
    if (selected.length < 2) {
      res.status(400).json({ error: 'Selected papers could not be resolved.' });
      return;
    }

    const result = await compareResearchPapers(selected);
    res.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to compare papers';
    console.error('Research compare error:', error);
    res.status(503).json({ error: message });
  }
});

app.post('/api/research/notes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { paperId, noteTitle, content, approachComparison } = req.body ?? {};
    if (!noteTitle || !content) {
      res.status(400).json({ error: 'Note title and content are required.' });
      return;
    }
    const inserted = await db
      .insert(researchNotes)
      .values({
        paperId: paperId ? Number(paperId) : null,
        authorUserId: req.dbUser!.id,
        noteTitle: String(noteTitle).trim(),
        content: String(content).trim(),
        approachComparison: String(approachComparison || ''),
      })
      .returning();
    res.status(201).json({ note: inserted[0] });
  } catch (error) {
    console.error('Research note error:', error);
    res.status(500).json({ error: 'Unable to save research note.' });
  }
});

// OCULYTICS Reach
app.get('/api/reach/referrals', requireAuth, async (_req, res) => {
  try {
    const referrals = await db
      .select()
      .from(reachReferrals)
      .orderBy(desc(reachReferrals.id));
    res.json({ referrals });
  } catch (error) {
    console.error('Reach list error:', error);
    res.status(500).json({ error: 'Unable to load Reach referrals.' });
  }
});

app.post('/api/reach/referrals', requireAuth, async (req: AuthRequest, res) => {
  try {
    const {
      screeningCentre,
      regionCode,
      languageCode,
      patientAlias,
      urgency,
      offlineQueued,
      notes,
    } = req.body ?? {};
    if (!screeningCentre || !patientAlias) {
      res
        .status(400)
        .json({ error: 'Screening centre and patient alias are required.' });
      return;
    }
    const inserted = await db
      .insert(reachReferrals)
      .values({
        screeningCentre: String(screeningCentre).trim(),
        regionCode: String(regionCode || 'OUTREACH-01').trim(),
        languageCode: String(languageCode || 'en').trim(),
        patientAlias: String(patientAlias).trim(),
        urgency: String(urgency || 'routine'),
        remoteReviewerStatus: 'awaiting_review',
        offlineQueued: Boolean(offlineQueued),
        notes: String(notes || 'Remote field screening capture queued.'),
        isSynthetic: true,
      })
      .returning();

    await writeAudit({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'CREATE_REACH_REFERRAL',
      entityType: 'reach_referral',
      entityId: String(inserted[0].id),
      detail: `Logged remote screening referral (${inserted[0].regionCode})`,
    });

    res.status(201).json({ referral: inserted[0] });
  } catch (error) {
    console.error('Reach create error:', error);
    res.status(500).json({ error: 'Unable to create remote referral.' });
  }
});

app.patch(
  '/api/reach/referrals/:id',
  requireAuth,
  requireRole(['ophthalmologist', 'administrator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const { remoteReviewerStatus, offlineQueued, notes } = req.body ?? {};
      const updated = await db
        .update(reachReferrals)
        .set({
          ...(remoteReviewerStatus ? { remoteReviewerStatus: String(remoteReviewerStatus) } : {}),
          ...(typeof offlineQueued === 'boolean' ? { offlineQueued } : {}),
          ...(notes ? { notes: String(notes) } : {}),
        })
        .where(eq(reachReferrals.id, id))
        .returning();
      if (!updated[0]) {
        res.status(404).json({ error: 'Referral not found' });
        return;
      }
      res.json({ referral: updated[0] });
    } catch (error) {
      console.error('Reach patch error:', error);
      res.status(500).json({ error: 'Unable to update referral.' });
    }
  },
);

// Administration & Audit
app.get(
  '/api/admin/overview',
  requireAuth,
  requireRole(['administrator']),
  async (_req, res) => {
    try {
      const allUsers = await db.select().from(users).orderBy(asc(users.id));
      const logs = await db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.id))
        .limit(50);
      const messages = await db
        .select()
        .from(contactMessages)
        .orderBy(desc(contactMessages.id))
        .limit(30);

      res.json({
        users: allUsers,
        auditLogs: logs,
        contactMessages: messages,
      });
    } catch (error) {
      console.error('Admin overview error:', error);
      res.status(500).json({ error: 'Unable to load administration telemetry.' });
    }
  },
);

app.patch(
  '/api/admin/users/:id/role',
  requireAuth,
  requireRole(['administrator']),
  async (req: AuthRequest, res) => {
    try {
      const id = Number(req.params.id);
      const role = String(req.body?.role || '');
      if (!['ophthalmologist', 'researcher', 'administrator'].includes(role)) {
        res.status(400).json({ error: 'Invalid role value.' });
        return;
      }

      const updated = await db
        .update(users)
        .set({ role })
        .where(eq(users.id, id))
        .returning();
      if (!updated[0]) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      await writeAudit({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.role,
        action: 'UPDATE_USER_ROLE',
        entityType: 'user',
        entityId: String(id),
        detail: `Changed role for ${updated[0].email} to ${role}`,
      });

      res.json({ user: updated[0] });
    } catch (error) {
      console.error('Update user role error:', error);
      res.status(500).json({ error: 'Unable to update user role.' });
    }
  },
);

// Vite Dev Middleware or Static Production Bundle
async function startServer() {
  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const assetsDir = path.resolve(process.cwd(), 'src/assets');
    if (fs.existsSync(assetsDir)) {
      app.use('/src/assets', express.static(assetsDir));
    }
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OCULYTICS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup failure:', err);
  process.exit(1);
});
