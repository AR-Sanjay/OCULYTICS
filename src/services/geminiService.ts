import { GoogleGenAI, ThinkingLevel } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in server secrets. Configure it in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function runClinicalCopilot(params: {
  question: string;
  mode: string;
  patientContext: string;
  audience: string;
}): Promise<{ answer: string; modelUsed: string; generatedNotice: string }> {
  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';

  const systemInstruction = `You are OCULYTICS Copilot, an assistive clinical ophthalmology documentation and synthesis tool.
Rules you must strictly follow:
1. Ground all factual claims in the supplied synthetic patient clinical context. Do NOT invent measurements, diagnoses, or lab values that are not present in the context.
2. Clearly distinguish clinical observations from assistive draft recommendations.
3. Remind the user succinctly that outputs are assistive drafts requiring qualified ophthalmologist verification and never constitute an autonomous medical diagnosis.
4. Keep responses structured, concise, and tailored to the requested mode (${params.mode}) and audience (${params.audience}).`;

  const response = await ai.models.generateContent({
    model,
    contents: `PATIENT CLINICAL CONTEXT (SYNTHETIC RECORD):\n${params.patientContext}\n\nUSER REQUEST (${params.mode}):\n${params.question}`,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty clinical synthesis response.');
  }

  return {
    answer: text,
    modelUsed: model,
    generatedNotice:
      'AI-generated assistive clinical draft — requires ophthalmologist verification before clinical use.',
  };
}

export async function summarizeResearchPaper(paper: {
  title: string;
  authors: string;
  journal: string;
  publicationYear: number;
  category: string;
  evidenceStage: string;
  abstractText: string;
}): Promise<{ summary: string; keyFindings: string }> {
  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';

  const response = await ai.models.generateContent({
    model,
    contents: `Analyze this ophthalmic research entry and return a concise scientific synthesis.
Title: ${paper.title}
Authors: ${paper.authors}
Journal (${paper.publicationYear}): ${paper.journal}
Category: ${paper.category}
Evidence Stage: ${paper.evidenceStage}
Abstract: ${paper.abstractText}

Provide two clearly labeled sections:
1. Summary (2-3 crisp sentences describing methodology and scope, preserving the exact evidence stage: ${paper.evidenceStage})
2. Key Findings & Limitations (2-3 concise bullet points; never claim preclinical/experimental work cures human blindness).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty research summary.');
  }

  return {
    summary: text,
    keyFindings: `AI-synthesized note grounded in ${paper.evidenceStage} corpus abstract.`,
  };
}

export async function compareResearchPapers(
  papers: Array<{
    id: number;
    title: string;
    category: string;
    evidenceStage: string;
    abstractText: string;
  }>,
): Promise<{ comparison: string; modelUsed: string }> {
  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';

  const formatted = papers
    .map(
      (p, i) =>
        `[${i + 1}] ${p.title}\nCategory: ${p.category}\nEvidence Stage: ${p.evidenceStage}\nAbstract: ${p.abstractText}`,
    )
    .join('\n\n');

  const response = await ai.models.generateContent({
    model,
    contents: `Compare the following ophthalmic therapeutic/diagnostic research approaches side-by-side:

${formatted}

Structure the comparison with:
- Biological Mechanism & Target Structure
- Evidence Maturity (explicitly separating established clinical care vs. active clinical trials vs. preclinical hypotheses)
- Key Translational Constraints & Safety Considerations
- Comparative Synthesis`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty comparative analysis.');
  }

  return {
    comparison: text,
    modelUsed: model,
  };
}
