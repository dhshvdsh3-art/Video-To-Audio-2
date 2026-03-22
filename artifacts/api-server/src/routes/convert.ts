import { Router, type IRouter } from "express";
import { spawn } from "child_process";
import { GetVideoInfoBody, GetVideoInfoResponse, ConvertToMp3Body } from "@workspace/api-zod";

const router: IRouter = Router();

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
        const ytdlp = spawn("yt-dlp", [
          "--dump-json",
          "--no-playlist",
          url,
        ]);

        let stdout = "";
        let stderr = "";

        ytdlp.stdout.on("data", (data) => {
          stdout += data.toString();
        });

        ytdlp.stderr.on("data", (data) => {
          stderr += data.toString();
        });

        ytdlp.on("close", (code) => {
          if (code !== 0) {
            req.log.error({ stderr, code }, "yt-dlp info failed");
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

        ytdlp.on("error", (err) => {
          req.log.error({ err }, "yt-dlp spawn error");
          reject(new Error("Conversion tool not available."));
        });
      }
    );

    res.json(GetVideoInfoResponse.parse(info));
  } catch (err) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred";
    req.log.warn({ err }, "Video info fetch failed");
    res.status(400).json({ error: message });
  }
});

router.post("/convert/download", async (req, res): Promise<void> => {
  const parsed = ConvertToMp3Body.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { url } = parsed.data;

  if (!isValidYouTubeUrl(url)) {
    res.status(400).json({ error: "Invalid YouTube URL." });
    return;
  }

  try {
    const titleInfo = await new Promise<string>((resolve) => {
      const ytdlp = spawn("yt-dlp", ["--dump-json", "--no-playlist", url]);
      let stdout = "";
      ytdlp.stdout.on("data", (d) => (stdout += d.toString()));
      ytdlp.on("close", () => {
        try {
          const json = JSON.parse(stdout);
          resolve(json.title || "audio");
        } catch {
          resolve("audio");
        }
      });
      ytdlp.on("error", () => resolve("audio"));
    });

    const safeTitle = titleInfo.replace(/[^a-zA-Z0-9\s\-_]/g, "").trim().slice(0, 100) || "audio";

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", `attachment; filename="${safeTitle}.mp3"`);

    const ytdlp = spawn("yt-dlp", [
      "--no-playlist",
      "-f", "bestaudio",
      "--extract-audio",
      "--audio-format", "mp3",
      "--audio-quality", "192K",
      "-o", "-",
      url,
    ]);

    ytdlp.stdout.pipe(res);

    ytdlp.stderr.on("data", (data) => {
      req.log.debug({ msg: data.toString() }, "yt-dlp download stderr");
    });

    ytdlp.on("error", (err) => {
      req.log.error({ err }, "yt-dlp download spawn error");
      if (!res.headersSent) {
        res.status(500).json({ error: "Conversion tool not available." });
      }
    });

    ytdlp.on("close", (code) => {
      if (code !== 0) {
        req.log.warn({ code }, "yt-dlp download exited with non-zero code");
      }
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred";
    req.log.error({ err }, "Download failed");
    if (!res.headersSent) {
      res.status(500).json({ error: message });
    }
  }
});

export default router;
