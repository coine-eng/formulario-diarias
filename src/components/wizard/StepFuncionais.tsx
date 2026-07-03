import { useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { maskCEP } from "@/lib/masks";
import type { FormValues } from "@/lib/form-schema";

export function StepFuncionais() {
  const { register, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Órgão de origem"
          required
          placeholder="Ex.: Polícia Civil do Estado"
          {...register("orgaoOrigem")}
          error={errors.orgaoOrigem?.message}
        />
        <FormField
          label="Cargo / Posto / Graduação / Função"
          required
          placeholder="Ex.: Investigador de Polícia"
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
          placeholder="Ex.: Delegacia Regional"
          {...register("lotacaoOrigem")}
          error={errors.lotacaoOrigem?.message}
        />
        <FormField
          label="Cidade de lotação"
          required
          placeholder="Ex.: Brasília/DF"
          {...register("cidadeLotacao")}
          error={errors.cidadeLotacao?.message}
        />
      </div>

      <div className="glass-soft mt-2 rounded-xl p-4">
        <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-foreground">
          Endereço funcional
        </h3>
        <div className="grid gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <FormField
              label="CEP"
              required
              placeholder="00000-000"
              inputMode="numeric"
              value={watch("cep")}
              onChange={(e) =>
                setValue("cep", maskCEP(e.target.value), { shouldValidate: true })
              }
              error={errors.cep?.message}
            />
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
            placeholder="Ex.: 150"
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