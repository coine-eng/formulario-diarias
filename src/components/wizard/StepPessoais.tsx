import { Controller, useFormContext } from "react-hook-form";
import { FormField } from "./FormField";
import { ChoiceGroup } from "./ChoiceGroup";
import {
  estadoCivilValues,
  etniaValues,
  sexoValues,
  type FormValues,
} from "@/lib/form-schema";
import { maskCPF, maskPIS } from "@/lib/masks";

export function StepPessoais() {
  const { register, control, setValue, watch, formState: { errors } } =
    useFormContext<FormValues>();
  return (
    <div className="grid gap-4">
      <FormField
        label="Nome completo"
        required
        placeholder="Como consta no RG"
        {...register("nomeCompleto")}
        error={errors.nomeCompleto?.message}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Primeiro nome ou nome de guerra"
          required
          placeholder="Primeiro nome ou nome de guerra"
          {...register("nomeIdentificacao")}
          error={errors.nomeIdentificacao?.message}
        />
        <FormField
          label="CPF"
          required
          placeholder="000.000.000-00"
          inputMode="numeric"
          value={watch("cpf")}
          onChange={(e) =>
            setValue("cpf", maskCPF(e.target.value), { shouldValidate: true })
          }
          error={errors.cpf?.message}
        />
        <FormField
          label="PIS / PASEP"
          required
          placeholder="000.00000.00-0"
          inputMode="numeric"
          value={watch("pisPasep")}
          onChange={(e) =>
            setValue("pisPasep", maskPIS(e.target.value), { shouldValidate: true })
          }
          error={errors.pisPasep?.message}
        />
        <FormField
          label="RG / Órgão / UF"
          required
          placeholder="Ex.: 12.345.678 SSP/SP"
          {...register("identidadeOrgaoUf")}
          error={errors.identidadeOrgaoUf?.message}
        />
      </div>

      <Controller
        control={control}
        name="estadoCivil"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            label="Estado civil"
            required
            value={field.value}
            onChange={field.onChange}
            options={estadoCivilValues}
            error={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="etnia"
        render={({ field, fieldState }) => (
          <ChoiceGroup
            label="Etnia / Raça"
            required
            value={field.value}
            onChange={field.onChange}
            options={etniaValues}
            error={fieldState.error?.message}
          />
        )}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField
          label="Nome da mãe"
          required
          placeholder="Ex.: Maria da Silva"
          {...register("nomeMae")}
          error={errors.nomeMae?.message}
        />
        <FormField
          label="Nome do pai"
          required
          placeholder="Ex.: José da Silva"
          {...register("nomePai")}
          error={errors.nomePai?.message}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <FormField
          label="Data de nascimento"
          type="date"
          required
          placeholder="Ex.: 01/01/1985"
          {...register("dataNascimento")}
          error={errors.dataNascimento?.message}
        />
        <FormField
          label="Naturalidade"
          required
          placeholder="Cidade/UF"
          {...register("naturalidade")}
          error={errors.naturalidade?.message}
        />
        <Controller
          control={control}
          name="sexo"
          render={({ field, fieldState }) => (
            <ChoiceGroup
              label="Sexo"
              required
              value={field.value}
              onChange={field.onChange}
              options={sexoValues}
              error={fieldState.error?.message}
            />
          )}
        />
      </div>
    </div>
  );
}