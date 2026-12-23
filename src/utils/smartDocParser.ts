import { parsePdf } from "@/utils/pdfParser";

export const SMART_INGEST_ACCEPT = ".pdf,.docx,.txt,.md,.json,text/plain,application/pdf";

export interface CombinedSmartIngestInput {
  sourceText: string;
  sourceLabel: string;
}

async function parseDocx(file: File): Promise<string> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) return "";
  return xml
    .replace(/<\/w:p>/g, "\n")
    .replace(/<w:tab\s*\/>/g, "\t")
    .replace(/<w:br\s*\/>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractFileText(file: File): Promise<string> {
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
): Promise<CombinedSmartIngestInput> {
  const sections: string[] = [];
  const labels: string[] = [];

  for (const file of files) {
    const text = (await extractFileText(file)).trim();
    if (text) {
      sections.push(`--- Source: ${file.name} ---\n${text}`);
      labels.push(file.name);
    }
  }

  const notes = directText.trim();
  if (notes) {
    sections.push(
      labels.length > 0 ? `--- Notes ---\n${notes}` : notes,
    );
    if (!sourceLabel.trim()) labels.push("Direct notes");
  }

  const resolvedLabel = sourceLabel.trim() || labels.join(", ") || "Story update";
  return {
    sourceText: sections.join("\n\n").trim(),
    sourceLabel: resolvedLabel,
  };
}
