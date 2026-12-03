
import multer from "multer";

// Tipos de imagem permitidos.
const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Configuração do recebimento de fotos.
const upload = multer({
  // Mantém o arquivo temporariamente na memória.
  storage: multer.memoryStorage(),

  // Limita o tamanho a 5 MB.
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  // Verifica o tipo informado no envio.
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(new Error("Formato de imagem não permitido"));
      return;
    }

    callback(null, true);
  },
});

// Recebe somente um arquivo no campo "photo".
export const profilePhotoUpload = upload.single("photo");
