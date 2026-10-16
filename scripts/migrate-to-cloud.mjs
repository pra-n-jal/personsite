import fs from "fs";
import path from "path";
import { put, list } from "@vercel/blob";
import { Redis } from "@upstash/redis";

/**
 * Migration Script: Migrate local files and canvas data to Cloud Storage & Database
 *
 * Usage:
 *   node --env-file=.env.local scripts/migrate-to-cloud.mjs
 */

async function main() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) {
    console.error("❌ Error: BLOB_READ_WRITE_TOKEN environment variable is required.");
    process.exit(1);
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  const stateFile = path.join(process.cwd(), "canvas-data.json");
  const backupFile = path.join(process.cwd(), "canvas-data.json.bak");

  if (!fs.existsSync(uploadsDir)) {
    console.error("❌ uploads directory not found:", uploadsDir);
    process.exit(1);
  }

  console.log("🚀 Starting Cloud Migration...");

  // 1. Fetch already-uploaded blobs from Vercel Blob to avoid redundant uploads
  console.log("🔍 Checking existing files on Vercel Blob...");
  const urlMap = new Map();
  try {
    let cursor;
    do {
      const response = await list({ token, cursor });
      for (const b of response.blobs) {
        urlMap.set(`/${b.pathname}`, b.url);
        urlMap.set(`/uploads/${path.basename(b.pathname)}`, b.url);
      }
      cursor = response.cursor;
    } while (cursor);
    console.log(`ℹ️ Found ${urlMap.size} existing blob mappings in store.`);
  } catch (err) {
    console.warn("⚠️ Could not list existing blobs, proceeding with standard upload:", err.message);
  }

  // 2. Read existing canvas data
  let canvasData = {};
  if (fs.existsSync(stateFile)) {
    canvasData = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
  }

  // Determine all referenced upload paths in canvas-data
  const referencedUploads = new Set();
  for (const page of Object.values(canvasData)) {
    if (Array.isArray(page)) {
      for (const el of page) {
        if (el.content && el.content.startsWith("/uploads/")) {
          referencedUploads.add(path.basename(el.content));
        }
      }
    }
  }

  const allFiles = fs.readdirSync(uploadsDir);
  console.log(`📁 Total files in public/uploads: ${allFiles.length}`);
  console.log(`🎯 Files referenced by canvas: ${referencedUploads.size}`);

  let uploadedCount = 0;
  let skippedCount = 0;

  for (const file of allFiles) {
    const filePath = path.join(uploadsDir, file);
    const fileStat = fs.statSync(filePath);
    if (!fileStat.isFile()) continue;

    const localUrl = `/uploads/${file}`;
    if (urlMap.has(localUrl)) {
      skippedCount++;
      continue;
    }

    const fileBuffer = fs.readFileSync(filePath);
    const destination = `uploads/${file}`;

    try {
      console.log(`⬆️ Uploading [${++uploadedCount}]: ${file} (${(fileStat.size / (1024 * 1024)).toFixed(2)} MB)...`);
      const blob = await put(destination, fileBuffer, {
        access: "public",
        token,
      });

      urlMap.set(localUrl, blob.url);
    } catch (err) {
      console.error(`❌ Failed to upload ${file}:`, err.message);
    }
  }

  console.log(`✅ Upload summary: ${uploadedCount} newly uploaded, ${skippedCount} already in cloud.`);

  // 3. Rewrite URLs in canvas data to public cloud URLs
  console.log("🔄 Updating canvas references to cloud URLs...");
  let replacements = 0;
  for (const page of Object.keys(canvasData)) {
    if (Array.isArray(canvasData[page])) {
      canvasData[page] = canvasData[page].map((el) => {
        if (el.content && urlMap.has(el.content)) {
          replacements++;
          return { ...el, content: urlMap.get(el.content) };
        }
        return el;
      });
    }
  }
  console.log(`✨ Replaced ${replacements} references with Cloud CDN URLs.`);

  // 4. Save updated canvas data (backup original first)
  if (!fs.existsSync(backupFile)) {
    fs.copyFileSync(stateFile, backupFile);
    console.log(`📦 Created backup of original canvas data: ${backupFile}`);
  }
  fs.writeFileSync(stateFile, JSON.stringify(canvasData, null, 2));
  console.log(`💾 Updated canvas-data.json with cloud CDN URLs!`);

  // 5. Seed Redis if configured
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (redisUrl && redisToken) {
    console.log("📡 Seeding Redis with canvas state...");
    const redis = new Redis({ url: redisUrl, token: redisToken });
    for (const [page, elements] of Object.entries(canvasData)) {
      await redis.set(`canvas:${page}`, elements);
      console.log(`   - Seeded canvas:${page}`);
    }
    console.log("✅ Redis successfully seeded!");
  }

  console.log("🎉 Cloud migration completed successfully!");
}

main().catch(console.error);
