import { type InputHTMLAttributes, forwardRef, useId } from "react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
};

export const FormField = forwardRef<HTMLInputElement, Props>(function FormField(
  { label, error, hint, required, className, ...rest },
  ref,
) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      <input
        id={id}
        ref={ref}
        aria-invalid={!!error}
        className={cn(
          "h-11 rounded-lg border border-input bg-input/40 px-3 text-sm text-foreground",
          "placeholder:text-muted-foreground/60",
          "outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40",
          error && "border-destructive focus:border-destructive focus:ring-destructive/30",
          className,
        )}
        {...rest}
      />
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