import fs from "node:fs/promises";
import path from "node:path";

/**
 * Loads the 128x128 real PNG BurnAudit logo mark as a base64 data URI for next/og.
 * Falls back to fetching the deployed PNG with a short timeout, then returns null
 * so callers can render a minimal geometric mark without ever crashing with HTTP 500.
 */
export async function getOgLogoDataUri(): Promise<string | null> {
  const localPath = path.join(process.cwd(), "public", "burnaudit-logo-og.png");
  try {
    const buffer = await fs.readFile(localPath);
    if (buffer.byteLength > 0) {
      return `data:image/png;base64,${buffer.toString("base64")}`;
    }
  } catch (err) {
    console.error(
      "[ogLogo] Local logo read failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://burnaudit.vercel.app"
  ).replace(/\/+$/, "");

  try {
    const response = await fetch(`${baseUrl}/burnaudit-logo-og.png`, {
      signal: AbortSignal.timeout(1500),
    });
    if (response.ok) {
      const arrayBuffer = await response.arrayBuffer();
      if (arrayBuffer.byteLength > 0) {
        const b64 = Buffer.from(arrayBuffer).toString("base64");
        return `data:image/png;base64,${b64}`;
      }
    }
  } catch (err) {
    console.error(
      "[ogLogo] Fallback logo fetch failed:",
      err instanceof Error ? err.message : "Unknown error"
    );
  }

  return null;
}
