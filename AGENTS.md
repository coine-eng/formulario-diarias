<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep PDF-only banking fallbacks in `src/lib/pdf-generator.ts`; form values and validation must remain unchanged so optional DVs stay empty in the form.
- Verify PDF banking rules with `bun test src/lib/pdf-generator.test.js`; rendering tests exercise the generator and field bounds without network dependencies.
- Render the on-screen PDF preview with `pdfjs-dist` (legacy build, dynamically imported in an effect) in `PdfCanvasPreview.tsx`, never an `<iframe>`; Chrome blocks embedded blob PDFs and pdf.js needs browser globals.
