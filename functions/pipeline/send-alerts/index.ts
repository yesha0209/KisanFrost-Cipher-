/**
 * Pipeline Step 4 — Send alert emails via SES.
 * Consumes SQS queue. One alert per subscriber per day (idempotent).
 * Records delivery status, handles bounces/complaints.
 */

import type { SQSEvent, SQSRecord } from "aws-lambda";
import { Logger } from "@aws-lambda-powertools/logger";
import { Metrics, MetricUnit } from "@aws-lambda-powertools/metrics";
import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

import {
  getItem,
  putItem,
  updateItem,
  Keys,
  decryptField,
  type EncryptedField,
  type RiskLevel,
  type Language,
} from "@kisanfrost/shared";

const logger = new Logger({ serviceName: "pipeline-send-alerts" });
const metrics = new Metrics({ namespace: "KisanFrost", serviceName: "pipeline" });

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const FROM_EMAIL = process.env.FROM_EMAIL ?? "alerts@kisanfrost.in";
const API_URL = process.env.API_URL ?? "https://api.kisanfrost.in";
const ses = new SESClient({ region: REGION });

export interface AlertQueueMessage {
  subscriberId: string;
  crop: string;
  state: string;
  district: string;
  riskLevel: RiskLevel;
  language: Language;
  guidanceVersion: number;
  date: string; // yyyy-MM-dd
}

interface SubscriberItem {
  id: string;
  name: EncryptedField;
  email: EncryptedField;
  status: string;
  preferences?: {
    alertLevels?: RiskLevel[];
    pausedUntil?: string;
  };
}

export const handler = async (event: SQSEvent) => {
  const failures: string[] = [];

  for (const record of event.Records) {
    try {
      await processRecord(record);
    } catch (error) {
      logger.error("Failed to process alert record", { messageId: record.messageId, error });
      failures.push(record.messageId);
    }
  }

  // Return failed message IDs so SQS knows to retry/DLQ them
  return {
    batchItemFailures: failures.map((id) => ({ itemIdentifier: id })),
  };
};

async function processRecord(record: SQSRecord) {
  const msg = JSON.parse(record.body) as AlertQueueMessage;
  const { subscriberId, crop, state, riskLevel, language, guidanceVersion, date } = msg;

  // ─── Idempotency: skip if alert already sent today ────────────────────────
  const alertKey = Keys.alert(subscriberId, date);
  const existing = await getItem<{ deliveryStatus: string }>(alertKey);
  if (existing && existing.deliveryStatus === "SENT") {
    logger.info("Alert already sent today, skipping", { subscriberId, date });
    return;
  }

  // ─── Load subscriber ──────────────────────────────────────────────────────
  const sub = await getItem<SubscriberItem>(Keys.subscriber(subscriberId));
  if (!sub || sub.status !== "ACTIVE") {
    logger.info("Subscriber not active, skipping", { subscriberId });
    return;
  }

  // ─── Check preferences ────────────────────────────────────────────────────
  const prefs = sub.preferences;
  if (prefs?.pausedUntil && new Date(prefs.pausedUntil) > new Date()) {
    logger.info("Alerts paused for subscriber", { subscriberId, pausedUntil: prefs.pausedUntil });
    return;
  }
  if (prefs?.alertLevels && !prefs.alertLevels.includes(riskLevel)) {
    logger.info("Risk level below subscriber preference", { subscriberId, riskLevel });
    return;
  }

  // ─── Decrypt PII ──────────────────────────────────────────────────────────
  const [name, email] = await Promise.all([
    decryptField(sub.name),
    decryptField(sub.email),
  ]);

  // ─── Load advisory text ───────────────────────────────────────────────────
  const advisoryItem = await getItem<{ text: string }>(
    Keys.advisoryCache(crop, state, riskLevel, language, guidanceVersion)
  );
  const advisoryText = advisoryItem?.text ?? getDefaultAdvisory(riskLevel, crop, language);

  // ─── Build unsubscribe token ──────────────────────────────────────────────
  const { generateToken } = await import("@kisanfrost/shared");
  const unsubToken = generateToken({
    subscriberId,
    purpose: "UNSUBSCRIBE",
    issuedAt: Math.floor(Date.now() / 1000),
  });
  const unsubUrl = `${API_URL}/v1/unsubscribe?token=${unsubToken}`;

  // ─── Send email ───────────────────────────────────────────────────────────
  const result = await ses.send(
    new SendEmailCommand({
      Source: FROM_EMAIL,
      Destination: { ToAddresses: [email] },
      Message: {
        Subject: { Data: buildSubject(riskLevel, crop, language) },
        Body: {
          Html: { Data: buildAlertEmail(name, crop, state, riskLevel, advisoryText, unsubUrl, language) },
          Text: { Data: `${advisoryText}\n\nUnsubscribe: ${unsubUrl}` },
        },
      },
      ConfigurationSetName: process.env.SES_CONFIG_SET ?? "kisanfrost-emails",
    })
  );

  // ─── Record delivery ──────────────────────────────────────────────────────
  await putItem({
    ...alertKey,
    entityType: "ALERT",
    subscriberId,
    date,
    riskLevel,
    crop,
    state,
    deliveryStatus: "SENT",
    sesMessageId: result.MessageId,
    sentAt: new Date().toISOString(),
  });

  logger.info("Alert sent", { subscriberId, sesMessageId: result.MessageId, riskLevel });
  metrics.addMetric("AlertSent", MetricUnit.Count, 1);
  metrics.publishStoredMetrics();
}

