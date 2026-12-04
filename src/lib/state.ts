import { Redis } from "@upstash/redis";
import fs from "fs";
import path from "path";

// Initialize Redis client if Upstash or Vercel KV environment variables are configured
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

const localFile = path.join(process.cwd(), "canvas-data.json");

/**
 * Retrieves canvas elements for a specific page.
 * Checks cloud KV/Redis first if configured, then falls back to local canvas-data.json.
 */
export async function getCanvasState(page: string) {
  if (redis) {
    try {
      const data = await redis.get(`canvas:${page}`);
      if (data) return data;
    } catch (err) {
      console.error("Failed to read state from Redis, falling back to local:", err);
    }
  }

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

/**
 * Persists canvas elements for a specific page.
 * Saves to cloud KV/Redis if configured, and attempts to update local canvas-data.json.
 */
export async function saveCanvasState(page: string, elements: unknown[]) {
  if (!redis && process.env.VERCEL) {
    throw new Error(
      "Database not configured: set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (or KV_REST_API_URL and KV_REST_API_TOKEN) in Vercel environment variables."
    );
  }

  if (redis) {
    try {
      await redis.set(`canvas:${page}`, elements);
    } catch (err) {
      console.error("Failed to save state to Redis:", err);
      throw err;
    }
  }

  // Attempt to write to local file for dev persistence or local sync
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
  } catch {
    // In serverless cloud environments the filesystem is read-only, which is expected
  }
}
