/**
 * Browser-only PDF text extraction using pdfjs-dist.
 * @param {File | Blob} file
 * @returns {Promise<string>}
 */
export async function parsePdf(file) {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing runs in the browser only.");
  }
  const pdfjsLib = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
  }

  const buffer = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const lines = [];
    for (const item of content.items) {
      if ("str" in item && typeof item.str === "string") {
        lines.push(item.str);
      }
    }
    pages.push(lines.join(" ").replace(/\s+/g, " ").trim());
  }
  return pages.filter(Boolean).join("\n\n").trim();
}
