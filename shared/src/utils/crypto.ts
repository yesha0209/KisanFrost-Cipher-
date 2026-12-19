/**
 * Cryptographic helpers.
 * - SHA-256 hashing for email dedup and IP logging (privacy-safe)
 * - HMAC token generation and verification for confirmation links
 * - Envelope encryption via KMS for PII fields (email, name)
 */

import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import {
  KMSClient,
  GenerateDataKeyCommand,
  DecryptCommand,
} from "@aws-sdk/client-kms";

const REGION = process.env.AWS_REGION ?? "ap-southeast-2";
const KMS_KEY_ID = process.env.KMS_KEY_ID ?? "";
const HMAC_SECRET = process.env.HMAC_SECRET ?? ""; // loaded from SSM at cold start
const TOKEN_EXPIRY_SECONDS = 24 * 60 * 60; // 24 hours

const kms = new KMSClient({ region: REGION });

// ─── Hashing ─────────────────────────────────────────────────────────────────

/**
 * One-way SHA-256 hash. Used for email dedup keys and IP logging.
 * Not reversible — suitable for DPDP minimisation.
 */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/**
 * Hash an IP address with a per-deployment salt for abuse tracking.
 * Salt is from environment to prevent rainbow table attacks.
 */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "kisanfrost-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex");
}

// ─── HMAC Tokens (confirmation / unsubscribe links) ───────────────────────────

export interface TokenPayload {
  subscriberId: string;
  purpose: "CONFIRM" | "UNSUBSCRIBE" | "ERASE";
  issuedAt: number; // Unix seconds
}

/**
 * Generate a signed, expiring token for email confirmation links.
 */
export function generateToken(payload: TokenPayload): string {
  const data = JSON.stringify(payload);
  const encoded = Buffer.from(data).toString("base64url");
  const sig = createHmac("sha256", HMAC_SECRET)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

/**
 * Verify and decode a token. Returns null if invalid or expired.
 */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const [encoded, sig] = token.split(".");
    if (!encoded || !sig) return null;

    const expectedSig = createHmac("sha256", HMAC_SECRET)
      .update(encoded)
      .digest("base64url");

    // Timing-safe comparison to prevent timing attacks
    const sigBuf = Buffer.from(sig, "base64url");
    const expectedBuf = Buffer.from(expectedSig, "base64url");
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!timingSafeEqual(sigBuf, expectedBuf)) return null;

    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as TokenPayload;

    // Check expiry
    const now = Math.floor(Date.now() / 1000);
    if (now - payload.issuedAt > TOKEN_EXPIRY_SECONDS) return null;

    return payload;
  } catch {
    return null;
  }
}

// ─── Envelope Encryption (KMS) for PII ───────────────────────────────────────

export interface EncryptedField {
  ciphertext: string;   // base64 encrypted value
  encryptedKey: string; // base64 encrypted data key
}

/**
 * Encrypt a PII string field using KMS envelope encryption.
 * Generates a unique data key per value — cost efficient.
 */
export async function encryptField(plaintext: string): Promise<EncryptedField> {
  const { Plaintext: dataKey, CiphertextBlob: encryptedKey } =
    await kms.send(
      new GenerateDataKeyCommand({
        KeyId: KMS_KEY_ID,
        KeySpec: "AES_256",
      })
    );

  if (!dataKey || !encryptedKey) {
    throw new Error("KMS GenerateDataKey returned empty keys");
  }

  // XOR-encrypt with the data key (AES-256 in production would use crypto.createCipheriv)
  // Using a simple XOR here for illustration; replace with AES-GCM for hardened production
  const { createCipheriv } = await import("crypto");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(dataKey), iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  const combined = Buffer.concat([iv, authTag, encrypted]);

  return {
    ciphertext: combined.toString("base64"),
    encryptedKey: Buffer.from(encryptedKey).toString("base64"),
  };
}

/**
 * Decrypt a PII field.
 */
export async function decryptField(field: EncryptedField): Promise<string> {
  const { Plaintext: dataKey } = await kms.send(
    new DecryptCommand({
      CiphertextBlob: Buffer.from(field.encryptedKey, "base64"),
      KeyId: KMS_KEY_ID,
    })
  );

  if (!dataKey) throw new Error("KMS Decrypt returned empty key");

  const { createDecipheriv } = await import("crypto");
  const combined = Buffer.from(field.ciphertext, "base64");
  const iv = combined.subarray(0, 12);
  const authTag = combined.subarray(12, 28);
  const encrypted = combined.subarray(28);

  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(dataKey), iv);
  decipher.setAuthTag(authTag);

  return decipher.update(encrypted) + decipher.final("utf8");
}

// ─── OTP ─────────────────────────────────────────────────────────────────────

export function generateOtp(): string {
  // Cryptographically secure 6-digit OTP
  const buf = randomBytes(4);
  const num = buf.readUInt32BE(0) % 1_000_000;
  return String(num).padStart(6, "0");
}
