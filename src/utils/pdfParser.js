/**
 * Browser-only PDF text extractor powered by pdfjs-dist.
 * @param {File | Blob} file
 * @returns {Promise<string>}
 */
export async function parsePdf(file) {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing is only available in the browser.");
  }
  const [pdfjs, workerMod] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;

  const data = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  try {
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const lines = content.items
        .map((item) => ("str" in item && typeof item.str === "string" ? item.str : ""))
        .filter(Boolean);
      pages.push(lines.join(" ").replace(/\s+/g, " ").trim());
    }
    return pages.filter(Boolean).join("\n\n").trim();
  } finally {
    await doc.destroy().catch(() => {});
  }
}
