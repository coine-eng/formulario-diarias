import { useMemo, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Label } from "@/components/ui/label";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { aeroportosBrasil } from "@/lib/aeroportos-brasil";

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  hint?: string;
};

export function AeroportoSelect({ label, value, onChange, required, disabled, error, hint }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return aeroportosBrasil;
    const norm = (s: string) =>
      s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const nq = norm(q);
    return aeroportosBrasil.filter(
      (a) => norm(a.nome).includes(nq) || norm(a.iata).includes(nq) || norm(a.cidadeUf).includes(nq),
    );
  }, [query]);

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      <Popover open={open && !disabled} onOpenChange={(o) => !disabled && setOpen(o)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            role="combobox"
            aria-expanded={open}
            className={cn(
              "flex h-11 w-full items-center justify-between rounded-lg border border-input bg-input/40 px-3 text-sm text-foreground",
              "outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40",
              !value && "text-muted-foreground/70",
              disabled && "cursor-not-allowed opacity-50",
              error && "border-destructive focus:border-destructive focus:ring-destructive/30",
            )}
          >
            <span className="truncate text-left">
              {value || (disabled ? "Não aplicável para deslocamento não aéreo" : "Selecione o aeroporto")}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput placeholder="Buscar por cidade, nome ou IATA…" value={query} onValueChange={setQuery} />
            <CommandList>
              {filtered.length === 0 && query.trim() ? (
                <CommandGroup>
                  <CommandItem
                    value={query.trim()}
                    onSelect={() => {
                      onChange(query.trim());
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", value === query.trim() ? "opacity-100" : "opacity-0")} />
                    <span className="truncate">Usar "<strong>{query.trim()}</strong>"</span>
                  </CommandItem>
                </CommandGroup>
              ) : (
                <>
                  <CommandEmpty>Nenhum aeroporto encontrado.</CommandEmpty>
                  <CommandGroup>
                    {filtered.map((a) => {
                      const label = `${a.nome} - ${a.iata}`;
                      const selected = value === label;
                      return (
                        <CommandItem
                          key={a.iata}
                          value={label}
                          onSelect={() => {
                            onChange(label);
                            setOpen(false);
                            setQuery("");
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", selected ? "opacity-100" : "opacity-0")} />
                          <div className="flex flex-col">
                            <span className="truncate text-sm">
                              <span className="font-mono mr-2 text-xs text-muted-foreground">{a.iata}</span>
                              {a.nome}
                            </span>
                            <span className="truncate text-[11px] text-muted-foreground">{a.cidadeUf}</span>
                          </div>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error ? (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground/80">{hint}</p>
      ) : null}
    </div>
  );
}