import { parsePdf } from "@/utils/pdfParser";

export const SMART_INGEST_ACCEPT = ".docx,.pdf,.txt,.md,.json,application/pdf,text/plain";

async function parseDocx(file: File): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) {
    throw new Error(`Could not read document text from ${file.name}.`);
  }
  return xml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:tab\/>/g, "\t")
    .replace(/<w:br\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function readStoryFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    return parsePdf(file);
  }
  if (lower.endsWith(".docx")) {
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
    const content = await readStoryFile(file);
    if (content) {
      sections.push(`=== FILE: ${file.name} ===\n${content}`);
      labels.push(file.name);
    }
  }

  const trimmedDirect = directText.trim();
  if (trimmedDirect) {
    sections.push(trimmedDirect);
  }

  const resolvedLabel =
    sourceLabel.trim() ||
    (labels.length > 0 ? labels.join(", ") : trimmedDirect ? "Direct story note" : "Untitled");

  return {
    sourceText: sections.join("\n\n").trim(),
    sourceLabel: resolvedLabel,
  };
}
