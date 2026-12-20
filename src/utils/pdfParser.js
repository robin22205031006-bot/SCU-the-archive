/** Browser-only PDF text extraction using pdfjs-dist (loaded lazily). */
export async function parsePdf(file) {
  if (typeof window === "undefined") {
    throw new Error("PDF parsing is only available in the browser.");
  }
  const pdfjsLib = await import("pdfjs-dist");
  const workerUrl = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  if (pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  const pages = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean)
      .join(" ");
    if (lines.trim()) pages.push(lines.trim());
  }

  return pages.join("\n\n").trim();
}
