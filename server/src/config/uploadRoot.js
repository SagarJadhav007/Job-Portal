import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Directory where resume files are stored (multer disk storage). */
export const UPLOAD_ROOT = path.join(__dirname, "../../uploads");
