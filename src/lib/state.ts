import fs from "fs";
import path from "path";

const localFile = path.join(process.cwd(), "canvas-data.json");

export async function getCanvasState(page: string) {
  try {
    if (fs.existsSync(localFile)) {
      const d = JSON.parse(fs.readFileSync(localFile, "utf-8"));
      return d[page] || [];
    }
  } catch (err) {
    console.error("Failed to read local canvas-data.json:", err);
  }
  return [];
}

export async function saveCanvasState(page: string, elements: unknown[]) {
  try {
    let d: Record<string, unknown> = {};
    if (fs.existsSync(localFile)) {
      try {
        d = JSON.parse(fs.readFileSync(localFile, "utf-8"));
      } catch {
        d = {};
      }
    }
    d[page] = elements;
    fs.writeFileSync(localFile, JSON.stringify(d, null, 2));
  } catch (err) {
    console.error("Failed to save local canvas-data.json:", err);
  }
}
