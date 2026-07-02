import { cn } from "@/lib/utils";
import { AlertCircle } from "lucide-react";

type Props<T extends string> = {
  label: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly T[];
  error?: string;
  required?: boolean;
};

export function ChoiceGroup<T extends string>({
  label,
  value,
  onChange,
  options,
  error,
  required,
}: Props<T>) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value === opt;
          const isFeminino = active && opt === "FEMININO";
          return (
            <button
              type="button"
              key={opt}
              onClick={() => onChange(opt)}
              style={
                isFeminino
                  ? {
                      backgroundColor: "#FF1D8D",
                      borderColor: "#FF1D8D",
                      color: "#fff",
                      boxShadow: "0 8px 24px -10px #FF1D8D",
                    }
                  : undefined
              }
              className={cn(
                "rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-md"
                  : "border-border bg-secondary/40 text-foreground/80 hover:border-primary/60 hover:bg-secondary/70",
              )}
            >
              {opt}
            </button>
          );
        })}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}