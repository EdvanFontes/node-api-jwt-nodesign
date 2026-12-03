import { Request, Response } from "express";
import  db from "../database/database";
import { AuthenticatedRequest } from "../middlewares/authMiddleware";
import bcrypt from "bcrypt";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

/**
 * GET /api/users/me
 *
 * Retorna os dados da conta do usuário autenticado.
 */
export async function getMe(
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
    const user = db.prepare(`
      SELECT
        id,
        first_name AS firstName,
        last_name AS lastName,
        username,
        email,
        role,
        bio,
        profile_photo AS profilePhoto,
        neurodivergent,
        created_at,
        updated_at
      FROM users
      WHERE id = ?
    `).get(userId);

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    console.error("Erro ao consultar a própria conta:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}


/**
 * PUT /api/users/me
 *
 * Permite atualizar o perfil da própria conta.
 */
export async function updateMe(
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

  const body = req.body ?? {};
  const { username, bio, neurodivergent, password } = body;

  // Somente estes campos podem ser enviados.
  const allowedFields = [
    "username",
    "bio",
    "neurodivergent",
    "password",
  ];

  const hasInvalidFields = Object.keys(body).some(
    (field) => !allowedFields.includes(field)
  );

  if (hasInvalidFields) {
    res.status(400).json({
      message: "A requisição contém campos não permitidos",
    });
    return;
  }

  if (Object.keys(body).length === 0) {
    res.status(400).json({
      message: "Informe pelo menos um campo para atualizar",
    });
    return;
  }

  // Valida username.
  let normalizedUsername: string | undefined;

  if (username !== undefined) {
    if (
      typeof username !== "string" ||
      !username.trim()
    ) {
      res.status(400).json({
        message: "Nome de usuário inválido",
      });
      return;
    }

    normalizedUsername = username.trim().toLowerCase();
  }

  // Valida bio. Uma string vazia é permitida.
  if (bio !== undefined && typeof bio !== "string") {
    res.status(400).json({
      message: "A biografia deve ser um texto",
    });
    return;
  }

  // Valida indicador de neurodivergência.
  if (
    neurodivergent !== undefined &&
    typeof neurodivergent !== "boolean"
  ) {
    res.status(400).json({
      message: "O indicador de neurodivergência deve ser verdadeiro ou falso",
    });
    return;
  }

  // Valida senha.
  if (
    password !== undefined &&
    (typeof password !== "string" || password.length < 8)
  ) {
    res.status(400).json({
      message: "A senha deve possuir pelo menos 8 caracteres",
    });
    return;
  }

  try {
    const existingUser = db.prepare(
      "SELECT id FROM users WHERE id = ?"
    ).get(userId);

    if (!existingUser) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    // Impede usernames duplicados.
    if (normalizedUsername !== undefined) {
      const usernameOwner = db.prepare(
        "SELECT id FROM users WHERE username = ? AND id != ?"
      ).get(normalizedUsername, userId);

      if (usernameOwner) {
        res.status(409).json({
          message: "Nome de usuário já cadastrado",
        });
        return;
      }
    }

    const updates: string[] = [];
    const values: (string | number)[] = [];

    if (normalizedUsername !== undefined) {
      updates.push("username = ?");
      values.push(normalizedUsername);
    }

    if (bio !== undefined) {
      updates.push("bio = ?");
      values.push(bio.trim());
    }

    if (neurodivergent !== undefined) {
      updates.push("neurodivergent = ?");
      values.push(neurodivergent ? 1 : 0);
    }

    if (password !== undefined) {
      const passwordHash = await bcrypt.hash(password, 10);
      updates.push("password_hash = ?");
      values.push(passwordHash);
    }

    updates.push("updated_at = CURRENT_TIMESTAMP");
    values.push(userId);

    db.prepare(
      `UPDATE users
       SET ${updates.join(", ")}
       WHERE id = ?`
    ).run(...values);

    const updatedUser = db.prepare(`
      SELECT
        id,
        first_name AS firstName,
        last_name AS lastName,
        username,
        email,
        role,
        bio,
        profile_photo AS profilePhoto,
        neurodivergent,
        created_at,
        updated_at
      FROM users
      WHERE id = ?
    `).get(userId);

    res.status(200).json({
      message: "Perfil atualizado com sucesso",
      user: updatedUser,
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("UNIQUE constraint failed: users.username")
    ) {
      res.status(409).json({
        message: "Nome de usuário já cadastrado",
      });
      return;
    }

    console.error("Erro ao atualizar o perfil:", error);

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}



/**
 * DELETE /api/users/me
 *
 * Exclui a conta do usuário autenticado.
 */
export async function deleteMe(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  // Obtém o ID disponibilizado pelo middleware.
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({
      message: "Usuário não autenticado",
    });
    return;
  }

  try {
    // Remove somente a conta do usuário autenticado.
    const result = db.prepare(
      "DELETE FROM users WHERE id = ?"
    ).run(userId);

    // Verifica se algum registro foi realmente excluído.
    if (result.changes === 0) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    // 204 indica sucesso sem corpo na resposta.
    res.status(204).send();
  } catch (error) {
    console.error("Erro ao excluir a própria conta");

    res.status(500).json({
      message: "Erro interno do servidor",
    });
  }
}

/**
 * Lista todos os usuários cadastrados.
 *
 * A autorização será realizada pelo adminMiddleware
 * antes da execução desta função.
 */
export async function listUsers(
  req: Request,
  res: Response
): Promise<void> {
  try {
    // Consulta todos os usuários.
    // Não selecionamos password_hash por segurança.
    const users = db.prepare(
      `SELECT id, name, email, role, created_at, updated_at
       FROM users
       ORDER BY id ASC`
    ).all();

    // Retorna a lista em formato JSON.
    res.status(200).json(users);

  } catch (error) {
    // Não expõe detalhes internos do banco de dados.
    res.status(500).json({
      message: 'Erro ao listar usuários'
    });
  }
}


/**
 * Consulta o perfil de um usuário pelo identificador.
 *
 * O ID será recebido como parâmetro da URL.
 * Exemplo: GET /api/users/2
 */
export async function getUserById(
  req: Request,
  res: Response
): Promise<void> {
  try {
    // Converte o parâmetro da URL para número.
    const id = Number(req.params.id);

    // Verifica se o ID é um inteiro positivo.
    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: "ID inválido",
      });
      return;
    }

    // Busca os dados públicos do perfil.
    const user = db.prepare(`
      SELECT
        id,
        first_name AS firstName,
        last_name AS lastName,
        username,
        bio,
        profile_photo AS profilePhoto,
        neurodivergent
      FROM users
      WHERE id = ?
    `).get(id);

    // Retorna 404 quando o usuário não existe.
    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    res.status(200).json(user);

  } catch (error) {
    console.error("Erro ao consultar perfil:", error);

    res.status(500).json({
      message: "Erro ao consultar perfil",
    });
  }
}

