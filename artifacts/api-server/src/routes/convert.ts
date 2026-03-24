import { Router, type IRouter } from "express";
import { spawn } from "child_process";
import { createWriteStream, createReadStream, unlink, existsSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { randomUUID } from "crypto";
import { GetVideoInfoBody, GetVideoInfoResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const YTDLP_PATH = "/home/runner/.local/bin/yt-dlp";

type TempEntry = { path: string; filename: string; mimeType: string; createdAt: number };
const tempFiles = new Map<string, TempEntry>();

setInterval(() => {
  const now = Date.now();
  for (const [token, entry] of tempFiles.entries()) {
    if (now - entry.createdAt > 15 * 60 * 1000) {
      try { if (existsSync(entry.path)) unlink(entry.path, () => {}); } catch {}
      tempFiles.delete(token);
    }
  }
}, 5 * 60 * 1000);

function isValidYouTubeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ["www.youtube.com", "youtube.com", "youtu.be", "m.youtube.com"].includes(parsed.hostname);
  } catch {
    return false;
  }
}

type Quality = "wav" | "mp3-128" | "mp3-320";

function getFFmpegArgs(quality: Quality): string[] {
  switch (quality) {
    case "mp3-128": return ["-acodec", "libmp3lame", "-b:a", "128k", "-f", "mp3"];
    case "mp3-320": return ["-acodec", "libmp3lame", "-b:a", "320k", "-f", "mp3"];
    case "wav":
    default:        return ["-acodec", "pcm_s16le", "-ar", "44100", "-ac", "2", "-f", "wav"];
  }
}

function getFileInfo(quality: Quality): { ext: string; mimeType: string } {
  if (quality.startsWith("mp3")) return { ext: "mp3", mimeType: "audio/mpeg" };
  return { ext: "wav", mimeType: "audio/wav" };
}

router.post("/convert/info", async (req, res): Promise<void> => {
  const parsed = GetVideoInfoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url } = parsed.data;
  if (!isValidYouTubeUrl(url)) {
    res.status(400).json({ error: "Invalid YouTube URL. Please provide a valid YouTube video link." });
    return;
  }

  try {
    const info = await new Promise<{ title: string; duration: number; thumbnail?: string; uploader?: string }>(
      (resolve, reject) => {
        const ytdlp = spawn(YTDLP_PATH, ["--dump-json", "--no-playlist", url]);
        let stdout = "";
        ytdlp.stdout.on("data", (d) => { stdout += d.toString(); });
        ytdlp.on("close", (code) => {
          if (code !== 0) { reject(new Error("Failed to fetch video info. The video may be private or unavailable.")); return; }
          try {
            const json = JSON.parse(stdout);
            resolve({ title: json.title || "Unknown Title", duration: json.duration || 0, thumbnail: json.thumbnail, uploader: json.uploader });
          } catch { reject(new Error("Failed to parse video info.")); }
        });
        ytdlp.on("error", () => reject(new Error("Conversion tool not available.")));
      }
    );
    res.json(GetVideoInfoResponse.parse(info));
  } catch (err) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred";
    req.log.warn({ err }, "Video info fetch failed");
    res.status(400).json({ error: message });
  }
});

router.post("/convert/prepare", async (req, res): Promise<void> => {
  const { url, quality: rawQuality, title: rawTitle } = req.body || {};
  if (!url || typeof url !== "string") {
    res.status(400).json({ error: "Missing url" });
    return;
  }
  const validQualities: Quality[] = ["wav", "mp3-128", "mp3-320"];
  const quality: Quality = validQualities.includes(rawQuality) ? rawQuality : "wav";
  const title: string = typeof rawTitle === "string" ? rawTitle : "audio";
  if (!isValidYouTubeUrl(url)) {
    res.status(400).json({ error: "Invalid YouTube URL." });
    return;
  }

  const { ext, mimeType } = getFileInfo(quality);
  const token = randomUUID();
  const safeTitle = (title || "audio").replace(/[^a-z0-9\s\-]/gi, "").trim() || "audio";
  const filename = `${safeTitle}.${ext}`;
  const tmpPath = join(tmpdir(), `ytconv-${token}.${ext}`);

  try {
    await new Promise<void>((resolve, reject) => {
      const ytdlp = spawn(YTDLP_PATH, ["--no-playlist", "-f", "bestaudio", "-o", "-", url]);
      const ffmpeg = spawn("ffmpeg", ["-i", "pipe:0", ...getFFmpegArgs(quality), "pipe:1"]);
      const outStream = createWriteStream(tmpPath);

      ytdlp.stdout.pipe(ffmpeg.stdin);
      ffmpeg.stdout.pipe(outStream);

      let ytdlpError = false;
      let ffmpegError = false;

      ytdlp.on("error", (err) => { ytdlpError = true; reject(new Error("yt-dlp failed: " + err.message)); });
      ffmpeg.on("error", (err) => { ffmpegError = true; reject(new Error("FFmpeg failed: " + err.message)); });

      ytdlp.on("close", (code) => {
        if (code !== 0 && !ytdlpError) req.log.warn({ code }, "yt-dlp exited non-zero");
      });

      ffmpeg.on("close", (code) => {
        if (ffmpegError) return;
        if (code !== 0) { reject(new Error("Audio conversion failed.")); return; }
        outStream.end();
      });

      outStream.on("finish", () => resolve());
      outStream.on("error", (err) => reject(err));
    });

    tempFiles.set(token, { path: tmpPath, filename, mimeType, createdAt: Date.now() });
    res.json({ token, filename, format: ext });
  } catch (err) {
    try { if (existsSync(tmpPath)) unlink(tmpPath, () => {}); } catch {}
    const message = err instanceof Error ? err.message : "Conversion failed";
    req.log.error({ err }, "Prepare failed");
    res.status(500).json({ error: message });
  }
});

router.get("/convert/file/:token", (req, res): void => {
  const { token } = req.params;
  const entry = tempFiles.get(token);

  if (!entry || !existsSync(entry.path)) {
    res.status(404).json({ error: "File not found or expired. Please convert again." });
    return;
  }

  res.setHeader("Content-Type", entry.mimeType);
  res.setHeader("Content-Disposition", `attachment; filename="${entry.filename}"`);

  const stream = createReadStream(entry.path);
  stream.pipe(res);

  stream.on("end", () => {
    tempFiles.delete(token);
    try { unlink(entry.path, () => {}); } catch {}
  });

  stream.on("error", (err) => {
    req.log.error({ err }, "File stream error");
    if (!res.headersSent) res.status(500).json({ error: "Failed to stream file." });
  });
});

export default router;
