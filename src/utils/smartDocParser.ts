import { parsePdf } from "./pdfParser";

export const SMART_INGEST_ACCEPT =
  ".pdf,.docx,.txt,.md,.json,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown";

async function parseDocx(file: File): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const docXml = await zip.file("word/document.xml")?.async("string");
  if (!docXml) {
    throw new Error(`Could not read document text from ${file.name}.`);
  }
  const withBreaks = docXml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:br[^>]*\/>/g, "\n")
    .replace(/<w:tab[^>]*\/>/g, "\t")
    .replace(/<[^>]+>/g, "");
  return withBreaks
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function readSmartFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    return parsePdf(file);
  }
  if (
    lower.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return parseDocx(file);
  }
  return (await file.text()).trim();
}

export async function combineSmartIngestInputs(
  files: File[],
  directText: string,
  sourceLabel: string,
): Promise<{ sourceText: string; sourceLabel: string }> {
  const sections: string[] = [];
  const labels: string[] = [];

  for (const file of files) {
    const text = await readSmartFile(file);
    if (text) {
      sections.push(`--- Source: ${file.name} ---\n${text}`);
      labels.push(file.name);
    }
  }

  const trimmedDirect = directText.trim();
  if (trimmedDirect) {
    sections.push(labels.length ? `--- Direct Notes ---\n${trimmedDirect}` : trimmedDirect);
    if (!labels.length) labels.push("Direct story notes");
  }

  const resolvedLabel = sourceLabel.trim() || labels.join(", ") || "Smart ingest update";

  return {
    sourceText: sections.join("\n\n").trim(),
    sourceLabel: resolvedLabel,
  };
}
