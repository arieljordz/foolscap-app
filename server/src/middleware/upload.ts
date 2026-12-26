import multer from "multer";
import { MAX_UPLOAD_BYTES } from "../limits.js";

/** Reads one uploaded file, in a form field named "file", into memory. */
export const uploadFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  defParamCharset: "utf8", // keep accents and other scripts in file names
}).single("file");
