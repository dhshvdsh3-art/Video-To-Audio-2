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
  const [error, setError] = useState<string | null>(null);

  const download = async (url: string, title: string) => {
    setIsDownloading(true);
    setError(null);
    try {
      const res = await fetch("/api/convert/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      
      if (!res.ok) {
        let errMsg = "Failed to download video";
        try {
          const errText = await res.text();
          const errJson = JSON.parse(errText);
          errMsg = errJson.error || errMsg;
        } catch (e) {
          // Ignore parsing errors and fallback to default message
        }
        throw new Error(errMsg);
      }
      
      // Handle the binary audio/mpeg stream
      const blob = await res.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      
      a.href = downloadUrl;
      // Sanitize title for filename
      const safeTitle = title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'audio';
      a.download = `${safeTitle}.mp3`;
      
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);
      
    } catch (err: any) {
      setError(err.message || "An error occurred during download.");
      throw err;
    } finally {
      setIsDownloading(false);
    }
  };

  return { download, isDownloading, error };
}
