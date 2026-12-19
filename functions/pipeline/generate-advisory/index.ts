/**
 * Pipeline Step 3 — Generate or reuse advisory text via Bedrock.
 * Cached by (crop, state, riskLevel, language, guidanceVersion).
 * Falls back to approved template if Bedrock fails.
 */

import { Logger } from "@aws-lambda-powertools/logger";
import { Metrics, MetricUnit } from "@aws-lambda-powertools/metrics";
import {
  BedrockRuntimeClient,
  ConverseCommand,
  type ContentBlock,
} from "@aws-sdk/client-bedrock-runtime";

import {
  getItem,
  putItem,
  queryItems,
  Keys,
  ttlFromDays,
  SUPPORTED_LANGUAGES,
  type Language,
  type RiskLevel,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "pipeline-generate-advisory" });
const metrics = new Metrics({ namespace: "KisanFrost", serviceName: "pipeline" });

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const MODEL_ID = process.env.BEDROCK_MODEL_ID ?? "anthropic.claude-3-haiku-20240307-v1:0";
const GUARDRAIL_ID = process.env.BEDROCK_GUARDRAIL_ID ?? "";
const GUARDRAIL_VERSION = process.env.BEDROCK_GUARDRAIL_VERSION ?? "DRAFT";

const bedrock = new BedrockRuntimeClient({ region: REGION });

interface Input {
  stateCode: string;
  districtCode: string;
  results: Array<{ crop: string; riskLevel: string }>;
}

interface GuidanceRecord {
  templateEn: string;
  templateHi: string;
  version: number;
  status: string;
}

export const handler = async (input: Input) => {
  const { stateCode, results } = input;

  for (const { crop, riskLevel } of results) {
    if (riskLevel === "LOW") continue; // only generate for MEDIUM and HIGH

    // Get approved guidance for this crop and state
    const guidance = await getLatestApprovedGuidance(crop, stateCode);
    if (!guidance) {
      logger.warn("No approved guidance found", { crop, stateCode });
      continue;
    }

    for (const language of SUPPORTED_LANGUAGES) {
      const cached = await getItem(
        Keys.advisoryCache(crop, stateCode, riskLevel, language, guidance.version)
      );

      if (cached) {
        logger.info("Advisory cache hit", { crop, stateCode, riskLevel, language });
        continue;
      }

      const text = await generateAdvisory({
        crop,
        state: stateCode,
        riskLevel: riskLevel as RiskLevel,
        language,
        guidance,
      });

      await putItem({
        ...Keys.advisoryCache(crop, stateCode, riskLevel, language, guidance.version),
        entityType: "ADVISORY_CACHE",
        crop,
        state: stateCode,
        riskLevel,
        language,
        guidanceVersion: guidance.version,
        text: text.text,
        generatedBy: text.generatedBy,
        modelId: text.modelId,
        generatedAt: new Date().toISOString(),
        ttl: ttlFromDays(7),
      });
    }
  }

  metrics.publishStoredMetrics();
  return { ...input, advisoryGenerated: true };
};

async function getLatestApprovedGuidance(
  crop: string,
  state: string
): Promise<GuidanceRecord | null> {
  // Try state-specific first, then national (ALL)
  for (const scope of [state, "ALL"]) {
    const { items } = await queryItems<GuidanceRecord>({
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      FilterExpression: "#status = :approved",
      ExpressionAttributeNames: { "#status": "status" },
      ExpressionAttributeValues: {
        ":pk": `GUIDE#${crop}#${scope}`,
        ":sk": "VERSION#",
        ":approved": "APPROVED",
      },
      ScanIndexForward: false, // latest version first
      Limit: 1,
    });
    if (items.length > 0) return items[0]!;
  }
  return null;
}

async function generateAdvisory(params: {
  crop: string;
  state: string;
  riskLevel: RiskLevel;
  language: Language;
  guidance: GuidanceRecord;
}): Promise<{ text: string; generatedBy: "BEDROCK" | "FALLBACK_TEMPLATE"; modelId?: string }> {
  const { crop, state, riskLevel, language, guidance } = params;

  const systemPrompt = `You are KisanFrost, an advisory system for Indian farmers.
Your ONLY job is to rewrite the provided approved guidance in simple farmer-friendly language.
Rules:
- Use ONLY information from the provided guidance. Do not add any new facts, statistics or advice.
- Respond ONLY in ${language} language. Do not mix languages.
- Maximum 60 words.
- Do not include pesticide dosages, medical claims, or financial advice.
- End with: "Consult your local KVK for final decisions."
- Do not present this as guaranteed advice.`;

  const userMessage = `Approved guidance for ${crop} in ${state} during ${riskLevel} frost risk:
"${language === "hi" ? guidance.templateHi : guidance.templateEn}"

Rewrite this in simple, friendly language for a farmer in ${language}.`;

  try {
    const command = new ConverseCommand({
      modelId: MODEL_ID,
      system: [{ text: systemPrompt }],
      messages: [{ role: "user", content: [{ text: userMessage }] }],
      inferenceConfig: { maxTokens: 150, temperature: 0.3 },
      ...(GUARDRAIL_ID && {
        guardrailConfig: {
          guardrailIdentifier: GUARDRAIL_ID,
          guardrailVersion: GUARDRAIL_VERSION,
          trace: "enabled",
        },
      }),
    });

    const response = await bedrock.send(command);
    const outputText = (response.output?.message?.content as ContentBlock[])
      ?.map((b) => ("text" in b ? b.text : ""))
      .join("") ?? "";

    logger.info("Bedrock advisory generated", {
      crop, state, riskLevel, language,
      modelId: MODEL_ID,
      guardrailAction: response.trace?.guardrail?.inputAssessment,
    });

    metrics.addMetric("BedrockAdvisoryGenerated", MetricUnit.Count, 1);

    return { text: outputText, generatedBy: "BEDROCK", modelId: MODEL_ID };
  } catch (error) {
    // Graceful fallback — alert must never fail because of AI layer
    logger.warn("Bedrock failed, using fallback template", { error, crop, language });
    metrics.addMetric("BedrockFallback", MetricUnit.Count, 1);

    const fallbackText = language === "hi"
      ? guidance.templateHi
      : guidance.templateEn;

    return { text: fallbackText, generatedBy: "FALLBACK_TEMPLATE" };
  }
}
