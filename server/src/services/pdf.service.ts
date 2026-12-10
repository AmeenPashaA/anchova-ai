import fs from "node:fs/promises";
import pdf from "pdf-parse";

export type ExtractedPdf = {
  text: string;
  pageCount: number;
};

export async function extractPdfText(filePath: string): Promise<ExtractedPdf> {
  const buffer = await fs.readFile(filePath);
  const result = await pdf(buffer);
  return {
    text: result.text ?? "",
    pageCount: result.numpages ?? 0,
  };
}
