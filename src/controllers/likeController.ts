
import { Response } from "express";
import db from "../database/database";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

/**
 * POST /api/likes/:postId
 *
 * Curte uma publicação e notifica seu autor.
 */
export async function likePost(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  const postId = Number(req.params.postId);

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

    const existingLike = db.prepare(`
      SELECT id FROM likes
      WHERE user_id = ? AND post_id = ?
    `).get(userId, postId);

    if (existingLike) {
      res.status(409).json({
        message: "Você já curtiu esta publicação",
      });
      return;
    }

    db.prepare(`
      INSERT INTO likes (user_id, post_id)
      VALUES (?, ?)
    `).run(userId, postId);

    if (userId !== post.userId) {
      db.prepare(`
        INSERT INTO notifications (
          recipient_id,
          actor_id,
          type,
          post_id
        )
        VALUES (?, ?, 'like', ?)
      `).run(post.userId, userId, postId);
    }

    res.status(201).json({
      message: "Publicação curtida com sucesso",
    });
  } catch (error) {
    console.error("Erro ao curtir publicação:", error);

    res.status(500).json({
      message: "Erro ao curtir publicação",
    });
  }
}

/**
 * DELETE /api/likes/:postId
 *
 * Remove a curtida do usuário autenticado.
 */
export async function unlikePost(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  const userId = req.user?.id;
  const postId = Number(req.params.postId);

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

  try {
    const result = db.prepare(`
      DELETE FROM likes
      WHERE user_id = ? AND post_id = ?
    `).run(userId, postId);

    if (result.changes === 0) {
      res.status(404).json({
        message: "Curtida não encontrada",
      });
      return;
    }

    res.status(200).json({
      message: "Curtida removida com sucesso",
    });
  } catch (error) {
    console.error("Erro ao remover curtida:", error);

    res.status(500).json({
      message: "Erro ao remover curtida",
    });
  }
}

/**
 * GET /api/likes/:postId
 *
 * Lista as curtidas de uma publicação.
 */
export async function listPostLikes(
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

    const likes = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.profile_photo AS profilePhoto
      FROM likes
      INNER JOIN users ON users.id = likes.user_id
      WHERE likes.post_id = ?
      ORDER BY likes.id DESC
    `).all(postId);

    res.status(200).json({
  total: likes.length,
  likes,
  likedByMe: likes.some((like: any) => like.id === req.user?.id),
});
  } catch (error) {
    console.error("Erro ao listar curtidas:", error);

    res.status(500).json({
      message: "Erro ao listar curtidas",
    });
  }
}
/**
 * GET /api/likes/me
 *
 * Lista as publicações curtidas pelo usuário autenticado.
 */
export async function listMyLikedPosts(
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
      FROM likes
      INNER JOIN posts ON posts.id = likes.post_id
      INNER JOIN users ON users.id = posts.user_id
      WHERE likes.user_id = ?
      ORDER BY posts.created_at DESC, posts.id DESC
    `).all(userId);

    res.status(200).json({
      posts,
    });
  } catch (error) {
    console.error("Erro ao listar publicações curtidas:", error);

    res.status(500).json({
      message: "Erro ao listar publicações curtidas",
    });
  }
}