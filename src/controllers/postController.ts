
import { Response } from "express";
import db from "../database/database";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * POST /api/posts
 *
 * Cria uma publicação com uma foto e uma legenda.
 */
export async function createPost(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  if (!req.file) {
    res.status(400).json({
      message: "Nenhuma imagem foi enviada",
    });
    return;
  }

  const caption = req.body.caption;

  if (typeof caption !== "string" || !caption.trim()) {
    res.status(400).json({
      message: "A legenda é obrigatória",
    });
    return;
  }

  if (caption.length > 40) {
    res.status(400).json({
      message: "A legenda não pode ultrapassar 40 caracteres",
    });
    return;
  }

  const buffer = req.file.buffer;

  // Verifica a assinatura real do arquivo.
  const isJpeg =
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );

  const isWebp =
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";

  if (!isJpeg && !isPng && !isWebp) {
    res.status(400).json({
      message: "O arquivo enviado não é uma imagem JPG, PNG ou WEBP válida",
    });
    return;
  }

  const extension = isJpeg ? ".jpg" : isPng ? ".png" : ".webp";

  const uploadDirectory = path.resolve(process.cwd(), "uploads", "posts");
  const filename = `${randomUUID()}${extension}`;
  const filePath = path.join(uploadDirectory, filename);
  const imageUrl = `/uploads/posts/${filename}`;

  try {
    // Verifica se o usuário ainda existe.
    const user = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(userId);

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    // Cria a pasta caso ainda não exista.
    await fs.mkdir(uploadDirectory, { recursive: true });

    // Salva a imagem.
    await fs.writeFile(filePath, buffer);

    try {
      // Registra a publicação no banco.
      const result = db.prepare(`
        INSERT INTO posts (user_id, image_path, caption)
        VALUES (?, ?, ?)
      `).run(userId, imageUrl, caption.trim());

      res.status(201).json({
        message: "Publicação criada com sucesso",
        post: {
          id: Number(result.lastInsertRowid),
          userId,
          image: imageUrl,
          caption: caption.trim(),
        },
      });
    } catch (error) {
      // Remove a imagem se o registro no banco falhar.
      await fs.unlink(filePath).catch(() => {});
      throw error;
    }
  } catch (error) {
    console.error("Erro ao criar publicação:", error);

    res.status(500).json({
      message: "Erro ao criar publicação",
    });
  }
}

/**
 * GET /api/posts
 *
 * Lista todas as publicações, da mais recente para a mais antiga.
 */
export async function listPosts(
  _req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  try {
    const posts = db.prepare(`
      SELECT
        posts.id,
        posts.user_id AS userId,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.profile_photo AS profilePhoto,
        posts.image_path AS image,
        posts.caption,
        posts.created_at AS createdAt
      FROM posts
      INNER JOIN users ON users.id = posts.user_id
      ORDER BY posts.created_at DESC, posts.id DESC
    `).all();

    res.status(200).json({
      posts,
    });
  } catch (error) {
    console.error("Erro ao listar publicações:", error);

    res.status(500).json({
      message: "Erro ao listar publicações",
    });
  }
}


/**
 * GET /api/posts/:id
 *
 * Busca uma publicação específica pelo ID.
 */
export function getPostById(
  req: AuthenticatedRequest,
  res: Response
): void {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: "ID da publicação inválido",
      });
      return;
    }

    const post = db.prepare(`
      SELECT
        posts.id,
        posts.user_id AS userId,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.profile_photo AS profilePhoto,
        posts.image_path AS image,
        posts.caption,
        posts.created_at AS createdAt
      FROM posts
      INNER JOIN users ON users.id = posts.user_id
      WHERE posts.id = ?
    `).get(id);

    if (!post) {
      res.status(404).json({
        message: "Publicação não encontrada",
      });
      return;
    }

    res.status(200).json({
      post,
    });
  } catch (error) {
    console.error("Erro ao buscar publicação:", error);

    res.status(500).json({
      message: "Erro ao buscar publicação",
    });
  }
}
