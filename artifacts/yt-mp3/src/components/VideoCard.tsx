import { Clock, User, Download, FileAudio } from "lucide-react";
import type { VideoInfo } from "@workspace/api-client-react";
import { formatDuration } from "@/lib/utils";

interface VideoCardProps {
  info: VideoInfo;
  url: string;
  onDownload: (url: string, title: string) => void;
  isDownloading: boolean;
}

export function VideoCard({ info, url, onDownload, isDownloading }: VideoCardProps) {
  return (
    <div className="w-full max-w-2xl mx-auto mt-6 border border-border rounded-xl overflow-hidden flex flex-col sm:flex-row bg-card">
      {/* Thumbnail */}
      <div className="w-full sm:w-48 shrink-0 aspect-video sm:aspect-auto bg-muted relative">
        {info.thumbnail ? (
          <img src={info.thumbnail} alt={info.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FileAudio className="w-10 h-10 text-muted-foreground" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col justify-between p-5 flex-1 min-w-0">
        <div>
          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">Video Found</p>
          <h3 className="text-base font-semibold text-foreground leading-snug line-clamp-2 mb-3">
            {info.title}
          </h3>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {formatDuration(info.duration)}
            </span>
            {info.uploader && (
              <span className="flex items-center gap-1">
                <User className="w-3.5 h-3.5" />
                {info.uploader}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => onDownload(url, info.title)}
          disabled={isDownloading}
          className="mt-4 w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          <Download className="w-4 h-4" />
          {isDownloading ? "Starting download..." : "Download MP3"}
        </button>
      </div>
    </div>
  );
}
