import { put } from "@vercel/blob";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export async function uploadFile(file: File): Promise<{ url: string; name: string }> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const ext = file.name.split(".").pop() || "bin";
    const filename = `uploads/${uuidv4()}.${ext}`;
    const blob = await put(filename, file, { access: "public" });
    return { url: blob.url, name: file.name };
  }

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
