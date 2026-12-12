import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('ophthalmologist'),
  specialty: text('specialty').notNull().default('Ophthalmology'),
  institution: text('institution').notNull().default('OCULYTICS Clinical Workspace'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const patients = pgTable('patients', {
  id: serial('id').primaryKey(),
  mrn: text('mrn').notNull().unique(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id)
    .notNull(),
  fullName: text('full_name').notNull(),
  dateOfBirth: text('date_of_birth').notNull(),
  sex: text('sex').notNull(),
  primaryEye: text('primary_eye').notNull().default('OU'),
  riskTier: text('risk_tier').notNull().default('moderate'),
  primaryConditionFocus: text('primary_condition_focus')
    .notNull()
    .default('Baseline Screening'),
  contactRegion: text('contact_region').notNull().default('Global Clinic'),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const examinations = pgTable('examinations', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id')
    .references(() => patients.id, { onDelete: 'cascade' })
    .notNull(),
  clinicianUserId: integer('clinician_user_id')
    .references(() => users.id)
    .notNull(),
  examDate: text('exam_date').notNull(),
  examType: text('exam_type').notNull(),
  iopOd: doublePrecision('iop_od').notNull(),
  iopOs: doublePrecision('iop_os').notNull(),
  vaOd: text('va_od').notNull(),
  vaOs: text('va_os').notNull(),
  rnflThicknessUm: integer('rnfl_thickness_um').notNull(),
  centralMacularThicknessUm: integer('central_macular_thickness_um').notNull(),
  cupDiscRatio: doublePrecision('cup_disc_ratio').notNull(),
  summary: text('summary').notNull(),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const medicalImages = pgTable('medical_images', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id')
    .references(() => patients.id, { onDelete: 'cascade' })
    .notNull(),
  examinationId: integer('examination_id').references(() => examinations.id, {
    onDelete: 'set null',
  }),
  uploadedByUserId: integer('uploaded_by_user_id')
    .references(() => users.id)
    .notNull(),
  modality: text('modality').notNull(),
  eyeLaterality: text('eye_laterality').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSizeBytes: integer('file_size_bytes').notNull(),
  qualityScore: integer('quality_score').notNull(),
  qualityStatus: text('quality_status').notNull(),
  imageUrl: text('image_url').notNull(),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const analysisJobs = pgTable('analysis_jobs', {
  id: serial('id').primaryKey(),
  imageId: integer('image_id')
    .references(() => medicalImages.id, { onDelete: 'cascade' })
    .notNull(),
  patientId: integer('patient_id')
    .references(() => patients.id, { onDelete: 'cascade' })
    .notNull(),
  requestedByUserId: integer('requested_by_user_id')
    .references(() => users.id)
    .notNull(),
  status: text('status').notNull().default('model_unconfigured'),
  modelIdentifier: text('model_identifier').notNull(),
  modelConfigured: boolean('model_configured').notNull().default(false),
  inferenceNote: text('inference_note').notNull(),
  findingsJson: text('findings_json').notNull(),
  explainabilityNote: text('explainability_note').notNull(),
  confidenceScore: doublePrecision('confidence_score'),
  reviewStatus: text('review_status').notNull().default('pending_review'),
  reviewedByUserId: integer('reviewed_by_user_id').references(() => users.id),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clinicalReports = pgTable('clinical_reports', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id')
    .references(() => patients.id, { onDelete: 'cascade' })
    .notNull(),
  analysisJobId: integer('analysis_job_id').references(() => analysisJobs.id, {
    onDelete: 'set null',
  }),
  authorUserId: integer('author_user_id')
    .references(() => users.id)
    .notNull(),
  title: text('title').notNull(),
  structuredFindings: text('structured_findings').notNull(),
  clinicianNotes: text('clinician_notes').notNull(),
  status: text('status').notNull().default('draft'),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const clinicalNotes = pgTable('clinical_notes', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id')
    .references(() => patients.id, { onDelete: 'cascade' })
    .notNull(),
  authorUserId: integer('author_user_id')
    .references(() => users.id)
    .notNull(),
  category: text('category').notNull().default('Clinical Observation'),
  noteText: text('note_text').notNull(),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const followups = pgTable('followups', {
  id: serial('id').primaryKey(),
  patientId: integer('patient_id')
    .references(() => patients.id, { onDelete: 'cascade' })
    .notNull(),
  assignedUserId: integer('assigned_user_id')
    .references(() => users.id)
    .notNull(),
  dueDate: text('due_date').notNull(),
  priority: text('priority').notNull().default('routine'),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('scheduled'),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const researchPapers = pgTable('research_papers', {
  id: serial('id').primaryKey(),
  addedByUserId: integer('added_by_user_id')
    .references(() => users.id)
    .notNull(),
  title: text('title').notNull(),
  authors: text('authors').notNull(),
  journal: text('journal').notNull(),
  publicationYear: integer('publication_year').notNull(),
  category: text('category').notNull(),
  evidenceStage: text('evidence_stage').notNull(),
  abstractText: text('abstract_text').notNull(),
  aiSummary: text('ai_summary').notNull().default(''),
  keyFindings: text('key_findings').notNull().default(''),
  citation: text('citation').notNull(),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const researchNotes = pgTable('research_notes', {
  id: serial('id').primaryKey(),
  paperId: integer('paper_id').references(() => researchPapers.id, {
    onDelete: 'set null',
  }),
  authorUserId: integer('author_user_id')
    .references(() => users.id)
    .notNull(),
  noteTitle: text('note_title').notNull(),
  content: text('content').notNull(),
  approachComparison: text('approach_comparison').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reachReferrals = pgTable('reach_referrals', {
  id: serial('id').primaryKey(),
  screeningCentre: text('screening_centre').notNull(),
  regionCode: text('region_code').notNull(),
  languageCode: text('language_code').notNull().default('en'),
  patientAlias: text('patient_alias').notNull(),
  urgency: text('urgency').notNull().default('routine'),
  remoteReviewerStatus: text('remote_reviewer_status')
    .notNull()
    .default('awaiting_review'),
  offlineQueued: boolean('offline_queued').notNull().default(false),
  notes: text('notes').notNull(),
  isSynthetic: boolean('is_synthetic').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  organization: text('organization').notNull(),
  email: text('email').notNull(),
  roleInterest: text('role_interest').notNull(),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  detail: text('detail').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
