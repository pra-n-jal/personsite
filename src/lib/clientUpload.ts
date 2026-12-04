import { upload as blobClientUpload } from "@vercel/blob/client";

function getAuthHeader(): Record<string, string> {
  return {
    Authorization: `Bearer ${localStorage.getItem("adminKey") || ""}`,
  };
}

/**
 * Uploads media directly to Vercel Blob via client token (bypassing the 4.5 MB
 * serverless function body limit), falling back to /api/upload for local dev.
 */
export async function uploadMediaFile(file: File): Promise<{ url: string; name: string }> {
  const safeName = file.name || `paste-${Date.now()}.bin`;

  try {
    const blob = await blobClientUpload(`uploads/${safeName}`, file, {
      access: "public",
      handleUploadUrl: "/api/upload/token",
      headers: getAuthHeader(),
      multipart: file.size > 4 * 1024 * 1024,
    });
    return { url: blob.url, name: safeName };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Unauthorized") || msg.includes("401")) {
      throw new Error("Unauthorized (401): check admin password.");
    }
    // Fall back to /api/upload when Blob client upload is unavailable (e.g. local disk dev)
    const d = new FormData();
    d.append("file", file);
    const r = await fetch("/api/upload", {
      method: "POST",
      body: d,
      headers: getAuthHeader(),
    });
    if (!r.ok) {
      const json = await r.json().catch(() => ({}));
      throw new Error(
        r.status === 413
          ? "File exceeds 4.5 MB serverless limit and Blob client upload failed."
          : json.error || `Upload failed (${r.status})`
      );
    }
    const json = await r.json();
    if (!json.url) throw new Error("Upload did not return a URL.");
    return { url: json.url, name: json.name || safeName };
  }
}
