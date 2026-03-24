import { Music2 } from "lucide-react";

export function Header() {
  return (
    <header className="w-full py-4 px-6 border-b border-border flex items-center bg-card">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-foreground flex items-center justify-center">
          <Music2 className="w-4 h-4 text-background" />
        </div>
        <span className="font-bold text-lg text-foreground tracking-tight">YT Converter</span>
      </div>
    </header>
  );
}
