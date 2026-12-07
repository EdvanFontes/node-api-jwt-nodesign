
import { Response } from "express";
import db from "../database/database";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";

/**
 * POST /api/friends
 *
 * Adiciona outro usuário à lista de amigos
 * do usuário autenticado.
 */
export function addFriend(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = req.user?.id;
  const friendId = Number(req.body.friendId);

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  if (!Number.isSafeInteger(friendId) || friendId <= 0) {
    res.status(400).json({
      message: "ID de usuário inválido",
    });
    return;
  }

  if (userId === friendId) {
    res.status(400).json({
      message: "Você não pode adicionar a si mesmo",
    });
    return;
  }

  try {
    const friend = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(friendId);

    if (!friend) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    const existingFriend = db.prepare(
      "SELECT id FROM friends WHERE user_id = ? AND friend_id = ?"
    ).get(userId, friendId);

    if (existingFriend) {
      res.status(409).json({
        message: "Este usuário já está na sua lista de amigos",
      });
      return;
    }

    db.prepare(
      "INSERT INTO friends (user_id, friend_id) VALUES (?, ?)"
    ).run(userId, friendId);

    res.status(201).json({
      message: "Amigo adicionado com sucesso",
    });
  } catch (error) {
    console.error("Erro ao adicionar amigo:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * DELETE /api/friends/:id
 *
 * Remove alguém da lista de amigos
 * do usuário autenticado.
 */
export function removeFriend(
  req: AuthenticatedRequest,
  res: Response
): void {
  const userId = req.user?.id;
  const friendId = Number(req.params.id);

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  if (!Number.isSafeInteger(friendId) || friendId <= 0) {
    res.status(400).json({
      message: "ID de usuário inválido",
    });
    return;
  }

  try {
    const result = db.prepare(
      "DELETE FROM friends WHERE user_id = ? AND friend_id = ?"
    ).run(userId, friendId);

    if (result.changes === 0) {
      res.status(404).json({
        message: "Amigo não encontrado na sua lista",
      });
      return;
    }

    res.status(200).json({
      message: "Amigo removido com sucesso",
    });
  } catch (error) {
    console.error("Erro ao remover amigo:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * GET /api/friends
 *
 * Lista os amigos do usuário autenticado.
 */
export function listMyFriends(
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
    const friends = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.bio,
        users.profile_photo AS profilePhoto,
        users.neurodivergent
      FROM friends
      INNER JOIN users ON users.id = friends.friend_id
      WHERE friends.user_id = ?
      ORDER BY friends.created_at DESC
    `).all(userId);

    res.status(200).json(friends);
  } catch (error) {
    console.error("Erro ao listar amigos:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * GET /api/friends/:id
 *
 * Lista os amigos de outro usuário.
 */
export function listUserFriends(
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

    const friends = db.prepare(`
      SELECT
        users.id,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.bio,
        users.profile_photo AS profilePhoto,
        users.neurodivergent
      FROM friends
      INNER JOIN users ON users.id = friends.friend_id
      WHERE friends.user_id = ?
      ORDER BY friends.created_at DESC
    `).all(userId);

    res.status(200).json(friends);
  } catch (error) {
    console.error("Erro ao consultar amigos do usuário:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}
