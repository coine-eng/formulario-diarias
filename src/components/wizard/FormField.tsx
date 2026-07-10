import { type InputHTMLAttributes, forwardRef, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { AlertCircle, Info } from "lucide-react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  tooltip?: string;
};

export const FormField = forwardRef<HTMLInputElement, Props>(function FormField(
  { label, error, hint, required, className, placeholder, tooltip, onFocus, onBlur, ...rest },
  ref,
) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const example = placeholder?.replace(/^Ex\.\:\s*/i, "");
  const tip = tooltip && example ? `${tooltip} Ex.: ${example}` : tooltip ?? placeholder;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      <div className="relative">
        <input
          id={id}
          ref={ref}
          aria-invalid={!!error}
          placeholder={placeholder}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          className={cn(
            "h-11 w-full rounded-lg border border-input bg-input/40 px-3 text-sm text-foreground",
            "placeholder:text-muted-foreground/60",
            "outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40",
            "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-input/10 disabled:text-muted-foreground",
            error && "border-destructive focus:border-destructive focus:ring-destructive/30",
            className,
          )}
          {...rest}
        />
        <AnimatePresence>
          {focused && tip ? (
            <motion.div
              key="tip"
              initial={{ opacity: 0, y: 4, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              role="tooltip"
              className={cn(
                "pointer-events-none absolute z-30 flex max-w-[min(280px,90vw)] items-start gap-1.5",
                "rounded-lg border border-border/60 bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-lg",
                "left-0 -top-2 -translate-y-full sm:left-full sm:top-1/2 sm:-translate-y-1/2 sm:ml-2",
              )}
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="whitespace-normal leading-snug">{tip}</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      {error ? (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground/80">{hint}</p>
      ) : null}
    </div>
  );
});