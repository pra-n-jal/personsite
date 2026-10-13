import { NextResponse as Res } from "next/server";
import { getCanvasState, saveCanvasState } from "@/lib/state";

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "naechr";

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams.get("page") || "index";
  try {
    const data = await getCanvasState(p);
    return Res.json(data);
  } catch {
    return Res.json([]);
  }
}

export async function POST(req: Request) {
  try {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${ADMIN_TOKEN}`) {
      return Res.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { page, elements } = await req.json();
    if (!page || !elements) {
      return Res.json({ error: "Missing data" }, { status: 400 });
    }

    await saveCanvasState(page, elements);
    return Res.json({ success: true });
  } catch {
    return Res.json({ error: "Failed to save" }, { status: 500 });
  }
}
