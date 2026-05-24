import multer from "multer";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];
    const lower = file.originalname.toLowerCase();
    const ok =
      allowed.includes(file.mimetype) ||
      lower.endsWith(".pdf") ||
      lower.endsWith(".docx") ||
      lower.endsWith(".txt");

    if (!ok) {
      cb(new Error("Only PDF, DOCX, and TXT resumes are supported"));
      return;
    }
    cb(null, true);
  },
});

export const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});
