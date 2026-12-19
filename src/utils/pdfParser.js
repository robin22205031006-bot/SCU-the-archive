/**
 * Browser-only PDF text extractor using pdfjs-dist.
 * Dynamically imports pdfjs-dist so SSR bundles never touch browser-only globals.
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function parsePdf(file) {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing is only supported in the browser.");
  }
  const pdfjsLib = await import("pdfjs-dist");
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    const workerModule = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
  }

  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const doc = await loadingTask.promise;
  const pages = [];

  for (let i = 1; i <= doc.numPages; i += 1) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (text) pages.push(text);
  }

  return pages.join("\n\n");
}
