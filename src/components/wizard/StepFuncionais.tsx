import { Controller, useFormContext } from "react-hook-form";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { FormField } from "./FormField";
import { MunicipioSelect } from "./MunicipioSelect";
import { maskCEP } from "@/lib/masks";
import { cleanDigits, type FormValues } from "@/lib/form-schema";

export function StepFuncionais() {
  const { register, control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const lastFetchedRef = useRef<string>("");
  const inFlightDigitsRef = useRef<string>("");
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      abortControllerRef.current?.abort();
    };
  }, []);

  const lookupCep = async (raw: string) => {
    const digits = cleanDigits(raw);
    if (digits.length !== 8) return;
    if (lastFetchedRef.current === digits || inFlightDigitsRef.current === digits) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;
    inFlightDigitsRef.current = digits;

    setCepError(null);
    setCepLoading(true);
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error("Falha na consulta");
      const data: unknown = await res.json();
      if (requestId !== requestIdRef.current) return;
      if (!data || typeof data !== "object") {
        throw new Error("Resposta inválida");
      }
      const addr = data as {
        erro?: boolean | string;
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (addr.erro === true || addr.erro === "true") {
        lastFetchedRef.current = digits;
        setCepError("CEP não localizado. Preencha o endereço manualmente.");
        return;
      }
      lastFetchedRef.current = digits;
      if (typeof addr.logradouro === "string" && addr.logradouro.trim()) {
        setValue("rua", addr.logradouro, { shouldValidate: true, shouldDirty: true });
      }
      if (typeof addr.bairro === "string" && addr.bairro.trim()) {
        setValue("bairro", addr.bairro, { shouldValidate: true, shouldDirty: true });
      }
      if (
        typeof addr.localidade === "string" &&
        addr.localidade.trim() &&
        typeof addr.uf === "string" &&
        addr.uf.trim()
      ) {
        setValue("cidadeUf", `${addr.localidade}/${addr.uf}`, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    } catch {
      if (requestId !== requestIdRef.current) return;
      lastFetchedRef.current = "";
      setCepError("Não foi possível consultar o CEP. Preencha manualmente.");
    } finally {
      clearTimeout(timeout);
      if (requestId === requestIdRef.current) {
        inFlightDigitsRef.current = "";
        setCepLoading(false);
      }
    }
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Órgão de origem"
          required
          placeholder="Ex.: CBMRN"
          {...register("orgaoOrigem")}
          error={errors.orgaoOrigem?.message}
        />
        <FormField
          label="Cargo / Posto / Graduação / Função"
          required
          placeholder="Ex.: 3º SgtBM"
          {...register("cargo")}
          error={errors.cargo?.message}
        />
        <FormField
          label="E-mail institucional"
          type="email"
          placeholder="Ex.: nome@orgao.gov.br"
          hint="Opcional"
          {...register("emailInstitucional")}
          error={errors.emailInstitucional?.message}
        />
        <FormField
          label="Lotação de origem"
          required
          placeholder="Local onde trabalha atualmente"
          {...register("lotacaoOrigem")}
          error={errors.lotacaoOrigem?.message}
        />
        <Controller
          control={control}
          name="cidadeLotacao"
          render={({ field, fieldState }) => (
            <MunicipioSelect
              label="Cidade de lotação"
              required
              value={field.value}
              onChange={field.onChange}
              placeholder="Cidade onde está lotado"
              error={fieldState.error?.message}
            />
          )}
        />
      </div>

      <div className="glass-soft mt-2 rounded-xl p-4">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground">
          Endereço funcional
        </h3>
        <div className="grid gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <div className="relative">
              <FormField
                label="CEP"
                required
                placeholder="00000-000"
                inputMode="numeric"
                value={watch("cep") ?? ""}
                onChange={(e) => {
                  const input = e.target;
                  const rawVal = input.value;
                  const selStart = input.selectionStart ?? rawVal.length;
                  const digitsBeforeCursor = rawVal
                    .slice(0, selStart)
                    .replace(/\D/g, "").length;
                  const masked = maskCEP(rawVal);
                  setValue("cep", masked, { shouldValidate: true, shouldDirty: true });
                  const digits = cleanDigits(masked);
                  if (digits.length === 8) {
                    void lookupCep(masked);
                  } else {
                    requestIdRef.current += 1;
                    abortControllerRef.current?.abort();
                    inFlightDigitsRef.current = "";
                    lastFetchedRef.current = "";
                    setCepLoading(false);
                    setCepError(null);
                  }
                  if (typeof window !== "undefined") {
                    window.requestAnimationFrame(() => {
                      if (document.activeElement !== input) return;
                      if (digitsBeforeCursor === 0) {
                        input.setSelectionRange(0, 0);
                        return;
                      }
                      let seen = 0;
                      let pos = masked.length;
                      for (let i = 0; i < masked.length; i++) {
                        if (/\d/.test(masked[i])) {
                          seen++;
                          if (seen === digitsBeforeCursor) {
                            pos = i + 1;
                            break;
                          }
                        }
                      }
                      input.setSelectionRange(pos, pos);
                    });
                  }
                }}
                onBlur={(e) => void lookupCep(e.target.value)}
                error={errors.cep?.message}
                hint={cepError ?? (cepLoading ? "Consultando CEP…" : undefined)}
              />
              {cepLoading && (
                <Loader2 className="pointer-events-none absolute right-3 top-9 h-4 w-4 animate-spin text-primary" />
              )}
            </div>
          </div>
          <div className="md:col-span-3">
            <FormField
              label="Rua / Avenida"
              required
              placeholder="Ex.: Avenida Brasil"
              {...register("rua")}
              error={errors.rua?.message}
            />
          </div>
          <FormField
            label="Nº"
            required
            placeholder="Nº, 0 ou SN"
            tooltip="Informe o número do imóvel. Aceita 0 ou SN quando sem número."
            {...register("numero")}
            error={errors.numero?.message}
          />
          <div className="md:col-span-2">
            <FormField
              label="Bairro"
              required
              placeholder="Ex.: Centro"
              {...register("bairro")}
              error={errors.bairro?.message}
            />
          </div>
          <div className="md:col-span-2">
            <FormField
              label="Cidade / UF"
              required
              placeholder="Ex.: Brasília/DF"
              {...register("cidadeUf")}
              error={errors.cidadeUf?.message}
            />
          </div>
          <div className="md:col-span-2">
            <FormField
              label="Complemento"
              placeholder="Ex.: Sala 12"
              hint="Opcional"
              {...register("complemento")}
              error={errors.complemento?.message}
            />
          </div>
        </div>
      </div>
    </div>
  );
}