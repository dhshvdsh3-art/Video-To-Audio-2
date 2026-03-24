import { useState, useRef, useEffect } from "react";
import { Link2, Search, Clock, User, Download, FileAudio, RefreshCw } from "lucide-react";
import { Header } from "@/components/Header";
import { PipelineFlow } from "@/components/PipelineFlow";
import { useVideoInfo, useYouTubeSearch, usePrepareConversion, type Quality, type SearchResult } from "@/hooks/use-converter";
import { formatDuration } from "@/lib/utils";

const QUALITY_OPTIONS: { value: Quality; label: string; sub: string }[] = [
  { value: "wav",     label: "Lossless WAV",  sub: "Best quality · uncompressed" },
  { value: "mp3-320", label: "High MP3",       sub: "320 kbps · great quality" },
  { value: "mp3-128", label: "Standard MP3",   sub: "128 kbps · smaller file" },
];

const RECENT_KEY = "yt_recent_searches";
function getRecent(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
function saveRecent(url: string) {
  try {
    const prev = getRecent().filter((u) => u !== url);
    localStorage.setItem(RECENT_KEY, JSON.stringify([url, ...prev].slice(0, 5)));
  } catch {}
}

export default function Home() {
  const [mode, setMode] = useState<"url" | "search">("url");
  const [url, setUrl] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [quality, setQuality] = useState<Quality>("wav");
  const [recent, setRecent] = useState<string[]>(getRecent);
  const urlInputRef = useRef<HTMLInputElement>(null);

  const { fetchInfo, clearData, isLoading: isFetching, data: videoInfo } = useVideoInfo();
  const { search, isSearching, results: searchResults, error: searchError } = useYouTubeSearch();
  const { startConversion, reset, triggerDownload, steps, isConverting, downloadToken, convError } = usePrepareConversion();

  useEffect(() => {
    if (mode === "url") urlInputRef.current?.focus();
  }, [mode]);

  const handleFetchInfo = async (targetUrl = url) => {
    if (!targetUrl.trim()) return;
    clearData();
    reset();
    try {
      await fetchInfo(targetUrl.trim());
      saveRecent(targetUrl.trim());
      setRecent(getRecent());
    } catch (err: any) {
      alert(err.message || "Failed to fetch video info.");
    }
  };

  const handleSearchSelect = (result: SearchResult) => {
    const ytUrl = `https://www.youtube.com/watch?v=${result.videoId}`;
    setUrl(ytUrl);
    setMode("url");
    clearData();
    reset();
    setTimeout(() => handleFetchInfo(ytUrl), 100);
  };

  const handleConvert = async () => {
    if (!videoInfo || !url) return;
    await startConversion(url, videoInfo.title, quality);
  };

  const handleReset = () => {
    setUrl("");
    clearData();
    reset();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      <main className="flex-1 flex flex-col items-center px-4 py-10 max-w-2xl mx-auto w-full">
        {/* Title */}
        <div className="text-center mb-8 w-full">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground mb-2 tracking-tight">
            YouTube to Audio Converter
          </h1>
          <p className="text-muted-foreground text-sm">
            Paste a URL or search YouTube, choose quality, and download.
          </p>
        </div>

        {/* Mode tabs */}
        <div className="flex w-full max-w-md border border-border rounded-xl overflow-hidden mb-6 bg-card">
          {(["url", "search"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2.5 text-sm font-semibold transition-colors ${
                mode === m ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {m === "url" ? "📎 Paste URL" : "🔍 Search YouTube"}
            </button>
          ))}
        </div>

        {/* URL mode */}
        {mode === "url" && (
          <form
            onSubmit={(e) => { e.preventDefault(); handleFetchInfo(); }}
            className="w-full flex flex-col sm:flex-row gap-2"
          >
            <div className="flex-1 flex items-center gap-2 border border-border rounded-lg px-3 bg-card focus-within:ring-1 focus-within:ring-ring transition-all">
              <Link2 className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                ref={urlInputRef}
                type="text"
                placeholder="https://www.youtube.com/watch?v=..."
                value={url}
                onChange={(e) => { setUrl(e.target.value); if (videoInfo) { clearData(); reset(); } }}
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
                <><svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Fetching...</>
              ) : (
                <><Search className="w-4 h-4" />Get Info</>
              )}
            </button>
          </form>
        )}

        {/* Recent searches */}
        {mode === "url" && !videoInfo && recent.length > 0 && (
          <div className="w-full mt-3">
            <p className="text-xs text-muted-foreground mb-1.5 font-medium">Recent</p>
            <div className="flex flex-col gap-1">
              {recent.map((r) => (
                <button
                  key={r}
                  onClick={() => { setUrl(r); handleFetchInfo(r); }}
                  className="text-left text-xs text-muted-foreground hover:text-foreground truncate px-2 py-1 rounded hover:bg-muted transition-colors"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search mode */}
        {mode === "search" && (
          <div className="w-full">
            <div className="flex items-center gap-2 border border-border rounded-lg px-3 bg-card focus-within:ring-1 focus-within:ring-ring transition-all mb-4">
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                type="text"
                placeholder="Search YouTube videos..."
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); search(e.target.value); }}
                className="flex-1 bg-transparent border-none text-foreground text-sm placeholder:text-muted-foreground focus:outline-none py-3"
                autoFocus
              />
              {isSearching && <svg className="animate-spin w-4 h-4 text-muted-foreground shrink-0" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>}
            </div>

            {searchError && <p className="text-sm text-red-500 mb-4">{searchError}</p>}

            {searchResults.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {searchResults.map((r) => (
                  <button
                    key={r.videoId}
                    onClick={() => handleSearchSelect(r)}
                    className="flex gap-3 text-left border border-border rounded-xl p-3 bg-card hover:border-foreground transition-all group"
                  >
                    <img
                      src={r.thumbnail}
                      alt={r.title}
                      className="w-24 h-16 object-cover rounded-lg shrink-0 bg-muted"
                    />
                    <div className="min-w-0 flex flex-col justify-between">
                      <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug group-hover:underline">{r.title}</p>
                      <p className="text-xs text-muted-foreground truncate mt-1">{r.channel}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Video info card */}
        {videoInfo && !isFetching && steps.length === 0 && (
          <div className="w-full mt-6 border border-border rounded-xl overflow-hidden flex flex-col sm:flex-row bg-card">
            <div className="w-full sm:w-44 shrink-0 aspect-video sm:aspect-auto bg-muted">
              {videoInfo.thumbnail
                ? <img src={videoInfo.thumbnail} alt={videoInfo.title} className="w-full h-full object-cover" />
                : <div className="w-full h-full flex items-center justify-center"><FileAudio className="w-10 h-10 text-muted-foreground" /></div>
              }
            </div>
            <div className="p-5 flex flex-col justify-between flex-1 min-w-0">
              <div>
                <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">Video Found</p>
                <h3 className="text-base font-semibold text-foreground leading-snug line-clamp-2 mb-3">{videoInfo.title}</h3>
                <div className="flex flex-wrap gap-3 text-sm text-muted-foreground mb-4">
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{formatDuration(videoInfo.duration)}</span>
                  {videoInfo.uploader && <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" />{videoInfo.uploader}</span>}
                </div>

                {/* Quality selector */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Audio Quality</p>
                  <div className="flex flex-col gap-2">
                    {QUALITY_OPTIONS.map((q) => (
                      <label key={q.value} className={`flex items-center gap-3 border rounded-lg px-3 py-2 cursor-pointer transition-all ${quality === q.value ? "border-foreground bg-foreground/5" : "border-border hover:border-foreground/40"}`}>
                        <input type="radio" name="quality" value={q.value} checked={quality === q.value} onChange={() => setQuality(q.value)} className="accent-black" />
                        <div>
                          <p className="text-sm font-semibold text-foreground">{q.label}</p>
                          <p className="text-xs text-muted-foreground">{q.sub}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={handleConvert}
                className="mt-4 w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 transition-colors"
              >
                <Download className="w-4 h-4" />
                Convert & Download
              </button>
            </div>
          </div>
        )}

        {/* Pipeline flow */}
        {steps.length > 0 && (
          <>
            <PipelineFlow steps={steps} />

            {/* Error */}
            {convError && (
              <div className="mt-4 w-full max-w-md p-4 border border-red-200 rounded-xl bg-red-50 text-red-600 text-sm">
                {convError}
                <button onClick={() => { reset(); }} className="block mt-2 text-xs underline">Try again</button>
              </div>
            )}

            {/* Download ready */}
            {downloadToken && !isConverting && !convError && (
              <div className="mt-6 w-full max-w-md text-center">
                <p className="text-sm text-muted-foreground mb-3">Your audio is ready! Click below to download.</p>
                <div className="flex gap-3 justify-center">
                  <button
                    onClick={triggerDownload}
                    className="flex items-center gap-2 px-6 py-3 rounded-xl bg-foreground text-background text-sm font-bold hover:bg-foreground/90 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download {quality === "wav" ? "WAV" : "MP3"}
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl border border-border text-sm font-semibold hover:bg-muted transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Convert Another
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="py-5 text-center text-xs text-muted-foreground border-t border-border">
        © {new Date().getFullYear()} YT Converter · Fast, free, and private
      </footer>
    </div>
  );
}
