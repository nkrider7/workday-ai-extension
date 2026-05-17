import { parseDocx } from "./docxParser";
import { parsePdf } from "./pdfParser";
import { normalizeText } from "./normalize";

export async function extractTextFromFile(
  buffer: ArrayBuffer,
  mimeType: string
): Promise<string> {
  let raw: string;
  if (mimeType === "application/pdf" || mimeType.endsWith(".pdf")) {
    raw = await parsePdf(buffer);
  } else if (
    mimeType.includes("wordprocessingml") ||
    mimeType.includes("msword") ||
    mimeType.endsWith(".docx")
  ) {
    raw = await parseDocx(buffer);
  } else {
    throw new Error(`Unsupported file type: ${mimeType}`);
  }
  return normalizeText(raw);
}
