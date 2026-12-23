import { useEffect, useMemo, useState } from "react";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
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

type Municipio = { nome: string; uf: string };

function normalizeText(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

let cache: Municipio[] | null = null;
let inflight: Promise<Municipio[]> | null = null;

async function loadMunicipios(): Promise<Municipio[]> {
  if (cache) return cache;
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const res = await fetch(
        "https://servicodados.ibge.gov.br/api/v1/localidades/municipios?orderBy=nome",
      );
      if (!res.ok) throw new Error("Falha ao consultar IBGE");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const data: any[] = await res.json();
      const list: Municipio[] = data.map((m) => ({
        nome: m.nome,
        uf:
          m?.microrregiao?.mesorregiao?.UF?.sigla ??
          m?.["regiao-imediata"]?.["regiao-intermediaria"]?.UF?.sigla ??
          "",
      }));
      cache = list;
      return list;
    } catch (err) {
      inflight = null;
      throw err;
    }
  })();
  return inflight;
}

type Props = {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  error?: string;
  placeholder?: string;
  tooltip?: string;
};

export function MunicipioSelect({
  label,
  value,
  onChange,
  required,
  error,
  placeholder = "Pesquise por nome do município",
}: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Municipio[]>(cache ?? []);
  const [loading, setLoading] = useState(!cache);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (cache) {
      setItems(cache);
      setLoading(false);
      return;
    }
    let alive = true;
    loadMunicipios()
      .then((list) => {
        if (alive) {
          setItems(list);
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 200);
    const nq = normalizeText(q);
    return items
      .filter((m) => normalizeText(m.nome).includes(nq) || normalizeText(m.uf).includes(nq))
      .slice(0, 200);
  }, [items, query]);

  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) return true;
    const nq = normalizeText(trimmedQuery);
    return filtered.some((m) => {
      const optionLabel = m.uf ? `${m.nome}/${m.uf}` : m.nome;
      return normalizeText(optionLabel) === nq;
    });
  }, [filtered, trimmedQuery]);

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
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
            <span className="truncate text-left">{value || placeholder}</span>
            {loading ? (
              <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin opacity-70" />
            ) : (
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-60" />
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Digite o nome do município…"
              value={query}
              onValueChange={setQuery}
            />
            <CommandList>
              {trimmedQuery && !hasExactMatch && (
                <CommandGroup>
                  <CommandItem
                    value={`custom:${trimmedQuery}`}
                    onSelect={() => {
                      onChange(trimmedQuery);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === trimmedQuery ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="truncate">
                      Usar "<strong>{trimmedQuery}</strong>"
                    </span>
                  </CommandItem>
                </CommandGroup>
              )}
              {filtered.length === 0 ? (
                <CommandEmpty>
                  {loading ? "Carregando municípios…" : "Nenhum município encontrado."}
                </CommandEmpty>
              ) : (
                <CommandGroup>
                  {filtered.map((m) => {
                    const optionLabel = m.uf ? `${m.nome}/${m.uf}` : m.nome;
                    const selected = value === optionLabel;
                    return (
                      <CommandItem
                        key={optionLabel}
                        value={optionLabel}
                        onSelect={() => {
                          onChange(optionLabel);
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
                        <span className="truncate">{optionLabel}</span>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {error && (
        <p className="flex items-center gap-1 text-xs font-medium text-destructive">
          <AlertCircle className="h-3.5 w-3.5" /> {error}
        </p>
      )}
    </div>
  );
}