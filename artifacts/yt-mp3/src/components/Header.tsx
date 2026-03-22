import { Link } from "wouter";
import { Music2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Header({ className }: { className?: string }) {
  return (
    <header className={cn("w-full py-6 px-6 md:px-12 flex items-center justify-between z-50 relative", className)}>
      <Link href="/" className="flex items-center gap-3 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-red-700 flex items-center justify-center shadow-lg shadow-primary/20 group-hover:shadow-primary/40 group-hover:scale-105 transition-all duration-300">
          <Music2 className="w-5 h-5 text-white" />
        </div>
        <span className="font-display font-bold text-xl tracking-tight text-white group-hover:text-primary transition-colors duration-300">
          YTAudio<span className="text-primary group-hover:text-white transition-colors duration-300">.</span>
        </span>
      </Link>

      <nav className="hidden md:flex items-center gap-8">
        <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-white transition-colors duration-200">Features</a>
        <a href="#faq" className="text-sm font-medium text-muted-foreground hover:text-white transition-colors duration-200">FAQ</a>
        <a href="https://github.com" target="_blank" rel="noreferrer" className="text-sm font-medium px-5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-white transition-all duration-200 border border-white/10 hover:border-white/20">
          Star on GitHub
        </a>
      </nav>
    </header>
  );
}
