import { Request, Response } from "express";
import db from "../database/database";

// Consulta a quantidade de notificações não lidas.
export function getUnreadCount(req: Request, res: Response): void {
  try {
    const userId = (req as any).user.id;

    const result = db.prepare(`
      SELECT COUNT(*) AS count
      FROM notifications
      WHERE recipient_id = ? AND is_read = 0
    `).get(userId) as { count: number };

    res.status(200).json({
      count: result.count
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Erro ao consultar notificações não lidas"
    });
  }
}

// Lista as notificações e marca todas como lidas.
export function listNotifications(req: Request, res: Response): void {
  try {
    const userId = (req as any).user.id;

    db.prepare(`
      UPDATE notifications
      SET is_read = 1
      WHERE recipient_id = ? AND is_read = 0
    `).run(userId);

    const notifications = db.prepare(`
      SELECT
        notifications.id,
        notifications.type,
        notifications.post_id AS postId,
        notifications.is_read AS isRead,
        notifications.created_at AS createdAt,
        users.id AS actorId,
        users.first_name AS actorFirstName,
        users.last_name AS actorLastName,
        users.username AS actorUsername,
        users.profile_photo AS actorProfilePhoto
      FROM notifications
      INNER JOIN users ON users.id = notifications.actor_id
      WHERE notifications.recipient_id = ?
      ORDER BY notifications.created_at DESC, notifications.id DESC
    `).all(userId);

    res.status(200).json({
      total: notifications.length,
      notifications
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Erro ao buscar notificações"
    });
  }
}