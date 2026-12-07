import { Request, Response } from "express";
import db from "../database/database";

// Envia uma denúncia.
export function createReport(req: Request, res: Response): void {
  try {
    const userId = (req as any).user.id;
    const { content } = req.body;

    if (typeof content !== "string" || !content.trim()) {
      res.status(400).json({
        message: "O conteúdo da denúncia é obrigatório"
      });
      return;
    }

    const reporter = db.prepare(`
      SELECT username, first_name, last_name
      FROM users
      WHERE id = ?
    `).get(userId) as any;

    if (!reporter) {
      res.status(404).json({
        message: "Usuário não encontrado"
      });
      return;
    }

    const result = db.prepare(`
      INSERT INTO reports (
        reporter_id,
        reporter_username,
        reporter_name,
        content
      )
      VALUES (?, ?, ?, ?)
    `).run(
      userId,
      reporter.username,
      `${reporter.first_name} ${reporter.last_name}`,
      content.trim()
    );

    // Notifica todos os administradores, exceto quem enviou a denúncia.
    db.prepare(`
      INSERT INTO notifications (
        recipient_id,
        actor_id,
        type
      )
      SELECT id, ?, 'report'
      FROM users
      WHERE role = 'admin' AND id != ?
    `).run(userId, userId);

    res.status(201).json({
      message: "Denúncia enviada com sucesso",
      reportId: Number(result.lastInsertRowid)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Erro ao enviar denúncia"
    });
  }
}

// Lista as denúncias para os administradores.
export function listReports(req: Request, res: Response): void {
  try {
    const reports = db.prepare(`
      SELECT
        id,
        reporter_id AS reporterId,
        reporter_username AS reporterUsername,
        reporter_name AS reporterName,
        content,
        created_at AS createdAt
      FROM reports
      ORDER BY created_at DESC, id DESC
    `).all();

    res.status(200).json({
      total: reports.length,
      reports
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Erro ao buscar denúncias"
    });
  }
}