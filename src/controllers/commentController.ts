
import { Response } from "express";
import db from "../database/database";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

/**
 * POST /api/comments/:postId
 *
 * Cria um comentário e notifica o autor da publicação.
 */
export async function createComment(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  const postId = Number(req.params.postId);
  const { content } = req.body;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  if (!Number.isSafeInteger(postId) || postId <= 0) {
    res.status(400).json({
      message: "ID da publicação inválido",
    });
    return;
  }

  if (typeof content !== "string" || !content.trim()) {
    res.status(400).json({
      message: "O comentário não pode estar vazio",
    });
    return;
  }

  if (content.trim().length > 300) {
    res.status(400).json({
      message: "O comentário não pode ultrapassar 300 caracteres",
    });
    return;
  }

  try {
    const post = db.prepare(`
      SELECT id, user_id AS userId
      FROM posts
      WHERE id = ?
    `).get(postId) as { id: number; userId: number } | undefined;

    if (!post) {
      res.status(404).json({
        message: "Publicação não encontrada",
      });
      return;
    }

    const result = db.prepare(`
      INSERT INTO comments (user_id, post_id, content)
      VALUES (?, ?, ?)
    `).run(userId, postId, content.trim());

    if (userId !== post.userId) {
      db.prepare(`
        INSERT INTO notifications (
          recipient_id,
          actor_id,
          type,
          post_id
        )
        VALUES (?, ?, 'comment', ?)
      `).run(post.userId, userId, postId);
    }

    res.status(201).json({
      message: "Comentário publicado com sucesso",
      comment: {
        id: Number(result.lastInsertRowid),
        userId,
        postId,
        content: content.trim(),
      },
    });
  } catch (error) {
    console.error("Erro ao criar comentário:", error);

    res.status(500).json({
      message: "Erro ao criar comentário",
    });
  }
}

/**
 * GET /api/comments/:postId
 *
 * Lista os comentários de uma publicação.
 */
export async function listPostComments(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const postId = Number(req.params.postId);

  if (!Number.isSafeInteger(postId) || postId <= 0) {
    res.status(400).json({
      message: "ID da publicação inválido",
    });
    return;
  }

  try {
    const post = db.prepare(
      "SELECT id FROM posts WHERE id = ?"
    ).get(postId);

    if (!post) {
      res.status(404).json({
        message: "Publicação não encontrada",
      });
      return;
    }

    const comments = db.prepare(`
      SELECT
        comments.id,
        comments.user_id AS userId,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.profile_photo AS profilePhoto,
        comments.content,
        comments.created_at AS createdAt
      FROM comments
      INNER JOIN users ON users.id = comments.user_id
      WHERE comments.post_id = ?
      ORDER BY comments.created_at ASC, comments.id ASC
    `).all(postId);

    res.status(200).json({
      total: comments.length,
      comments,
    });
  } catch (error) {
    console.error("Erro ao listar comentários:", error);

    res.status(500).json({
      message: "Erro ao listar comentários",
    });
  }
}
