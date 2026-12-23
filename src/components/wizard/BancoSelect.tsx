import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Info } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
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
import { bancosBrasil } from "@/lib/bancos-brasil";

function normalizeText(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  error?: string;
  placeholder?: string;
};

export function BancoSelect({
  label,
  value,
  onChange,
  required,
  error,
  placeholder = "Pesquise por código ou nome do banco",
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filteredBanks = useMemo(() => {
    const normalizedQuery = normalizeText(query.trim());
    if (!normalizedQuery) return bancosBrasil;
    return bancosBrasil.filter((bank) =>
      normalizeText(`${bank.codigo} ${bank.nome}`).includes(normalizedQuery),
    );
  }, [query]);
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      <div className="relative">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              role="combobox"
              aria-expanded={open}
              className={cn(
                "flex h-11 w-full items-center justify-between rounded-lg border border-input bg-input/40 px-3 text-sm text-foreground",
                "outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40",
                !value && "text-muted-foreground/70",
                error && "border-destructive focus:border-destructive focus:ring-destructive/30",
              )}
            >
              <span className="truncate text-left">
                {value || placeholder}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
            <Command shouldFilter={false}>
              <CommandInput
                placeholder="Buscar banco (código ou nome)…"
                value={query}
                onValueChange={setQuery}
              />
              <CommandList>
                {filteredBanks.length === 0 ? (
                  <CommandEmpty>Nenhum banco encontrado.</CommandEmpty>
                ) : null}
                <CommandGroup>
                  {filteredBanks.map((b) => {
                    const label = `${b.codigo} – ${b.nome}`;
                    const selected = value === label;
                    return (
                      <CommandItem
                        key={b.codigo + b.nome}
                        value={`${b.codigo} ${b.nome}`}
                        onSelect={() => {
                          onChange(label);
                          setOpen(false);
                          setQuery("");
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            selected ? "opacity-100" : "opacity-0",
                          )}
                        />
                        <span className="font-mono text-xs text-muted-foreground mr-2 w-10">
                          {b.codigo}
                        </span>
                        <span className="truncate">{b.nome}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <AnimatePresence>
          {open ? (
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
              <span>Ex.: 001 – Banco do Brasil</span>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}
