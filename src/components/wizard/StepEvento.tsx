import { useEffect, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { MunicipioSelect } from "./MunicipioSelect";
import type { FormValues } from "@/lib/form-schema";

function parseForeignMunicipio(value: string): {
  isForeign: boolean;
  cidade: string;
  pais: string;
} {
  const trimmed = (value ?? "").trim();
  if (!trimmed || /\/[A-Z]{2}$/.test(trimmed)) {
    return { isForeign: false, cidade: "", pais: "" };
  }
  const idx = trimmed.lastIndexOf(",");
  if (idx <= 0 || idx >= trimmed.length - 1) {
    return { isForeign: false, cidade: "", pais: "" };
  }
  const cidade = trimmed.slice(0, idx).trim();
  const pais = trimmed.slice(idx + 1).trim();
  if (!cidade || !pais) {
    return { isForeign: false, cidade: "", pais: "" };
  }
  return { isForeign: true, cidade, pais };
}

export function StepEvento() {
  const { register, control, watch, setValue, formState: { errors } } =
    useFormContext<FormValues>();
  const municipioAtuacao = watch("municipioAtuacao") ?? "";
  const initialForeign = parseForeignMunicipio(municipioAtuacao);
  const [isExterior, setIsExterior] = useState(initialForeign.isForeign);
  const [cidadeExterior, setCidadeExterior] = useState(initialForeign.cidade);
  const [paisExterior, setPaisExterior] = useState(initialForeign.pais);

  useEffect(() => {
    const parsed = parseForeignMunicipio(municipioAtuacao);
    if (parsed.isForeign) {
      setIsExterior(true);
      setCidadeExterior((prev) => (prev.trim() === parsed.cidade ? prev : parsed.cidade));
      setPaisExterior((prev) => (prev.trim() === parsed.pais ? prev : parsed.pais));
    } else if (isExterior && municipioAtuacao && municipioAtuacao.trim()) {
      setIsExterior(false);
      setCidadeExterior("");
      setPaisExterior("");
    }
  }, [municipioAtuacao, isExterior]);

  const updateExterior = (cidade: string, pais: string) => {
    const c = cidade.trim();
    const p = pais.trim();
    const combined = c && p ? `${c}, ${p}` : "";
    setValue("municipioAtuacao", combined, { shouldValidate: true, shouldDirty: true });
  };

  return (
    <div className="grid gap-4">
      <FormField
        label="Temática do evento"
        placeholder="Nome do evento que irá participar"
        tooltip="Nome do evento que irá participar. Ex.: Curso, Jornada, Feira, Operação…"
        required
        {...register("tematica")}
        error={errors.tematica?.message}
      />
      <div className="grid gap-3">
        {!isExterior ? (
          <Controller
            control={control}
            name="municipioAtuacao"
            render={({ field, fieldState }) => (
              <MunicipioSelect
                label="Município de atuação"
                required
                value={field.value}
                onChange={field.onChange}
                placeholder="Local onde ocorrerá o evento"
                error={fieldState.error?.message}
              />
            )}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <FormField
              label="Município / Cidade (Exterior)"
              required
              placeholder="Ex.: Assunção"
              value={cidadeExterior}
              onChange={(e) => {
                const next = e.target.value;
                setCidadeExterior(next);
                updateExterior(next, paisExterior);
              }}
              error={
                !cidadeExterior.trim() && errors.municipioAtuacao?.message
                  ? "Informe o município/cidade"
                  : undefined
              }
            />
            <FormField
              label="País"
              required
              placeholder="Ex.: Paraguai"
              value={paisExterior}
              onChange={(e) => {
                const next = e.target.value;
                setPaisExterior(next);
                updateExterior(cidadeExterior, next);
              }}
              error={
                !paisExterior.trim() && errors.municipioAtuacao?.message
                  ? "Informe o país"
                  : undefined
              }
            />
          </div>
        )}
        <label className="flex w-fit cursor-pointer items-center gap-2 text-xs font-medium text-muted-foreground">
          <input
            type="checkbox"
            checked={isExterior}
            onChange={(e) => {
              const checked = e.target.checked;
              setIsExterior(checked);
              if (checked) {
                const parsed = parseForeignMunicipio(municipioAtuacao);
                if (parsed.isForeign) {
                  setCidadeExterior(parsed.cidade);
                  setPaisExterior(parsed.pais);
                } else {
                  setCidadeExterior("");
                  setPaisExterior("");
                  setValue("municipioAtuacao", "", { shouldValidate: false, shouldDirty: true });
                }
              } else {
                setCidadeExterior("");
                setPaisExterior("");
                if (parseForeignMunicipio(municipioAtuacao).isForeign) {
                  setValue("municipioAtuacao", "", { shouldValidate: false, shouldDirty: true });
                }
              }
            }}
            className="h-4 w-4 accent-primary"
          />
          Evento no exterior (município estrangeiro, sem UF brasileira)
        </label>
      </div>
    </div>
  );
}