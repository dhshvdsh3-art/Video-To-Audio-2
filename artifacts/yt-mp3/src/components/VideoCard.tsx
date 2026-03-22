import { motion } from "framer-motion";
import { Clock, User, Download, FileAudio, CheckCircle2 } from "lucide-react";
import type { VideoInfo } from "@workspace/api-client-react";
import { formatDuration } from "@/lib/utils";

interface VideoCardProps {
  info: VideoInfo;
  url: string;
  onDownload: (url: string, title: string) => Promise<void>;
  isDownloading: boolean;
}

export function VideoCard({ info, url, onDownload, isDownloading }: VideoCardProps) {
  const handleDownload = () => {
    onDownload(url, info.title);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
      className="w-full max-w-3xl mx-auto mt-8 glass-panel rounded-3xl overflow-hidden flex flex-col md:flex-row group"
    >
      {/* Thumbnail Section */}
      <div className="w-full md:w-2/5 relative aspect-video md:aspect-auto overflow-hidden bg-black/40">
        {info.thumbnail ? (
          <img 
            src={info.thumbnail} 
            alt={info.title} 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FileAudio className="w-16 h-16 text-muted-foreground/30" />
          </div>
        )}
        
        {/* Overlay gradient for text readability if text was placed over it, also just looks nice */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent md:bg-gradient-to-r" />
        
        <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md w-max border border-white/10 text-white">
          <Clock className="w-3.5 h-3.5 text-primary" />
          {formatDuration(info.duration)}
        </div>
      </div>

      {/* Info Section */}
      <div className="p-6 md:p-8 flex flex-col justify-between w-full md:w-3/5">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2.5 py-1 rounded-md bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider border border-primary/20">
              Ready to Download
            </span>
          </div>
          <h3 className="text-xl md:text-2xl font-display font-bold text-white line-clamp-2 leading-tight mb-2">
            {info.title}
          </h3>
          
          {info.uploader && (
            <div className="flex items-center gap-2 text-muted-foreground mt-4">
              <User className="w-4 h-4" />
              <span className="text-sm font-medium">{info.uploader}</span>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={handleDownload}
            disabled={isDownloading}
            className="w-full relative px-6 py-4 rounded-xl font-bold flex items-center justify-center gap-3 bg-gradient-to-r from-primary to-red-600 text-white shadow-xl shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none transition-all duration-200 overflow-hidden"
          >
            {/* Shimmer effect */}
            <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent hover:animate-shimmer" />
            
            {isDownloading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Converting to MP3...
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                Download Highest Quality
              </>
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
