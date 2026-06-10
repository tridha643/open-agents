import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const secret = process.env.ENCRYPTION_KEY;
  if (!secret) {
    throw new Error("ENCRYPTION_KEY is required to encrypt secrets");
  }

  const base64 = Buffer.from(secret, "base64");
  if (base64.length === 32) {
    return base64;
  }

  const hex = Buffer.from(secret, "hex");
  if (hex.length === 32) {
    return hex;
  }

  return createHash("sha256").update(secret).digest();
}

export function encrypt(value: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  const encrypted = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return Buffer.concat([iv, authTag, encrypted]).toString("base64");
}

export function decrypt(value: string): string {
  const payload = Buffer.from(value, "base64");
  const minimumLength = IV_LENGTH + AUTH_TAG_LENGTH;
  if (payload.length <= minimumLength) {
    throw new Error("Invalid encrypted value");
  }

  const iv = payload.subarray(0, IV_LENGTH);
  const authTag = payload.subarray(IV_LENGTH, minimumLength);
  const encrypted = payload.subarray(minimumLength);
  const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString(
    "utf8",
  );
}
