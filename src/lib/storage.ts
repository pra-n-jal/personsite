import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export async function uploadFile(file: File): Promise<{ url: string; name: string }> {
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