/**
 * Atualiza o nome e o e-mail de um usuário.
 *
 * Somente administradores podem acessar esta função.
 * O papel e a senha não são alterados.
 */
export async function updateUserById(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const id = Number(req.params.id);

    // Valida o identificador recebido pela URL.
    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: 'ID inválido'
      });
      return;
    }

    // Recebe apenas os campos permitidos.
    const { name, email } = req.body ?? {};

    // Verifica se os campos são textos válidos.
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      name.trim() === '' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      res.status(400).json({
        message: 'Nome ou e-mail inválido'
      });
      return;
    }

    // Impede tentativas de alterar campos não permitidos.
    if (
      Object.keys(req.body).some(
        key => !['name', 'email'].includes(key)
      )
    ) {
      res.status(400).json({
        message: 'Apenas nome e e-mail podem ser alterados'
      });
      return;
    }

    const newName = name.trim();
    const newEmail = email.trim().toLowerCase();

    // Confirma se o usuário existe.
    const user = db.prepare(
      'SELECT id FROM users WHERE id = ?'
    ).get(id);

    if (!user) {
      res.status(404).json({
        message: 'Usuário não encontrado'
      });
      return;
    }

    // Verifica se o e-mail pertence a outro usuário.
    const existingEmail = db.prepare(
      'SELECT id FROM users WHERE email = ? AND id <> ?'
    ).get(newEmail, id);

    if (existingEmail) {
      res.status(409).json({
        message: 'E-mail já cadastrado'
      });
      return;
    }

    // Atualiza os campos permitidos.
    db.prepare(
      `UPDATE users
       SET name = ?, email = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(newName, newEmail, id);

    // Consulta os dados atualizados sem incluir a senha.
    const updatedUser = db.prepare(
      `SELECT id, name, email, role, created_at, updated_at
       FROM users
       WHERE id = ?`
    ).get(id);

    res.status(200).json(updatedUser);

  } catch (error) {
    res.status(500).json({
      message: 'Erro ao atualizar usuário'
    });
  }
}

/**
 * Exclui um usuário pelo identificador.
 *
 * O administrador pode excluir contas de terceiros.
 */
export async function deleteUserById(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const id = Number(req.params.id);

    // Valida o identificador informado.
    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({
        message: 'ID inválido'
      });
      return;
    }

    // Verifica se o usuário existe antes de excluir.
    const user = db.prepare(
      'SELECT id FROM users WHERE id = ?'
    ).get(id);

    if (!user) {
      res.status(404).json({
        message: 'Usuário não encontrado'
      });
      return;
    }

    // Exclui o registro correspondente ao ID.
    db.prepare('DELETE FROM users WHERE id = ?').run(id);

    // HTTP 204 indica sucesso sem conteúdo de resposta.
    res.status(204).send();

  } catch (error) {
    res.status(500).json({
      message: 'Erro ao excluir usuário'
    });
  }
}


/**
 * POST /api/users/me/photo
 *
 * Envia ou substitui a foto de perfil do usuário autenticado.
 */
export async function uploadProfilePhoto(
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

  const uploadDirectory = path.resolve(__dirname, "../../uploads");
  const filename = `${randomUUID()}${extension}`;
  const filePath = path.join(uploadDirectory, filename);
  const photoUrl = `/uploads/${filename}`;

  try {
    const existingUser = db.prepare(
      "SELECT profile_photo FROM users WHERE id = ?"
    ).get(userId) as { profile_photo: string | null } | undefined;

    if (!existingUser) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    // Cria a pasta caso ainda não exista.
    await fs.mkdir(uploadDirectory, { recursive: true });

    // Salva a nova imagem.
    await fs.writeFile(filePath, buffer);

    try {
      // Atualiza o caminho da foto no banco.
      db.prepare(
        "UPDATE users SET profile_photo = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).run(photoUrl, userId);
    } catch (error) {
      await fs.unlink(filePath).catch(() => {});
      throw error;
    }

    // Remove a foto anterior, se existir.
    const oldPhoto = existingUser.profile_photo;

    if (oldPhoto?.startsWith("/uploads/")) {
      const oldFilename = path.basename(oldPhoto);
      const oldFilePath = path.join(uploadDirectory, oldFilename);

      await fs.unlink(oldFilePath).catch(() => {});
    }

    res.status(200).json({
      message: "Foto de perfil atualizada com sucesso",
      profilePhoto: photoUrl,
    });
  } catch (error) {
    console.error("Erro ao atualizar foto de perfil:", error);

    res.status(500).json({
      message: "Erro ao atualizar foto de perfil",
    });
  }
}

/**
 * DELETE /api/users/me/photo
 *
 * Remove a foto de perfil do usuário autenticado.
 */
export async function deleteProfilePhoto(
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
    const user = db.prepare(
      "SELECT profile_photo FROM users WHERE id = ?"
    ).get(userId) as { profile_photo: string | null } | undefined;

    if (!user) {
      res.status(404).json({
        message: "Usuário não encontrado",
      });
      return;
    }

    if (!user.profile_photo) {
      res.status(404).json({
        message: "O usuário não possui foto de perfil",
      });
      return;
    }

    // Remove a referência da foto no banco.
    db.prepare(
      "UPDATE users SET profile_photo = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    ).run(userId);

    // Remove o arquivo armazenado, se pertencer à pasta de uploads.
    if (user.profile_photo.startsWith("/uploads/")) {
      const uploadDirectory = path.resolve(__dirname, "../../uploads");
      const filename = path.basename(user.profile_photo);
      const filePath = path.join(uploadDirectory, filename);

      await fs.unlink(filePath).catch(() => {});
    }

    res.status(200).json({
      message: "Foto de perfil removida com sucesso",
    });
  } catch (error) {
    console.error("Erro ao remover foto de perfil:", error);

    res.status(500).json({
      message: "Erro ao remover foto de perfil",
    });
  }
}
