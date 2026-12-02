import { createHash, generateKeyPairSync, sign } from "node:crypto";

export function signBriefMarkdown(markdown: string): {
  publicKeyBase64: string;
  signatureBase64: string;
} {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const digest = createHash("sha256").update(markdown, "utf8").digest();
  const signature = sign(null, digest, privateKey);
  const pubDer = publicKey.export({ type: "spki", format: "der" });
  return {
    publicKeyBase64: Buffer.from(pubDer).toString("base64"),
    signatureBase64: Buffer.from(signature).toString("base64"),
  };
}