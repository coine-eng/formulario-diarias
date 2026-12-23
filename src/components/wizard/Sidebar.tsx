import { motion } from "framer-motion";
import { Check, CircleDot, Circle } from "lucide-react";
import { STEPS, type StepId } from "@/lib/form-schema";
import { cn } from "@/lib/utils";
import brasao from "@/assets/brasao.png.asset.json";

type Props = {
  currentId: StepId;
  completed: Set<StepId>;
  progress: number;
  onNavigate: (id: StepId) => void;
};

export function Sidebar({ currentId, completed, progress, onNavigate }: Props) {
  return (
    <aside className="glass sticky top-4 flex h-fit w-full max-w-full flex-col gap-6 rounded-2xl p-5 lg:max-w-xs">
      <header className="flex items-center gap-3">
        <img src={brasao.url} alt="Brasão da República" className="h-11 w-11 shrink-0" />
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-foreground">
            MINISTÉRIO DA JUSTIÇA E SEGURANÇA PÚBLICA
          </p>
          <h1 className="truncate text-sm font-semibold text-foreground/90">
            SENASP – Ficha de Inscrição – Passagens e Diárias
          </h1>
        </div>
      </header>

      <div>
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>Progresso</span>
          <span className="font-bold text-foreground">{Math.round(progress)}%</span>
        </div>
        <div className="relative h-2 w-full overflow-hidden rounded-full bg-muted/40">
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, #ef4444 0%, #f97316 25%, #eab308 50%, #84cc16 75%, #22c55e 100%)",
            }}
          />
          <motion.div
            aria-hidden
            className="absolute inset-y-0 right-0 bg-muted/70 backdrop-blur-sm"
            initial={{ width: "100%" }}
            animate={{ width: `${Math.max(0, 100 - progress)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {completed.size} de {STEPS.length - 1} etapas concluídas
        </p>
      </div>

      <nav className="flex flex-col gap-1">
        {STEPS.map((step, idx) => {
          const isDone = completed.has(step.id);
          const isCurrent = step.id === currentId;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => onNavigate(step.id)}
              className={cn(
                "group flex items-start gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left transition",
                "hover:border-border/60 hover:bg-secondary/40",
                isCurrent && "border-primary/40 bg-primary/10",
              )}
            >
              <span className="mt-0.5 shrink-0">
                {isDone ? (
                  <Check className="h-4 w-4 text-accent" />
                ) : isCurrent ? (
                  <CircleDot className="h-4 w-4 text-primary" />
                ) : (
                  <Circle className="h-4 w-4 text-muted-foreground/70" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={cn(
                      "truncate text-sm font-semibold",
                      isCurrent ? "text-foreground" : "text-foreground/85",
                    )}
                  >
                    {step.title}
                  </span>
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {step.subtitle}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <p className="mt-auto rounded-lg border border-border/50 bg-muted/30 p-3 text-[11px] leading-relaxed text-muted-foreground">
        🔒 Em conformidade com a LGPD, nenhum dado é enviado para servidores. Um rascunho
        temporário é mantido apenas nesta aba durante o preenchimento e descartado ao
        concluir ou iniciar uma nova ficha.
      </p>
    </aside>
  );
}