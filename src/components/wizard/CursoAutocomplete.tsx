import { useMemo, useRef, useState } from "react";
import { AlertCircle, Info, Search } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { cursosMec } from "@/lib/cursos-mec";

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  error?: string;
  placeholder?: string;
};

export function CursoAutocomplete({
  label,
  value,
  onChange,
  required,
  error,
  placeholder = "Ex.: Geografia – Bacharelado",
}: Props) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return cursosMec.slice(0, 8);
    return cursosMec
      .filter((c) => c.toLowerCase().includes(q))
      .slice(0, 8);
  }, [value]);

  return (
    <div className="flex flex-col gap-1.5" ref={boxRef}>
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/70" />
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            setFocused(true);
          }}
          onBlur={() => {
            // Delay to allow click on option
            setTimeout(() => {
              setOpen(false);
              setFocused(false);
            }, 120);
          }}
          className={cn(
            "h-11 w-full rounded-lg border border-input bg-input/40 pl-9 pr-3 text-sm text-foreground",
            "placeholder:text-muted-foreground/60",
            "outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40",
            error && "border-destructive focus:border-destructive focus:ring-destructive/30",
          )}
        />

        <AnimatePresence>
          {focused && !open ? (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.15 }}
              className={cn(
                "pointer-events-none absolute z-30 flex max-w-[min(280px,90vw)] items-start gap-1.5",
                "rounded-lg border border-border/60 bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-lg",
                "left-0 -top-2 -translate-y-full",
              )}
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Sugestões do MEC — digitação livre permitida.</span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {open && suggestions.length > 0 && (
          <ul
            role="listbox"
            className="absolute left-0 right-0 top-full z-40 mt-1 max-h-64 overflow-auto rounded-lg border border-border/70 bg-popover shadow-xl"
          >
            {suggestions.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-popover-foreground hover:bg-muted/60"
                >
                  {c}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}