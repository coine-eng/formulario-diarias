import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sun,
  Moon,
} from "lucide-react";
import {
  STEPS,
  defaultFormValues,
  formSchema,
  type FormValues,
  type StepId,
} from "@/lib/form-schema";
import { Sidebar } from "./Sidebar";
import { StepEvento } from "./StepEvento";
import { StepPessoais } from "./StepPessoais";
import { StepContato } from "./StepContato";
import { StepFuncionais } from "./StepFuncionais";
import { StepAcademicos } from "./StepAcademicos";
import { StepAuxilios } from "./StepAuxilios";
import { StepBancarios } from "./StepBancarios";
import { StepDeslocamento } from "./StepDeslocamento";
import { Review } from "./Review";
import { generateFichaPdf } from "@/lib/pdf-generator";
import { PdfCanvasPreview } from "./PdfCanvasPreview";
import { cn } from "@/lib/utils";
import govLogoAsset from "@/assets/gov.webp.asset.json";

type Phase = "form" | "success";

const DRAFT_STORAGE_KEY = "senasp-ficha-diarias-draft-v1";

type StoredDraft = {
  values: Partial<FormValues>;
  currentIdx: number;
  updatedAt: number;
};

const OPTIONAL_FIELDS = new Set<keyof FormValues>([
  "nomePai",
  "emailInstitucional",
  "complemento",
  "agenciaDv",
  "tipoVinculo",
]);

function isFieldRequired(field: keyof FormValues, values: FormValues): boolean {
  if (OPTIONAL_FIELDS.has(field)) return false;
  if (field === "aeroportoEmbarque") return values.tipoDeslocamento === "AÉREO";
  if (field === "tipoOperacao") return !!values.banco && values.banco.trim().startsWith("104");
  if (field === "valorAuxAlimentacao") return values.recebeAuxAlimentacao === "SIM";
  if (field === "valorAuxTransporte") return values.recebeAuxTransporte === "SIM";
  return true;
}

function isFieldFilled(field: keyof FormValues, values: FormValues): boolean {
  const v = values[field];
  return v != null && String(v).trim().length > 0;
}

function sanitizeDraftValues(raw: unknown): FormValues {
  const base: FormValues = {
    ...defaultFormValues,
    historicoAcademico: defaultFormValues.historicoAcademico.map((item) => ({ ...item })),
  };
  if (!raw || typeof raw !== "object") return base;
  const src = raw as Record<string, unknown>;
  const target = base as unknown as Record<string, unknown>;
  for (const key of Object.keys(defaultFormValues) as (keyof FormValues)[]) {
    if (key === "historicoAcademico") {
      if (Array.isArray(src.historicoAcademico)) {
        base.historicoAcademico = defaultFormValues.historicoAcademico.map((_, idx) => {
          const item = src.historicoAcademico as unknown[];
          const entry = item[idx];
          if (!entry || typeof entry !== "object") {
            return { curso: "", instituicao: "", anoConclusao: "" };
          }
          const rec = entry as Record<string, unknown>;
          return {
            curso: typeof rec.curso === "string" ? rec.curso : "",
            instituicao: typeof rec.instituicao === "string" ? rec.instituicao : "",
            anoConclusao: typeof rec.anoConclusao === "string" ? rec.anoConclusao : "",
          };
        });
      }
    } else if (typeof src[key] === "string") {
      target[key] = src[key];
    }
  }
  return base;
}

function readDraft(): { values: FormValues; currentIdx: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredDraft>;
    if (!parsed || typeof parsed !== "object" || !parsed.values) return null;
    const idx =
      typeof parsed.currentIdx === "number" &&
      Number.isInteger(parsed.currentIdx) &&
      parsed.currentIdx >= 0 &&
      parsed.currentIdx < STEPS.length
        ? parsed.currentIdx
        : 0;
    return { values: sanitizeDraftValues(parsed.values), currentIdx: idx };
  } catch {
    return null;
  }
}

function writeDraft(values: FormValues, currentIdx: number): void {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredDraft = {
      values,
      currentIdx,
      updatedAt: Date.now(),
    };
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors so the form never breaks
  }
}

