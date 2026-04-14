import fs from "fs";
import path from "path";
import mammoth from "mammoth";

/**
 * @param {string} filePath absolute path to file on disk
 * @param {string} originalName original filename (for extension)
 */
export async function extractResumeTextFromFile(filePath, originalName) {
  const ext = path.extname(originalName || filePath).toLowerCase();
  const buf = await fs.promises.readFile(filePath);

  if (ext === ".pdf") {
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buf });
    try {
      const result = await parser.getText();
      return String(result.text || "").trim();
    } finally {
      await parser.destroy?.();
    }
  }

  if (ext === ".docx") {
    const { value } = await mammoth.extractRawText({ buffer: buf });
    return String(value || "").trim();
  }

  const err = new Error(
    "Only PDF and Word (.docx) resumes are supported for AI analysis."
  );
  err.code = "UNSUPPORTED_RESUME_FORMAT";
  throw err;
}
