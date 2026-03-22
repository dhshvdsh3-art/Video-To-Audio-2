import { useState, useRef, useEffect } from "react";
import { Link2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useVideoInfo, useDownloadMp3 } from "@/hooks/use-converter";
import { Header } from "@/components/Header";
import { VideoCard } from "@/components/VideoCard";

export default function Home() {
  const [url, setUrl] = useState("");
  const { toast } = useToast();
  const { fetchInfo, clearData, isLoading: isFetching, data: videoInfo } = useVideoInfo();
  const { download, isDownloading } = useDownloadMp3();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleFetch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url.trim()) return;

    try {
      await fetchInfo(url.trim());
    } catch (err: any) {
      toast({
        title: "Failed to fetch video",
        description: err.message || "The video may be private or unavailable.",
        variant: "destructive",
      });
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUrl(e.target.value);
    if (videoInfo) clearData();
  };

  const handleDownload = (downloadUrl: string, title: string) => {
    download(downloadUrl, title);
    toast({
      title: "Download started",
      description: "Your MP3 will begin downloading shortly.",
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 flex flex-col items-center px-4 py-16">
        {/* Title */}
        <div className="text-center mb-10 max-w-xl">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3 tracking-tight">
            YouTube to MP3 Converter
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Paste a YouTube link, fetch video info, and download as MP3.
          </p>
        </div>

        {/* Input */}
        <form
          onSubmit={handleFetch}
          className="w-full max-w-2xl flex flex-col sm:flex-row gap-2"
        >
          <div className="flex-1 flex items-center gap-2 border border-border rounded-lg px-3 bg-card focus-within:ring-1 focus-within:ring-ring transition-all">
            <Link2 className="w-4 h-4 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="https://www.youtube.com/watch?v=..."
              value={url}
              onChange={handleUrlChange}
              disabled={isFetching}
              className="flex-1 bg-transparent border-none text-foreground text-sm placeholder:text-muted-foreground focus:outline-none py-3"
            />
          </div>
          <button
            type="submit"
            disabled={isFetching || !url.trim()}
            className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            {isFetching ? (
              <>
                <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Fetching...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                Get Info
              </>
            )}
          </button>
        </form>

        {/* Result */}
        {videoInfo && !isFetching && (
          <VideoCard
            info={videoInfo}
            url={url}
            onDownload={handleDownload}
            isDownloading={isDownloading}
          />
        )}
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground border-t border-border">
        © {new Date().getFullYear()} YT to MP3 Converter
      </footer>
    </div>
  );
}
