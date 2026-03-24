import type { PipelineStep } from "@/hooks/use-converter";
import { CheckCircle2, Circle, Loader2, XCircle, ChevronDown } from "lucide-react";

interface PipelineFlowProps {
  steps: PipelineStep[];
}

export function PipelineFlow({ steps }: PipelineFlowProps) {
  if (steps.length === 0) return null;

  return (
    <div className="w-full max-w-md mx-auto mt-8 select-none">
      {steps.map((step, i) => (
        <div key={step.id}>
          <div className={`flex items-start gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
            step.status === "active" ? "bg-foreground text-background" :
            step.status === "done"   ? "bg-muted text-foreground" :
            step.status === "error"  ? "bg-red-50 text-red-600" :
            "opacity-40 text-muted-foreground"
          }`}>
            <div className="mt-0.5 shrink-0">
              {step.status === "done"   && <CheckCircle2 className="w-4 h-4" />}
              {step.status === "active" && <Loader2 className="w-4 h-4 animate-spin" />}
              {step.status === "error"  && <XCircle className="w-4 h-4" />}
              {step.status === "pending" && <Circle className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-tight">{step.label}</p>
              {step.status !== "pending" && (
                <p className="text-xs mt-0.5 opacity-75">{step.detail}</p>
              )}
            </div>
          </div>
          {i < steps.length - 1 && (
            <div className="flex justify-center my-1">
              <ChevronDown className={`w-4 h-4 transition-opacity ${step.status === "done" ? "opacity-60" : "opacity-20"}`} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
