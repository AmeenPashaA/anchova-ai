import fs from "node:fs/promises";
import pdf from "pdf-parse";

export type ExtractedPdf = {
  text: string;
  pageCount: number;
};

export async function extractPdfText(filePath: string): Promise<ExtractedPdf> {
  // pdf-parse mutates its input and mishandles pooled Buffers (non-zero byteOffset).
  // It can also throw flaky pdf.js errors ("Command token too long", "bad XRef") under load.
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const buffer = Buffer.from(await fs.readFile(filePath));
      const result = await pdf(buffer);
      return {
        text: result.text ?? "",
        pageCount: result.numpages ?? 0,
      };
    } catch (err) {
      lastError = err;
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 150 * attempt));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("PDF text extraction failed");
}
