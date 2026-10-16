import fs from "fs";
import path from "path";
import { list, head } from "@vercel/blob";
import { Redis } from "@upstash/redis";

/**
 * Extraction Script:
 * Extracts data uploaded during site usage (from Vercel Blob and Redis/KV)
 * and updates canvas-data.json before deploying/pushing to production.
 *
 * Usage:
 *   node --env-file=.env.local scripts/extract-data.mjs
 *   or: npm run extract
 */

async function main() {
  const stateFile = path.join(process.cwd(), "canvas-data.json");
  const backupFile = path.join(process.cwd(), "canvas-data.json.bak");

  console.log("🔍 [1/3] Reading local canvas-data.json...");
  let canvasData = {};
  if (fs.existsSync(stateFile)) {
    try {
      canvasData = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
    } catch (e) {
      console.warn("⚠️ Could not parse existing canvas-data.json, starting fresh:", e.message);
    }
  }

  // 1. Check Redis / KV if configured
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (redisUrl && redisToken) {
    console.log("📡 [2/3] Checking Redis/KV for latest remote canvas states...");
    try {
      const redis = new Redis({ url: redisUrl, token: redisToken });
      const pages = ["sinphony", "spectacle", "grim"];
      for (const p of pages) {
        const remoteElements = await redis.get(`canvas:${p}`);
        if (Array.isArray(remoteElements) && remoteElements.length > 0) {
          canvasData[p] = remoteElements;
          console.log(`   ✅ Synced ${remoteElements.length} elements for page: "${p}" from Redis.`);
        }
      }
    } catch (err) {
      console.warn("   ⚠️ Redis read failed:", err.message);
    }
  } else {
    console.log("ℹ️ [2/3] Redis not configured, checking Vercel Blob uploads...");
  }

  // 2. Check Vercel Blob for recent uploads
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    console.log("☁️ [3/3] Inspecting Vercel Blob storage for uploads made on the site...");
    try {
      const knownUrls = new Set();
      for (const page of Object.values(canvasData)) {
        if (Array.isArray(page)) {
          for (const el of page) {
            if (el.content) knownUrls.add(el.content);
            if (el.cover) knownUrls.add(el.cover);
          }
        }
      }

      let allBlobs = [];
      let cursor;
      do {
        const res = await list({ token: blobToken, cursor });
        allBlobs.push(...res.blobs);
        cursor = res.cursor;
      } while (cursor);

      // Sort chronological ascending
      allBlobs.sort((a, b) => new Date(a.uploadedAt) - new Date(b.uploadedAt));

      const unmappedBlobs = allBlobs.filter((b) => !knownUrls.has(b.url));
      console.log(`   Found ${allBlobs.length} total blobs, ${unmappedBlobs.length} unmapped in canvas-data.`);

      if (unmappedBlobs.length > 0) {
        if (!Array.isArray(canvasData.sinphony)) canvasData.sinphony = [];

        // Check for recent audio uploads and covers
        const audios = [];
        const images = [];

        for (const b of unmappedBlobs) {
          const ext = path.extname(b.pathname).toLowerCase();
          if ([".mp3", ".wav", ".m4a", ".ogg", ".aac", ".flac"].includes(ext)) {
            audios.push(b);
          } else if ([".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext)) {
            images.push(b);
          }
        }

        let addedCount = 0;
        for (const audioBlob of audios) {
          // See if an image was uploaded right after this audio within 2 minutes (likely its cover)
          const audioTime = new Date(audioBlob.uploadedAt).getTime();
          const coverIdx = images.findIndex((img) => {
            const imgTime = new Date(img.uploadedAt).getTime();
            return imgTime >= audioTime && imgTime - audioTime < 180000;
          });

          let coverUrl = undefined;
          if (coverIdx !== -1) {
            coverUrl = images[coverIdx].url;
            images.splice(coverIdx, 1);
          }

          // Generate friendly name from filename or id
          const filename = path.basename(audioBlob.pathname);
          const name = filename.replace(/^[a-f0-9-]+(?=\.)/, "track").replace(/\.[^.]+$/, "");

          const id = path.basename(audioBlob.pathname, path.extname(audioBlob.pathname));
          const maxZ = Math.max(...canvasData.sinphony.map((e) => e.z || 1), 0);

          canvasData.sinphony.push({
            id,
            type: "audio",
            x: 200 + (canvasData.sinphony.length % 3) * 220,
            y: 350 + Math.floor(canvasData.sinphony.length / 3) * 150,
            z: maxZ + 1,
            content: audioBlob.url,
            name: name || "audio track",
            ...(coverUrl ? { cover: coverUrl } : {}),
          });

          addedCount++;
          console.log(`   🎵 Extracted audio track: ${audioBlob.pathname} ${coverUrl ? "(with cover)" : ""}`);
        }

        console.log(`   ✨ Extracted and added ${addedCount} uploaded track(s) into sinphony.`);
      }
    } catch (err) {
      console.warn("   ⚠️ Vercel Blob inspection failed:", err.message);
    }
  }

  // 3. Backup and save
  fs.writeFileSync(backupFile, fs.readFileSync(stateFile, "utf-8"));
  fs.writeFileSync(stateFile, JSON.stringify(canvasData, null, 2));
  console.log(`💾 Successfully updated ${stateFile} (backup saved to ${backupFile})!`);
}

main().catch(console.error);
