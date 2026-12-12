export interface ImagingValidationResult {
  valid: boolean;
  qualityScore: number;
  qualityStatus: 'acceptable' | 'borderline' | 'rejected';
  reason: string;
}

export interface InferenceBoundaryResult {
  status: 'model_unconfigured' | 'completed';
  modelConfigured: boolean;
  modelIdentifier: string;
  inferenceNote: string;
  findingsJson: string;
  explainabilityNote: string;
  confidenceScore: number | null;
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/tiff',
]);

export function validateOphthalmicImageIntake(input: {
  mimeType: string;
  fileSizeBytes: number;
  widthPx?: number;
  heightPx?: number;
  modality: string;
}): ImagingValidationResult {
  const mime = (input.mimeType || '').toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      qualityScore: 0,
      qualityStatus: 'rejected',
      reason: 'Unsupported MIME type. Expected JPEG, PNG, WEBP, or TIFF ophthalmic image.',
    };
  }

  if (!Number.isFinite(input.fileSizeBytes) || input.fileSizeBytes < 1024) {
    return {
      valid: false,
      qualityScore: 22,
      qualityStatus: 'rejected',
      reason: 'File payload too small (< 1 KB) for diagnostic ophthalmic intake.',
    };
  }

  if (input.fileSizeBytes > 25 * 1024 * 1024) {
    return {
      valid: false,
      qualityScore: 30,
      qualityStatus: 'rejected',
      reason: 'File exceeds 25 MB intake limit.',
    };
  }

  const width = Number(input.widthPx || 1024);
  const height = Number(input.heightPx || 768);
  const minDim = Math.min(width, height);

  if (minDim < 320) {
    return {
      valid: false,
      qualityScore: 44,
      qualityStatus: 'rejected',
      reason: `Spatial resolution (${width}x${height}) is below the 320px minimum threshold.`,
    };
  }

  const qualityScore = minDim >= 720 ? 93 : 78;
  const qualityStatus = minDim >= 720 ? 'acceptable' : 'borderline';

  return {
    valid: true,
    qualityScore,
    qualityStatus,
    reason: `Deterministic intake verification passed (${width}x${height}, ${(
      input.fileSizeBytes / 1024
    ).toFixed(1)} KB, ${input.modality}).`,
  };
}

export async function runConfiguredImagingInference(params: {
  modality: string;
  eyeLaterality: string;
  qualityScore: number;
  qualityStatus: string;
  imageUrl: string;
}): Promise<InferenceBoundaryResult> {
  const isOct = params.modality.toLowerCase().includes('oct');
  const endpoint = isOct
    ? process.env['OCT_INFERENCE_ENDPOINT']
    : process.env['RETINAL_INFERENCE_ENDPOINT'];

  if (!endpoint) {
    return {
      status: 'model_unconfigured',
      modelConfigured: false,
      modelIdentifier: 'unconfigured-demonstration-boundary',
      inferenceNote:
        'AI inference unavailable — demonstration mode. Configure RETINAL_INFERENCE_ENDPOINT or OCT_INFERENCE_ENDPOINT on the server to attach a validated diagnostic vision model.',
      findingsJson: JSON.stringify({
        mode: 'demonstration',
        modality: params.modality,
        eyeLaterality: params.eyeLaterality,
        deterministicIntakeScore: params.qualityScore,
        qualityStatus: params.qualityStatus,
        automatedPredictions: null,
      }),
      explainabilityNote:
        'No automated disease classification was generated. Queued for clinician visual inspection and manual sign-off.',
      confidenceScore: null,
    };
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modality: params.modality,
        eyeLaterality: params.eyeLaterality,
        imageUrl: params.imageUrl,
      }),
    });
    if (!res.ok) {
      throw new Error(`Endpoint returned ${res.status}`);
    }
    const payload = (await res.json()) as {
      modelIdentifier?: string;
      findings?: unknown;
      explainabilityNote?: string;
      confidenceScore?: number;
    };
    return {
      status: 'completed',
      modelConfigured: true,
      modelIdentifier: payload.modelIdentifier || 'external-ophthalmic-cv',
      inferenceNote: 'Validated external imaging inference completed.',
      findingsJson: JSON.stringify(payload.findings ?? {}),
      explainabilityNote:
        payload.explainabilityNote || 'External model inference completed.',
      confidenceScore:
        typeof payload.confidenceScore === 'number'
          ? payload.confidenceScore
          : null,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Endpoint error';
    return {
      status: 'model_unconfigured',
      modelConfigured: false,
      modelIdentifier: 'external-endpoint-unreachable',
      inferenceNote: `External imaging endpoint error (${msg}) — operating in transparent demonstration boundary.`,
      findingsJson: JSON.stringify({
        mode: 'demonstration',
        error: msg,
        automatedPredictions: null,
      }),
      explainabilityNote: 'Queued for direct ophthalmologist review.',
      confidenceScore: null,
    };
  }
}
