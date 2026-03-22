import { useState } from "react";
import type { VideoInfo } from "@workspace/api-client-react";

export function useVideoInfo() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<VideoInfo | null>(null);

  const fetchInfo = async (url: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/convert/info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to fetch video info");
      }
      const info: VideoInfo = await res.json();
      setData(info);
      return info;
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      setData(null);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const clearData = () => {
    setData(null);
    setError(null);
  };

  return { fetchInfo, clearData, isLoading, error, data };
}

export function useDownloadMp3() {
  const [isDownloading, setIsDownloading] = useState(false);

  // Uses a GET endpoint so the browser streams the file directly — no blob buffering
  const download = (url: string, title: string) => {
    setIsDownloading(true);
    const safeTitle = title.replace(/[^a-z0-9\s\-]/gi, "").trim() || "audio";
    const params = new URLSearchParams({ url });
    const a = document.createElement("a");
    a.href = `/api/convert/download?${params.toString()}`;
    a.download = `${safeTitle}.mp3`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Give a moment for download to initiate then reset state
    setTimeout(() => setIsDownloading(false), 3000);
  };

  return { download, isDownloading };
}