function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function Wizard() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [phase, setPhase] = useState<Phase>("form");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [theme, setTheme] = useState<"navy" | "gray">("navy");
  const [validationError, setValidationError] = useState<string | null>(null);
  const pdfBlobRef = useRef<Blob | null>(null);
  const draftHydratedRef = useRef(false);
  const lastSavedIdxRef = useRef<number>(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentIdxRef = useRef(currentIdx);
  const phaseRef = useRef(phase);

  currentIdxRef.current = currentIdx;
  phaseRef.current = phase;

  const methods = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onChange",
    defaultValues: defaultFormValues,
  });
  const { trigger, getValues, reset, control, watch } = methods;

  const watchedValues = useWatch({ control });
  const currentValues = useMemo(
    () => sanitizeDraftValues(watchedValues ?? defaultFormValues),
    [watchedValues],
  );

  // Restore temporary tab-scoped draft after client hydration
  useEffect(() => {
    if (draftHydratedRef.current) return;
    const draft = readDraft();
    if (draft) {
      reset(draft.values, { keepDefaultValues: false });
      setCurrentIdx(draft.currentIdx);
      currentIdxRef.current = draft.currentIdx;
      lastSavedIdxRef.current = draft.currentIdx;
    }
    draftHydratedRef.current = true;
  }, [reset]);

  // Auto-save draft on any field change while editing
  useEffect(() => {
    const subscription = watch((vals) => {
      if (!draftHydratedRef.current || phaseRef.current !== "form") return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      const snapshot = sanitizeDraftValues(vals);
      saveTimerRef.current = setTimeout(() => {
        writeDraft(snapshot, currentIdxRef.current);
      }, 200);
    });
    return () => {
      subscription.unsubscribe();
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [watch]);

  // Save current step immediately on navigation and flush draft on reload/unload
  useEffect(() => {
    if (!draftHydratedRef.current || phase !== "form") return;
    if (lastSavedIdxRef.current === currentIdx) return;
    lastSavedIdxRef.current = currentIdx;
    writeDraft(getValues(), currentIdx);
  }, [currentIdx, phase, getValues]);

  useEffect(() => {
    const flush = () => {
      if (!draftHydratedRef.current || phaseRef.current !== "form") return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      writeDraft(getValues(), currentIdxRef.current);
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", flush);
    };
  }, [getValues]);

  const currentStep = STEPS[currentIdx];
  const isReview = currentStep.id === "revisao";

  const { completed, progress } = useMemo(() => {
    const parseResult = formSchema.safeParse(currentValues);
    const invalidFields = new Set<string>();
    if (!parseResult.success) {
      for (const issue of parseResult.error.issues) {
        const key = issue.path[0];
        if (typeof key === "string") invalidFields.add(key);
      }
    }

    const doneSteps = new Set<StepId>();
    let totalRequired = 0;
    let validRequired = 0;

    for (const step of STEPS) {
      if (step.fields.length === 0) continue;
      let stepAllRequiredValid = true;
      let stepHasInvalidOptional = false;

      for (const field of step.fields) {
        const required = isFieldRequired(field, currentValues);
        const filled = isFieldFilled(field, currentValues);
        const invalid = invalidFields.has(field as string);

        if (required) {
          totalRequired++;
          if (filled && !invalid) {
            validRequired++;
          } else {
            stepAllRequiredValid = false;
          }
        } else if (filled && invalid) {
          stepHasInvalidOptional = true;
        }
      }

      if (stepAllRequiredValid && !stepHasInvalidOptional) {
        doneSteps.add(step.id);
      }
    }

    const pct = totalRequired > 0 ? (validRequired / totalRequired) * 100 : 0;
    return { completed: doneSteps, progress: pct };
  }, [currentValues]);

  const goTo = useCallback((id: StepId) => {
    const idx = STEPS.findIndex((s) => s.id === id);
    if (idx >= 0) setCurrentIdx(idx);
  }, []);

  const handleNext = useCallback(async () => {
    const ok = await trigger(currentStep.fields, { shouldFocus: true });
    if (!ok) return;
    setCurrentIdx((i) => Math.min(i + 1, STEPS.length - 1));
  }, [trigger, currentStep.fields]);

  const handleBack = () => setCurrentIdx((i) => Math.max(0, i - 1));

  const handleGenerate = async () => {
    setValidationError(null);

    // Validate every step that has fields before generating the PDF
    const stepsWithFields = STEPS.filter((s) => s.fields.length > 0);
    const failedSteps: string[] = [];

    for (const step of stepsWithFields) {
      const ok = await trigger(step.fields as (keyof FormValues)[], { shouldFocus: false });
      if (!ok) failedSteps.push(step.title);
    }

    if (failedSteps.length > 0) {
      // Navigate to the first step with errors
      const firstFailedIdx = STEPS.findIndex((s) => failedSteps.includes(s.title));
      if (firstFailedIdx >= 0) setCurrentIdx(firstFailedIdx);
      setValidationError(
        `Preencha os campos obrigatórios antes de gerar o PDF. Etapas com pendências: ${failedSteps.join(", ")}.`
      );
      return;
    }

    setGenerating(true);
    try {
      const values = getValues();
      const bytes = await generateFichaPdf(values);
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
      pdfBlobRef.current = blob;
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      clearDraft();
      setPhase("success");
    } catch (e) {
      console.error(e);
      alert("Não foi possível gerar o PDF. Tente novamente.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!pdfBlobRef.current) return;
    const v = getValues();
    // Normaliza um token: remove acentos, remove chars inválidos p/ nomes de
    // arquivo (Windows/Linux/macOS), colapsa espaços e substitui por "_".
    const norm = (s: string) =>
      (s ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[\\/:*?"<>|]/g, "")
        .replace(/[^\p{L}\p{N}\s._-]+/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/\s/g, "_");
    const today = new Date();
    const dd = String(today.getDate()).padStart(2, "0");
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const aaaa = today.getFullYear();
    const date = `${aaaa}-${mm}-${dd}`;
    let evento = norm(v.tematica);
    const nome = norm(v.nomeCompleto);
    const build = () =>
      [date, evento, nome].filter(Boolean).join("-") + ".pdf";
    // Máx. 180 chars — reduz apenas o evento se necessário.
    let filename = build();
    if (filename.length > 180 && evento) {
      const overflow = filename.length - 180;
      evento = evento.slice(0, Math.max(1, evento.length - overflow)).replace(/_+$/, "");
      filename = build();
    }
    const url = URL.createObjectURL(pdfBlobRef.current);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (!pdfUrl) return;
    const w = window.open(pdfUrl, "_blank");
    if (w) w.addEventListener("load", () => w.print());
  };

  const handleReset = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    clearDraft();
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    pdfBlobRef.current = null;
    setPdfUrl(null);
    setValidationError(null);
    reset(defaultFormValues);
    setCurrentIdx(0);
    lastSavedIdxRef.current = 0;
    currentIdxRef.current = 0;
    setConfirmed(false);
    setPhase("form");
  };

  const toggleTheme = () => {
    setTheme((t) => {
      const nxt = t === "navy" ? "gray" : "navy";
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("theme-gray", nxt === "gray");
      }
      return nxt;
    });
  };

  return (
    <FormProvider {...methods}>
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-4 p-4 sm:p-6 lg:p-8">
        <div className="w-full overflow-x-auto">
          <p
            className="diopi-heading whitespace-nowrap text-center text-sm font-semibold sm:text-base"
            style={{ color: "#FFDE21" }}
          >
            Centro Integrado de Controle e Comando Nacional – DIOPI
          </p>
        </div>
        <div className="flex flex-col gap-6 lg:flex-row">
        <div className="lg:w-80 lg:shrink-0">
          <Sidebar
            currentId={currentStep.id}
            completed={completed}
            progress={progress}
            onNavigate={goTo}
          />
        </div>

        <main className="glass flex flex-1 flex-col rounded-2xl p-5 sm:p-8">
          {phase === "form" ? (
            <>
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                    Etapa {currentIdx + 1} de {STEPS.length}
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">
                    {currentStep.title}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {currentStep.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="btn-shine flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1.5 text-xs font-semibold text-foreground"
                  aria-label="Alternar tema"
                >
                  {theme === "navy" ? (
                    <>
                      <Sun className="h-4 w-4" /> Tema Cinza
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4" /> Tema Azul
                    </>
                  )}
                </button>
              </div>

              <div className="flex-1">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentStep.id}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.25 }}
                  >
                    {currentStep.id === "evento" && <StepEvento />}
                    {currentStep.id === "pessoais" && <StepPessoais />}
                    {currentStep.id === "contato" && <StepContato />}
                    {currentStep.id === "funcionais" && <StepFuncionais />}
                    {currentStep.id === "academicos" && <StepAcademicos />}
                    {currentStep.id === "auxilios" && <StepAuxilios />}
                    {currentStep.id === "bancarios" && <StepBancarios />}
                    {currentStep.id === "deslocamento" && <StepDeslocamento />}
                    {currentStep.id === "revisao" && (
                      <Review values={currentValues} onEdit={goTo} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-8 flex flex-col-reverse gap-3 border-t border-border/50 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={currentIdx === 0}
                  className="btn-shine flex items-center justify-center gap-2 rounded-full border border-border bg-secondary/40 px-5 py-2.5 text-sm font-semibold text-foreground disabled:opacity-40"
                >
                  <ArrowLeft className="h-4 w-4" /> Voltar
                </button>

                {!isReview ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="btn-shine flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-primary-foreground"
                  >
                    Próximo <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <div className="flex flex-col items-stretch gap-3">
                    {validationError && (
                      <div className="flex items-start gap-2 rounded-lg border border-red-500 bg-red-950/60 px-4 py-3 text-sm font-medium text-red-300">
                        <span className="mt-0.5 shrink-0 text-red-400">⚠</span>
                        <span>{validationError}</span>
                      </div>
                    )}
                    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                      <label
                        className={cn(
                          "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
                          theme === "gray"
                            ? "border-black bg-black text-white"
                            : "border-border bg-secondary/40 text-foreground",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={confirmed}
                          onChange={(e) => setConfirmed(e.target.checked)}
                          className={cn(
                            "h-4 w-4",
                            theme === "gray" ? "accent-red-600" : "accent-primary",
                          )}
                        />
                        Confirmo que todos os dados estão corretos
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={!confirmed || generating}
                        className={cn(
                          "btn-shine flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-white transition",
                          confirmed
                            ? "bg-destructive pulse-ready"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {generating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" /> Gerando…
                          </>
                        ) : (
                          <>
                            <FileText className="h-4 w-4" /> Exportar Relatório PDF
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <SuccessScreen
              blob={pdfBlobRef.current}
              onDownload={handleDownload}
              onPrint={handlePrint}
              onReset={handleReset}
              onBackToEdit={() => setPhase("form")}
            />
          )}
        </main>
        </div>
      </div>
    </FormProvider>
  );
}

function SuccessScreen({
  blob,
  onDownload,
  onPrint,
  onReset,
  onBackToEdit,
}: {
  blob: Blob | null;
  onDownload: () => void;
  onPrint: () => void;
  onReset: () => void;
  onBackToEdit: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-1 flex-col gap-6"
    >
      <div className="flex items-center gap-3">
        <CheckCircle2 className="h-10 w-10 text-accent" />
        <div>
          <h2 className="text-2xl font-bold text-foreground">Ficha gerada com sucesso!</h2>
          <p className="text-sm text-muted-foreground">
            Faça o download ou imprima o documento oficial.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          onClick={onDownload}
          className="btn-shine flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700"
        >
          <Download className="h-4 w-4" /> Baixar PDF
        </button>
        <button
          onClick={onPrint}
          className="btn-shine flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <Printer className="h-4 w-4" /> Imprimir
        </button>
        <button
          onClick={onReset}
          className="btn-shine flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <RotateCcw className="h-4 w-4" /> Nova ficha
        </button>
        <button
          onClick={onBackToEdit}
          className="btn-shine flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-5 py-2.5 text-sm font-semibold text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar para edição
        </button>
      </div>

      <div className="flex flex-col items-center gap-2">
        <a
          href="https://www.gov.br/pt-br"
          target="_blank"
          rel="noreferrer"
          className="btn-shine flex h-14 w-[300px] items-center justify-center gap-3 rounded-full border border-slate-200 bg-white px-6 text-base font-bold text-slate-900 shadow-lg transition hover:shadow-xl"
          aria-label="Acessar o portal Gov.br"
        >
          <img src={govLogoAsset.url} alt="Gov.br" className="h-7 w-auto object-contain" />
          <span>Acessar Gov.br</span>
        </a>
        <p className="rounded-lg bg-black px-4 py-2 text-center text-sm font-bold text-yellow-300 shadow-md ring-2 ring-yellow-400/70">
          Após baixar o arquivo, acesse o GOV.BR para assinar eletronicamente.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl border-2 border-yellow-400 bg-black p-4 shadow-md">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-yellow-300" />
        <p className="text-sm font-semibold text-yellow-100">
          Por questões de segurança e conformidade com a <strong>LGPD (Lei nº 13.709/2018)</strong>,
          <strong className="text-yellow-300"> nenhuma informação foi armazenada</strong>. Os dados existiram apenas
          durante esta sessão e serão descartados ao iniciar uma nova ficha.
        </p>
      </div>

      <div className="glass-soft flex-1 overflow-hidden rounded-xl">
        {blob ? <PdfCanvasPreview blob={blob} /> : null}
      </div>
    </motion.div>
  );
}