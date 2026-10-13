import { NextResponse as Res } from "next/server";
import { uploadFile } from "@/lib/storage";

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "naechr";

export async function POST(req: Request) {
  try {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${ADMIN_TOKEN}`) {
      return Res.json({ error: "Unauthorized" }, { status: 401 });
    }

    const f = await req.formData();
    const file = (f.get("file") || f.get("image")) as File | null;
    if (!file) return Res.json({ error: "No file" }, { status: 400 });

    const result = await uploadFile(file);
    return Res.json(result);
  } catch (error) {
    console.error("Upload failed:", error);
    return Res.json({ error: "Upload failed" }, { status: 500 });
  }
}
