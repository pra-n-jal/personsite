import { put } from "@vercel/blob";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

/**
 * Uploads a file either to Cloud Object Storage (Vercel Blob) if configured,
 * or falls back to the local public/uploads directory for local development.
 */
export async function uploadFile(file: File): Promise<{ url: string; name: string }> {
  // If BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID (OIDC) is provided, upload directly to Vercel Blob
  if (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID) {
    const ext = file.name.split(".").pop() || "bin";
    const filename = `uploads/${uuidv4()}.${ext}`;
    const blob = await put(filename, file, {
      access: "public",
    });
    return { url: blob.url, name: file.name };
  }

  // Fallback to local disk for local development
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = file.name.split(".").pop() || "bin";
  const name = `${uuidv4()}.${ext}`;

  const dir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  fs.writeFileSync(path.join(dir, name), buf);
  return { url: `/uploads/${name}`, name: file.name };
}
