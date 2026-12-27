/**
 * Browser-native AES-GCM + PBKDF2 encryption for optional passphrase-protected
 * Digital Vault backups (Part 16). Passphrases are never stored anywhere.
 */

export interface EncryptedVaultFile {
  format: "aiesp-encrypted-vault-v1";
  exportedAt: string;
  salt: string;
  iv: string;
  ciphertext: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 120000,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function isEncryptedVaultJson(rawJson: string): boolean {
  try {
    const obj = JSON.parse(rawJson) as Record<string, unknown>;
    return (
      obj?.format === "aiesp-encrypted-vault-v1" &&
      typeof obj.salt === "string" &&
      typeof obj.iv === "string" &&
      typeof obj.ciphertext === "string"
    );
  } catch {
    return false;
  }
}

export async function encryptVaultJson(plainJson: string, passphrase: string): Promise<string> {
  const saltBuf = new ArrayBuffer(16);
  const salt = new Uint8Array(saltBuf);
  const ivBuf = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuf);
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(plainJson);
  const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoded);
  const file: EncryptedVaultFile = {
    format: "aiesp-encrypted-vault-v1",
    exportedAt: new Date().toISOString(),
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuf)),
  };
  return JSON.stringify(file, null, 2);
}

export async function decryptVaultJson(rawJson: string, passphrase: string): Promise<string> {
  const parsed = JSON.parse(rawJson) as EncryptedVaultFile;
  const salt = base64ToBytes(parsed.salt);
  const iv = base64ToBytes(parsed.iv);
  const ciphertext = base64ToBytes(parsed.ciphertext);
  const key = await deriveAesKey(passphrase, salt);
  const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ciphertext);
  return new TextDecoder().decode(plainBuf);
}
