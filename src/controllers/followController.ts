
import { Response } from "express";
import db from "../database/database";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

/**
 * POST /api/follows/:id
 *
 * Faz o usuário autenticado seguir outro usuário
 * e cria uma notificação para a pessoa seguida.
 */
export function followUser(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = req.user?.id;
  const followingId = Number(req.params.id);

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  if (!Number.isSafeInteger(followingId) || followingId <= 0) {
    res.status(400).json({
      message: "ID de usuário inválido",
    });
    return;
  }

  if (userId === followingId) {
    res.status(400).json({
      message: "Você não pode seguir a si mesmo",
    });
    return;
  }

  try {
    const user = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(followingId);

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    const existingFollow = db.prepare(
      "SELECT id FROM follows WHERE follower_id = ? AND following_id = ?"
    ).get(userId, followingId);

    if (existingFollow) {
      res.status(409).json({
        message: "Você já segue este usuário",
      });
      return;
    }

    db.prepare(
      "INSERT INTO follows (follower_id, following_id) VALUES (?, ?)"
    ).run(userId, followingId);

    db.prepare(`
      INSERT INTO notifications (
        recipient_id,
        actor_id,
        type
      )
      VALUES (?, ?, 'follow')
    `).run(followingId, userId);

    res.status(201).json({
      message: "Usuário seguido com sucesso",
    });
  } catch (error) {
    console.error("Erro ao seguir usuário:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * DELETE /api/follows/:id
 *
 * Deixa de seguir um usuário.
 */
export function unfollowUser(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = req.user?.id;
  const followingId = Number(req.params.id);

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  if (!Number.isSafeInteger(followingId) || followingId <= 0) {
    res.status(400).json({
      message: "ID de usuário inválido",
    });
    return;
  }

  try {
    const result = db.prepare(
      "DELETE FROM follows WHERE follower_id = ? AND following_id = ?"
    ).run(userId, followingId);

    if (result.changes === 0) {
      res.status(404).json({
        message: "Você não segue este usuário",
      });
      return;
    }

    res.status(200).json({
      message: "Você deixou de seguir este usuário",
    });
  } catch (error) {
    console.error("Erro ao deixar de seguir usuário:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * GET /api/follows/followers
 *
 * Lista quem segue o usuário autenticado.
 */
export function listMyFollowers(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  try {
    const followers = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.bio,
        users.profile_photo AS profilePhoto,
        users.neurodivergent
      FROM follows
      INNER JOIN users ON users.id = follows.follower_id
      WHERE follows.following_id = ?
      ORDER BY follows.created_at DESC
    `).all(userId);

    res.status(200).json(followers);
  } catch (error) {
    console.error("Erro ao listar seguidores:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * GET /api/follows/following
 *
 * Lista quem o usuário autenticado segue.
 */
export function listMyFollowing(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  try {
    const following = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.bio,
        users.profile_photo AS profilePhoto,
        users.neurodivergent
      FROM follows
      INNER JOIN users ON users.id = follows.following_id
      WHERE follows.follower_id = ?
      ORDER BY follows.created_at DESC
    `).all(userId);

    res.status(200).json(following);
  } catch (error) {
    console.error("Erro ao listar usuários seguidos:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * GET /api/follows/:id/followers
 *
 * Lista os seguidores de outro usuário.
 */
export function listUserFollowers(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = Number(req.params.id);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    res.status(400).json({
      message: "ID de usuário inválido",
    });
    return;
  }

  try {
    const user = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(userId);

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    const followers = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.bio,
        users.profile_photo AS profilePhoto,
        users.neurodivergent
      FROM follows
      INNER JOIN users ON users.id = follows.follower_id
      WHERE follows.following_id = ?
      ORDER BY follows.created_at DESC
    `).all(userId);

    res.status(200).json(followers);
  } catch (error) {
    console.error("Erro ao consultar seguidores do usuário:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * GET /api/follows/:id/following
 *
 * Lista quem outro usuário segue.
 */
export function listUserFollowing(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = Number(req.params.id);

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    res.status(400).json({
      message: "ID de usuário inválido",
    });
    return;
  }

  try {
    const user = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(userId);

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    const following = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.bio,
        users.profile_photo AS profilePhoto,
        users.neurodivergent
      FROM follows
      INNER JOIN users ON users.id = follows.following_id
      WHERE follows.follower_id = ?
      ORDER BY follows.created_at DESC
    `).all(userId);

    res.status(200).json(following);
  } catch (error) {
    console.error("Erro ao consultar usuários seguidos:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}
