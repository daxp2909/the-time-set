/**
 * THE TIME SET — Raw API response cache layer.
 *
 * Cache-first strategy: save every raw API response to disk;
 * on re-run for the same inputs, reuse cached responses instead of refetching.
 *
 * Respects Wikimedia API rate-limiting best practices; cache prevents repeated
 * hits during development.
 *
 * DEPLOY PATCH (post-hackathon disclosure): cache-directory creation is
 * fail-soft so the pipeline also runs on read-only filesystems (e.g. Vercel);
 * caching silently degrades to "no cache" there.
 */

import fs from "fs";
import path from "path";

const CACHE_DIR = path.join(process.cwd(), ".cache", "api-responses");

/**
 * Ensure cache directory exists. Safe to call multiple times.
 * Never throws — the cache is optional (read-only filesystems like Vercel).
 */
export function ensureCacheDir(): void {
  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
  } catch {
    // Read-only filesystem (e.g. Vercel serverless): skip caching silently.
  }
}

/**
 * Generate a stable filename from cache key.
 * Example keys: "onthisday_events_07-20", "weather_Surat_1969-07-20"
 */
function cacheFilePath(key: string): string {
  ensureCacheDir();
  return path.join(CACHE_DIR, `${key}.json`);
}

/**
 * Read from cache. Returns null if not found or invalid JSON.
 */
export function readCache<T = unknown>(key: string): T | null {
  const filePath = cacheFilePath(key);
  if (!fs.existsSync(filePath)) {
    return null;
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`[cache] Failed to read ${key}:`, error);
    return null;
  }
}

/**
 * Write to cache. Creates directory if needed.
 */
export function writeCache<T = unknown>(key: string, data: T): void {
  const filePath = cacheFilePath(key);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (error) {
    console.warn(`[cache] Failed to write ${key}:`, error);
  }
}

/**
 * Check if cache entry exists without reading it.
 */
export function cacheExists(key: string): boolean {
  const filePath = cacheFilePath(key);
  return fs.existsSync(filePath);
}
