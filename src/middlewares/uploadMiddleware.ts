
import multer from "multer";
import type { RequestHandler } from "express";

// Tipos de imagem permitidos.
const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Configuração do recebimento de fotos.
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(new Error("Formato de imagem não permitido"));
      return;
    }

    callback(null, true);
  },
});

// Cria um middleware de upload com tratamento de erros.
function createPhotoUpload(): RequestHandler {
  const uploadSinglePhoto = upload.single("photo");

  return (req, res, next) => {
    uploadSinglePhoto(req, res, (error: unknown) => {
      if (!error) {
        next();
        return;
      }

      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          res.status(413).json({
            message: "A imagem não pode ultrapassar 5 MB",
          });
          return;
        }

        res.status(400).json({
          message: "Erro no envio da imagem",
        });
        return;
      }

      if (
        error instanceof Error &&
        error.message === "Formato de imagem não permitido"
      ) {
        res.status(400).json({
          message: "Formato de imagem não permitido",
        });
        return;
      }

      next(error);
    });
  };
}

// Upload de foto de perfil.
export const profilePhotoUpload = createPhotoUpload();

// Upload de foto de publicação.
export const postPhotoUpload = createPhotoUpload();