function buildSubject(riskLevel: RiskLevel, crop: string, language: Language): string {
  const subjects: Record<RiskLevel, Record<Language, string>> = {
    HIGH: {
      en: `🚨 HIGH Frost Alert - ${crop} | KisanFrost`,
      hi: `🚨 उच्च पाला चेतावनी - ${crop} | KisanFrost`,
      pa: `🚨 ਉੱਚ ਪਾਲਾ ਚੇਤਾਵਨੀ - ${crop} | KisanFrost`,
      mr: `🚨 उच्च दंव इशारा - ${crop} | KisanFrost`,
      bn: `🚨 উচ্চ霜 সতর্কতা - ${crop} | KisanFrost`,
      gu: `🚨 ઉચ્ચ હિમ ચેતવણી - ${crop} | KisanFrost`,
      ta: `🚨 அதிக பனி எச்சரிக்கை - ${crop} | KisanFrost`,
      te: `🚨 అధిక మంచు హెచ్చరిక - ${crop} | KisanFrost`,
      kn: `🚨 ಹೆಚ್ಚಿನ ಹಿಮ ಎಚ್ಚರಿಕೆ - ${crop} | KisanFrost`,
    },
    MEDIUM: {
      en: `⚠️ MEDIUM Frost Risk - ${crop} | KisanFrost`,
      hi: `⚠️ मध्यम पाला जोखिम - ${crop} | KisanFrost`,
      pa: `⚠️ ਮੱਧਮ ਪਾਲਾ ਖਤਰਾ - ${crop} | KisanFrost`,
      mr: `⚠️ मध्यम दंव धोका - ${crop} | KisanFrost`,
      bn: `⚠️ মাঝারি শিলা ঝুঁকি - ${crop} | KisanFrost`,
      gu: `⚠️ મધ્યમ હિમ જોખમ - ${crop} | KisanFrost`,
      ta: `⚠️ நடுத்தர பனி ஆபத்து - ${crop} | KisanFrost`,
      te: `⚠️ మధ్యస్థ మంచు ప్రమాదం - ${crop} | KisanFrost`,
      kn: `⚠️ ಮಧ್ಯಮ ಹಿಮ ಅಪಾಯ - ${crop} | KisanFrost`,
    },
    LOW: {
      en: `✅ Low Risk Update - ${crop} | KisanFrost`,
      hi: `✅ कम जोखिम अपडेट - ${crop} | KisanFrost`,
      pa: `✅ ਘੱਟ ਖਤਰਾ ਅੱਪਡੇਟ - ${crop} | KisanFrost`,
      mr: `✅ कमी धोका अपडेट - ${crop} | KisanFrost`,
      bn: `✅ কম ঝুঁকি আপডেট - ${crop} | KisanFrost`,
      gu: `✅ ઓછું જોખમ અપડેટ - ${crop} | KisanFrost`,
      ta: `✅ குறைந்த ஆபத்து புதுப்பிப்பு - ${crop} | KisanFrost`,
      te: `✅ తక్కువ ప్రమాద నవీకరణ - ${crop} | KisanFrost`,
      kn: `✅ ಕಡಿಮೆ ಅಪಾಯ ನವೀಕರಣ - ${crop} | KisanFrost`,
    },
  };
  return subjects[riskLevel][language] ?? subjects[riskLevel].en;
}

function buildAlertEmail(
  name: string, crop: string, state: string,
  riskLevel: RiskLevel, advisory: string, unsubUrl: string, language: Language
): string {
  const colors = { HIGH: "#d32f2f", MEDIUM: "#f57c00", LOW: "#388e3c" };
  const color = colors[riskLevel];
  return `<!DOCTYPE html>
<html><body style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;color:#333">
<div style="background:#1a7f3c;padding:20px;border-radius:8px 8px 0 0">
  <h1 style="color:white;margin:0">🌾 KisanFrost</h1>
</div>
<div style="background:#f9f9f9;padding:24px;border:1px solid #ddd">
  <p>Dear ${name},</p>
  <div style="background:${color};color:white;padding:12px;border-radius:6px;margin:16px 0">
    <strong>${riskLevel} RISK</strong> — ${crop} in ${state}
  </div>
  <p>${advisory}</p>
  <hr style="border:none;border-top:1px solid #ddd;margin:20px 0">
  <p style="font-size:11px;color:#aaa">
    ⚠️ Advisory only. Consult your local KVK before critical decisions.<br>
    <a href="${unsubUrl}" style="color:#666">Unsubscribe</a>
  </p>
</div>
</body></html>`;
}

function getDefaultAdvisory(riskLevel: RiskLevel, crop: string, language: Language): string {
  if (language === "hi") {
    return riskLevel === "HIGH"
      ? `${crop} के लिए उच्च पाले का खतरा है। तुरंत सुरक्षात्मक उपाय करें। अपने स्थानीय KVK से सलाह लें।`
      : `${crop} के लिए मध्यम पाले का खतरा है। रात के तापमान पर नज़र रखें। अपने स्थानीय KVK से सलाह लें।`;
  }
  return riskLevel === "HIGH"
    ? `High frost risk for ${crop}. Take protective measures immediately. Consult your local KVK.`
    : `Medium frost risk for ${crop}. Monitor overnight temperatures. Consult your local KVK.`;
}
