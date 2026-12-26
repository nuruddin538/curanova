import multer from "multer";
import type { Request, Response, NextFunction } from "express";

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const isPdfMimeType = file.mimetype === "application/pdf";
    const hasPdfExtension = /\.pdf$/i.test(file.originalname);

    if (!isPdfMimeType || !hasPdfExtension) {
      callback(new Error("Only PDF files are allowed."));
      return;
    }

    callback(null, true);
  },
});

export const uploadPdf = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  pdfUpload.single("file")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        res.status(413).json({
          success: false,
          message: "PDF file size cannot exceed 10 MB.",
        });
        return;
      }

      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    if (error instanceof Error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }

    next();
  });
};
