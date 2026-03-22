import { Router, type IRouter } from "express";
import { spawn } from "child_process";
import ytdl from "@distube/ytdl-core";
import { GetVideoInfoBody, GetVideoInfoResponse, ConvertToMp3Body } from "@workspace/api-zod";

const router: IRouter = Router();

function isValidYouTubeUrl(url: string): boolean {
  return ytdl.validateURL(url);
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
    const info = await ytdl.getInfo(url);
    const details = info.videoDetails;

    const responseData = {
      title: details.title,
      duration: parseInt(details.lengthSeconds, 10),
      thumbnail: details.thumbnails?.[details.thumbnails.length - 1]?.url,
      uploader: details.author?.name,
    };

    res.json(GetVideoInfoResponse.parse(responseData));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch video info";
    req.log.warn({ err }, "Video info fetch failed");

    if (message.includes("private") || message.includes("unavailable")) {
      res.status(400).json({ error: "This video is private or unavailable." });
    } else {
      res.status(400).json({ error: "Failed to fetch video info. The video may be unavailable or restricted." });
    }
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
    const info = await ytdl.getInfo(url);
    const title = info.videoDetails.title;
    const safeTitle = title.replace(/[^\w\s\-]/g, "").trim().slice(0, 100) || "audio";

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Content-Disposition", `attachment; filename="${safeTitle}.mp3"`);

    const audioStream = ytdl(url, {
      filter: "audioonly",
      quality: "highestaudio",
    });

    const ffmpeg = spawn("ffmpeg", [
      "-i", "pipe:0",
      "-acodec", "libmp3lame",
      "-b:a", "192k",
      "-f", "mp3",
      "pipe:1",
    ]);

    audioStream.pipe(ffmpeg.stdin);
    ffmpeg.stdout.pipe(res);

    ffmpeg.stderr.on("data", (data) => {
      req.log.debug({ msg: data.toString() }, "ffmpeg stderr");
    });

    audioStream.on("error", (err) => {
      req.log.error({ err }, "ytdl audio stream error");
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to stream audio." });
      }
    });

    ffmpeg.on("error", (err) => {
      req.log.error({ err }, "ffmpeg spawn error");
      if (!res.headersSent) {
        res.status(500).json({ error: "Audio conversion failed." });
      }
    });

    ffmpeg.on("close", (code) => {
      if (code !== 0) {
        req.log.warn({ code }, "ffmpeg exited with non-zero code");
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
