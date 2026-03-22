import { useState, useRef, useEffect } from "react";
import { Link2, Search, Zap, Shield, Sparkles } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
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

  // Auto-focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleFetch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!url.trim()) {
      toast({
        title: "URL is required",
        description: "Please paste a valid YouTube video URL.",
        variant: "destructive",
      });
      return;
    }
    
    // Basic youtube url validation
    const ytRegex = /^(https?:\/\/)?(www\.youtube\.com|youtu\.?be)\/.+$/;
    if (!ytRegex.test(url)) {
      toast({
        title: "Invalid URL",
        description: "That doesn't look like a valid YouTube URL.",
        variant: "destructive",
      });
      return;
    }

    try {
      await fetchInfo(url);
    } catch (err: any) {
      toast({
        title: "Conversion Failed",
        description: err.message || "Could not fetch video info. It might be private or unavailable.",
        variant: "destructive",
      });
    }
  };

  const handleDownload = async (downloadUrl: string, title: string) => {
    try {
      await download(downloadUrl, title);
      toast({
        title: "Download Started",
        description: "Your MP3 file is being processed and will download shortly.",
      });
    } catch (err: any) {
      toast({
        title: "Download Error",
        description: err.message || "Failed to process the download. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUrl(e.target.value);
    if (videoInfo) clearData(); // Clear previous result when they type a new one
  };

  return (
    <div className="relative min-h-screen bg-background flex flex-col">
      {/* Background Image & Effects */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <img 
          src={`${import.meta.env.BASE_URL}images/bg-abstract.png`} 
          alt="" 
          className="w-full h-full object-cover opacity-20 object-top mix-blend-screen"
        />
        <div className="absolute top-0 inset-x-0 h-64 bg-gradient-to-b from-background to-transparent" />
        <div className="absolute bottom-0 inset-x-0 h-64 bg-gradient-to-t from-background to-transparent" />
      </div>

      <Header className="z-20" />

      <main className="flex-1 flex flex-col items-center justify-center w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-24 z-10 relative">
        
        {/* Hero Text */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center max-w-3xl mx-auto mb-12"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm font-medium text-white mb-6 backdrop-blur-sm">
            <Sparkles className="w-4 h-4 text-primary" />
            <span>High-Fidelity Audio Extraction</span>
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-display font-extrabold tracking-tight text-white mb-6">
            Convert YouTube to <br className="hidden md:block" />
            <span className="text-gradient-primary">Studio MP3</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-medium">
            Extract crystal clear audio from any YouTube video instantly. 
            No limits, no registration, lightning fast.
          </p>
        </motion.div>

        {/* Input Area */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
          className="w-full max-w-3xl mx-auto relative group"
        >
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/30 via-red-500/30 to-primary/30 rounded-[2rem] blur-xl opacity-20 group-hover:opacity-40 transition duration-500" />
          
          <form 
            onSubmit={handleFetch}
            className="relative glass-panel rounded-2xl md:rounded-full p-2 pl-4 md:pl-6 flex flex-col md:flex-row items-center gap-2 md:gap-0 focus-within:ring-2 focus-within:ring-primary/50 transition-all duration-300"
          >
            <div className="flex-1 flex items-center gap-3 w-full">
              <Link2 className="w-6 h-6 text-muted-foreground hidden sm:block" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Paste YouTube video link here..."
                value={url}
                onChange={handleUrlChange}
                className="w-full bg-transparent border-none text-white text-lg md:text-xl placeholder:text-white/30 focus:outline-none focus:ring-0 py-4"
                disabled={isFetching || isDownloading}
              />
            </div>
            <button
              type="submit"
              disabled={isFetching || isDownloading || !url.trim()}
              className="w-full md:w-auto px-8 py-4 md:py-3.5 rounded-xl md:rounded-full font-bold flex items-center justify-center gap-2 bg-white text-background hover:bg-gray-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all duration-200 whitespace-nowrap"
            >
              {isFetching ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-background" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Analyze Video
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Results Area */}
        <div className="w-full min-h-[400px]">
          <AnimatePresence mode="wait">
            {videoInfo && !isFetching && (
              <VideoCard 
                key="result"
                info={videoInfo} 
                url={url} 
                onDownload={handleDownload}
                isDownloading={isDownloading}
              />
            )}
            
            {!videoInfo && !isFetching && (
              <motion.div 
                key="features"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="mt-20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
              >
                <div className="flex flex-col items-center text-center p-6">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-primary">
                    <Zap className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 font-display">Lightning Fast</h3>
                  <p className="text-muted-foreground text-sm">Servers process and convert your video to MP3 in milliseconds, ensuring no wait times.</p>
                </div>
                
                <div className="flex flex-col items-center text-center p-6">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-primary">
                    <Shield className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 font-display">Secure & Private</h3>
                  <p className="text-muted-foreground text-sm">We don't track your downloads. Your data is secure and completely private at all times.</p>
                </div>

                <div className="flex flex-col items-center text-center p-6 sm:col-span-2 md:col-span-1">
                  <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-primary">
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-2 font-display">Best Quality</h3>
                  <p className="text-muted-foreground text-sm">We automatically fetch the highest bitrate audio available from the source video.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </main>
      
      {/* Simple Footer */}
      <footer className="w-full py-8 text-center border-t border-white/5 relative z-10">
        <p className="text-muted-foreground text-sm font-medium">
          © {new Date().getFullYear()} YTAudio Converter. Built for speed and quality.
        </p>
      </footer>
    </div>
  );
}
