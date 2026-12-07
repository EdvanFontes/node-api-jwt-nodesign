import { Request, Response } from "express";
import db from "../database/database";

// Busca usuários pelo nome de usuário e publicações pelas legendas.
export function search(req: Request, res: Response): void {
  try {
    const query = typeof req.query.q === "string"
      ? req.query.q.trim().replace(/^@/, "")
      : "";

    if (!query) {
      res.status(400).json({
        message: "Informe o que deseja pesquisar"
      });
      return;
    }

    const searchTerm = `%${query}%`;

    const users = db.prepare(`
      SELECT
        id,
        first_name AS firstName,
        last_name AS lastName,
        username,
        bio,
        profile_photo AS profilePhoto,
        neurodivergent
      FROM users
      WHERE username LIKE ? COLLATE NOCASE
      ORDER BY username ASC
    `).all(searchTerm);

    const posts = db.prepare(`
      SELECT
        posts.id,
        posts.user_id AS userId,
        posts.image_path AS image,
        posts.caption,
        posts.created_at AS createdAt,
        users.first_name AS firstName,
        users.last_name AS lastName,
        users.username,
        users.profile_photo AS profilePhoto
      FROM posts
      INNER JOIN users ON users.id = posts.user_id
      WHERE posts.caption LIKE ? COLLATE NOCASE
      ORDER BY posts.created_at DESC, posts.id DESC
    `).all(searchTerm);

    res.status(200).json({
      query,
      users,
      posts
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Erro ao realizar pesquisa"
    });
  }
}