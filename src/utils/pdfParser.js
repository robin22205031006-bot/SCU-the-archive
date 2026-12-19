/**
 * Browser-only PDF text extractor powered by pdfjs-dist.
 * Dynamically imports pdfjs-dist so SSR bundles never evaluate browser globals.
 */
export async function parsePdf(file) {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing is only available in the browser.");
  }

  const [pdfjs, workerModule] = await Promise.all([
    import("pdfjs-dist"),
    import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
  ]);

  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data: bytes });
  const doc = await loadingTask.promise;

  try {
    const pages = [];
    for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const lines = [];
      let currentLine = "";

      for (const item of content.items) {
        if (!("str" in item)) continue;
        currentLine += item.str;
        if (item.hasEOL) {
          lines.push(currentLine.trimEnd());
          currentLine = "";
        } else if (item.str && !item.str.endsWith(" ")) {
          currentLine += " ";
        }
      }
      if (currentLine.trim()) {
        lines.push(currentLine.trimEnd());
      }

      const pageText = lines.join("\n").trim();
      if (pageText) pages.push(pageText);
    }
    return pages.join("\n\n");
  } finally {
    await doc.destroy().catch(() => {});
  }
}
