import JSZip from "jszip";
import { parsePdf } from "./pdfParser.js";

/**
 * Browser-safe document text extractor for Smart Lore Ingest.
 * Supports .pdf (existing pdfjs parser), .docx (jszip + word/document.xml),
 * .txt, and .md files, plus direct written text combined cleanly.
 */
export const SMART_INGEST_ACCEPT =
  ".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown";

const WORD_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

function normalizeNewlines(text: string): string {
  return text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function xmlParagraphsToText(xmlString: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, "application/xml");
  const parseErr = doc.querySelector("parsererror");
  if (parseErr) throw new Error("Could not read the DOCX XML content.");

  const lines: string[] = [];
  const paragraphs = Array.from(doc.getElementsByTagNameNS(WORD_NS, "p"));
  if (paragraphs.length === 0) {
    // Fallback if namespace prefix differs.
    const fallback = doc.getElementsByTagName("w:p");
    for (let i = 0; i < fallback.length; i++) {
      const t = (fallback[i]?.textContent ?? "").trim();
      if (t) lines.push(t);
    }
    return lines.join("\n\n");
  }

  for (const p of paragraphs) {
    const runs: string[] = [];
    const walker = doc.createTreeWalker(p, NodeFilter.SHOW_ELEMENT);
    let node = walker.nextNode() as Element | null;
    while (node) {
      const ln = node.localName;
      if (ln === "t") runs.push(node.textContent ?? "");
      else if (ln === "tab") runs.push(" ");
      else if (ln === "br" || ln === "cr") runs.push("\n");
      node = walker.nextNode() as Element | null;
    }
    const line = runs.join("").replace(/[ \t]+\n/g, "\n").trim();
    if (line) lines.push(line);
  }
  return lines.join("\n\n");
}

export async function parseDocx(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const parts: string[] = [];

  const mainXml = zip.file("word/document.xml");
  if (!mainXml) {
    throw new Error(`"${file.name}" does not look like a valid .docx document.`);
  }
  const mainText = xmlParagraphsToText(await mainXml.async("string"));
  if (mainText) parts.push(mainText);

  // Include footnotes/endnotes if present (story lore docs often put canon notes there).
  for (const extraPath of ["word/footnotes.xml", "word/endnotes.xml"]) {
    const f = zip.file(extraPath);
    if (!f) continue;
    try {
      const extraText = xmlParagraphsToText(await f.async("string"));
      if (extraText) parts.push(extraText);
    } catch {
      /* ignore optional note stream errors */
    }
  }

  const combined = normalizeNewlines(parts.join("\n\n"));
  if (!combined) {
    throw new Error(`No readable text was found inside "${file.name}".`);
  }
  return combined;
}

export async function readSmartIngestFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".doc") && !lower.endsWith(".docx")) {
    throw new Error(
      `"${file.name}" is an older binary .doc file. Please save it as .docx or .pdf, or paste the text directly.`,
    );
  }
  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    const text = normalizeNewlines(await parsePdf(file));
    if (!text) throw new Error(`No readable text was found inside "${file.name}".`);
    return text;
  }
  if (
    lower.endsWith(".docx") ||
    file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return parseDocx(file);
  }
  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    file.type.startsWith("text/")
  ) {
    const text = normalizeNewlines(await file.text());
    if (!text) throw new Error(`"${file.name}" is empty.`);
    return text;
  }
  throw new Error(
    `Unsupported file type for "${file.name}". Use .docx, .pdf, .txt, .md, or write directly.`,
  );
}

export interface CombinedIngestInput {
  sourceLabel: string;
  sourceText: string;
  fileNames: string[];
  hasDirectText: boolean;
}

export async function combineSmartIngestInputs(
  files: readonly File[],
  directText: string,
  customLabel?: string,
): Promise<CombinedIngestInput> {
  const sections: string[] = [];
  const fileNames: string[] = [];

  for (const file of files) {
    const body = await readSmartIngestFile(file);
    fileNames.push(file.name);
    sections.push(files.length > 1 || directText.trim() ? `[Source: ${file.name}]\n${body}` : body);
  }

  const typed = normalizeNewlines(directText);
  if (typed) {
    sections.push(files.length > 0 ? `[Source: Direct note]\n${typed}` : typed);
  }

  const sourceText = normalizeNewlines(sections.join("\n\n"));
  const defaultLabel =
    fileNames.length === 1 && !typed
      ? fileNames[0]!
      : fileNames.length > 0
        ? `${fileNames.join(", ")}${typed ? " + notes" : ""}`
        : "Direct story note";
  const sourceLabel = (customLabel?.trim() || defaultLabel).slice(0, 280);

  return {
    sourceLabel,
    sourceText,
    fileNames,
    hasDirectText: Boolean(typed),
  };
}
