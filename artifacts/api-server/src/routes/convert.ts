import { Router, type IRouter } from "express";
import { spawn } from "child_process";
import { GetVideoInfoBody, GetVideoInfoResponse } from "@workspace/api-zod";

const router: IRouter = Router();

const YTDLP_PATH = "/home/runner/.local/bin/yt-dlp";

function isValidYouTubeUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    const validHosts = ["www.youtube.com", "youtube.com", "youtu.be", "m.youtube.com"];
    return validHosts.includes(parsed.hostname);
  } catch {
    return false;
  }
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

        ytdlp.stdout.on("data", (data) => { stdout += data.toString(); });

        ytdlp.on("close", (code) => {
          if (code !== 0) {
            reject(new Error("Failed to fetch video info. The video may be private or unavailable."));
            return;
          }
          try {
            const json = JSON.parse(stdout);
            resolve({
              title: json.title || "Unknown Title",
              duration: json.duration || 0,
              thumbnail: json.thumbnail,
              uploader: json.uploader,
            });
          } catch {
            reject(new Error("Failed to parse video info."));
          }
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

// GET so the browser can stream the file directly — no blob buffering needed
router.get("/convert/download", async (req, res): Promise<void> => {
  const url = Array.isArray(req.query.url) ? req.query.url[0] : req.query.url as string;

  if (!url) {
    res.status(400).json({ error: "Missing url query parameter" });
    return;
  }

  if (!isValidYouTubeUrl(url)) {
    res.status(400).json({ error: "Invalid YouTube URL." });
    return;
  }

  try {
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", `attachment; filename="audio.mp3"`);

    const ytdlp = spawn(YTDLP_PATH, [
      "--no-playlist",
      "-f", "bestaudio",
      "-o", "-",
      url,
    ]);

    const ffmpeg = spawn("ffmpeg", [
      "-i", "pipe:0",
      "-acodec", "libmp3lame",
      "-b:a", "192k",
      "-f", "mp3",
      "pipe:1",
    ]);

    ytdlp.stdout.pipe(ffmpeg.stdin);
    ffmpeg.stdout.pipe(res);

    ytdlp.on("error", (err) => {
      req.log.error({ err }, "yt-dlp spawn error");
      if (!res.headersSent) res.status(500).json({ error: "Failed to start download." });
    });

    ffmpeg.on("error", (err) => {
      req.log.error({ err }, "ffmpeg spawn error");
      if (!res.headersSent) res.status(500).json({ error: "Audio conversion failed." });
    });

    ytdlp.on("close", (code) => {
      if (code !== 0) req.log.warn({ code }, "yt-dlp exited with non-zero code");
    });

    ffmpeg.on("close", (code) => {
      if (code !== 0) req.log.warn({ code }, "ffmpeg exited with non-zero code");
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred";
    req.log.error({ err }, "Download failed");
    if (!res.headersSent) res.status(500).json({ error: message });
  }
});

export default router;
