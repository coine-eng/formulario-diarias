import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

type Status = "loading" | "ready" | "error";

/**
 * Desenha a ficha em <canvas> com pdf.js, sem depender do leitor de PDF
 * embutido do navegador (que pode ser bloqueado dentro de iframes).
 */
export function PdfCanvasPreview({ blob }: { blob: Blob }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;
    setStatus("loading");

    (async () => {
      try {
        const [pdfjs, worker] = await Promise.all([
          import("pdfjs-dist/legacy/build/pdf.mjs"),
          import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const doc = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
        const canvases: HTMLCanvasElement[] = [];
        const scale = Math.min(3, Math.max(2, window.devicePixelRatio * 1.5));
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.className = "mx-auto block h-auto w-full max-w-[900px] bg-white shadow-md";
          canvas.setAttribute("role", "img");
          canvas.setAttribute("aria-label", "Pré-visualização da ficha");
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas indisponível");
          await page.render({ canvasContext: ctx, viewport }).promise;
          canvases.push(canvas);
        }
        await doc.destroy();
        if (cancelled) return;
        container.replaceChildren(...canvases);
        setStatus("ready");
      } catch (e) {
        console.error(e);
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      container.replaceChildren();
    };
  }, [blob]);

  return (
    <div className="relative h-[70vh] w-full overflow-auto bg-neutral-200 p-3">
      {status === "loading" && (
        <p className="absolute inset-0 flex items-center justify-center gap-2 text-sm font-medium text-neutral-700">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando pré-visualização…
        </p>
      )}
      {status === "error" && (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm font-medium text-neutral-800">
          Não foi possível exibir a pré-visualização. Use o botão "Baixar PDF" para abrir a ficha.
        </p>
      )}
      <div ref={containerRef} className="flex flex-col gap-3" />
    </div>
  );
}
