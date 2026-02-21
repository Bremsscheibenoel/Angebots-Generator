import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";

type EncryptedPayload = {
  version: 1;
  iv: string;
  tag: string;
  data: string;
};

function getEncryptionKey(): Buffer | null {
  const raw = process.env.OFFER_DATA_ENCRYPTION_KEY?.trim();
  if (!raw) {
    return null;
  }

  const hex = raw.startsWith("hex:") ? raw.slice(4) : raw;
  if (!/^[a-fA-F0-9]{64}$/.test(hex)) {
    throw new Error("OFFER_DATA_ENCRYPTION_KEY muss 64 Hex-Zeichen enthalten.");
  }

  return Buffer.from(hex, "hex");
}

export function isStoreEncryptionEnabled(): boolean {
  return Boolean(process.env.OFFER_DATA_ENCRYPTION_KEY?.trim());
}

export function encryptStoreValue(value: unknown): EncryptedPayload {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error("OFFER_DATA_ENCRYPTION_KEY fehlt.");
  }

  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const plain = Buffer.from(JSON.stringify(value), "utf8");
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();

  return {
    version: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: encrypted.toString("base64")
  };
}

export function decryptStoreValue<T>(payload: EncryptedPayload): T {
  const key = getEncryptionKey();
  if (!key) {
    throw new Error("Verschlüsselte Daten vorhanden, aber OFFER_DATA_ENCRYPTION_KEY fehlt.");
  }

  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const encrypted = Buffer.from(payload.data, "base64");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);

  return JSON.parse(decrypted.toString("utf8")) as T;
}

export type { EncryptedPayload };
