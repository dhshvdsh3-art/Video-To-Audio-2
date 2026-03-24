import { useState, useRef, useCallback } from "react";
import type { VideoInfo } from "@workspace/api-client-react";

const YT_API_KEY = "AIzaSyDICylgVpkOArR0hEjhU2ZNWQ_IsTDS7L4";

export type Quality = "wav" | "mp3-128" | "mp3-320";

export interface SearchResult {
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

export type PipelineStep = {
  id: number;
  label: string;
  detail: string;
  status: "pending" | "active" | "done" | "error";
};

const PIPELINE: Omit<PipelineStep, "status">[] = [
  { id: 1, label: "User URL received",        detail: "Validating YouTube link" },
  { id: 2, label: "Backend API",              detail: "Connecting to conversion service" },
  { id: 3, label: "yt-dlp",                  detail: "Extracting audio stream" },
  { id: 4, label: "FFmpeg",                   detail: "Converting to WAV / MP3" },
  { id: 5, label: "Temporary file created",   detail: "Writing output file" },
  { id: 6, label: "Download link generated",  detail: "Ready to download" },
];

export function makePipeline(): PipelineStep[] {
  return PIPELINE.map((s, i) => ({ ...s, status: i === 0 ? "active" : "pending" }));
}

export function useVideoInfo() {
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState<VideoInfo | null>(null);

  const fetchInfo = async (url: string) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/convert/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to fetch video info");
      }
      const info: VideoInfo = await res.json();
      setData(info);
      return info;
    } finally {
      setIsLoading(false);
    }
  };

  const clearData = () => setData(null);

  return { fetchInfo, clearData, isLoading, data };
}

export function useYouTubeSearch() {
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback((query: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) { setResults([]); return; }

    debounceRef.current = setTimeout(async () => {
      setIsSearching(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          part: "snippet",
          q: query,
          type: "video",
          maxResults: "6",
          key: YT_API_KEY,
        });
        const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        setResults(
          (data.items || []).map((item: any) => ({
            videoId: item.id.videoId,
            title: item.snippet.title,
            channel: item.snippet.channelTitle,
            thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
          }))
        );
      } catch {
        setError("Search unavailable. Please paste a YouTube URL instead.");
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 400);
  }, []);

  return { search, isSearching, results, error };
}

export function usePrepareConversion() {
  const [steps, setSteps] = useState<PipelineStep[]>([]);
  const [isConverting, setIsConverting] = useState(false);
  const [downloadToken, setDownloadToken] = useState<string | null>(null);
  const [downloadFilename, setDownloadFilename] = useState<string>("");
  const [convError, setConvError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const advanceSteps = (currentSteps: PipelineStep[], targetIdx: number): PipelineStep[] => {
    return currentSteps.map((s, i) => {
      if (i < targetIdx) return { ...s, status: "done" };
      if (i === targetIdx) return { ...s, status: "active" };
      return { ...s, status: "pending" };
    });
  };

  const startConversion = async (url: string, title: string, quality: Quality) => {
    setDownloadToken(null);
    setConvError(null);
    setIsConverting(true);

    const initial = makePipeline();
    setSteps(initial);

    let stepIdx = 0;
    const tick = () => {
      stepIdx = Math.min(stepIdx + 1, 4);
      setSteps((prev) => advanceSteps(prev, stepIdx));
      if (stepIdx < 4) timerRef.current = setTimeout(tick, 1800);
    };
    timerRef.current = setTimeout(tick, 900);

    try {
      const res = await fetch("/api/convert/prepare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, quality, title }),
      });

      if (timerRef.current) clearTimeout(timerRef.current);

      if (!res.ok) {
        const err = await res.json();
        setSteps((prev) => prev.map((s, i) => i === stepIdx ? { ...s, status: "error" } : s));
        throw new Error(err.error || "Conversion failed");
      }

      const data = await res.json();

      setSteps((prev) => prev.map((s) => ({ ...s, status: "done" })));
      setDownloadToken(data.token);
      setDownloadFilename(data.filename);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Conversion failed";
      setConvError(msg);
      setSteps((prev) => prev.map((s) => s.status === "active" ? { ...s, status: "error" } : s));
    } finally {
      setIsConverting(false);
    }
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSteps([]);
    setDownloadToken(null);
    setConvError(null);
    setIsConverting(false);
  };

  const triggerDownload = () => {
    if (!downloadToken) return;
    const a = document.createElement("a");
    a.href = `/api/convert/file/${downloadToken}`;
    a.download = downloadFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return { startConversion, reset, triggerDownload, steps, isConverting, downloadToken, downloadFilename, convError };
}
