
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import db from "../database/database";
import jwt, { type SignOptions } from "jsonwebtoken";

// Custo utilizado pelo bcrypt para gerar o hash.
const SALT_ROUNDS = 10;

/**
 * Realiza o cadastro público de um usuário.
 *
 * Recebe nome, sobrenome, username, e-mail e senha.
 * Todo cadastro público recebe automaticamente o papel "user".
 */
export async function register(
  req: Request,
  res: Response
): Promise<void> {
  const {
    firstName,
    lastName,
    username,
    email,
    password
  } = req.body ?? {};

  // 1. Valida os campos obrigatórios.
  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !firstName.trim() ||
    !lastName.trim() ||
    !username.trim() ||
    !email.trim() ||
    !password
  ) {
    res.status(400).json({
      message: "Nome, sobrenome, username, e-mail e senha são obrigatórios."
    });
    return;
  }

  // 2. Normaliza os dados recebidos.
  const normalizedFirstName = firstName.trim();
  const normalizedLastName = lastName.trim();
  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  // 3. Valida o formato básico do e-mail.
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(normalizedEmail)) {
    res.status(400).json({
      message: "Formato de e-mail inválido."
    });
    return;
  }

  // 4. Verifica o tamanho mínimo da senha.
  if (password.length < 8) {
    res.status(400).json({
      message: "A senha deve ter pelo menos 8 caracteres."
    });
    return;
  }

  try {
    // 5. Verifica se o username ou e-mail já estão cadastrados.
    const existingUser = db.prepare(`
      SELECT id
      FROM users
      WHERE username = ? OR email = ?
    `).get(
      normalizedUsername,
      normalizedEmail
    );

    if (existingUser) {
      res.status(409).json({
        message: "Username ou e-mail já cadastrado."
      });
      return;
    }

    // 6. Protege a senha utilizando bcrypt.
    const passwordHash = await bcrypt.hash(
      password,
      SALT_ROUNDS
    );

    // 7. Cadastra o usuário.
    // O papel é definido exclusivamente pelo backend.
    const result = db.prepare(`
      INSERT INTO users (
        first_name,
        last_name,
        username,
        email,
        password_hash,
        role
      )
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      normalizedFirstName,
      normalizedLastName,
      normalizedUsername,
      normalizedEmail,
      passwordHash,
      "user"
    );

    // 8. Retorna os dados públicos do usuário.
    res.status(201).json({
      message: "Usuário cadastrado com sucesso.",
      user: {
        id: Number(result.lastInsertRowid),
        firstName: normalizedFirstName,
        lastName: normalizedLastName,
        username: normalizedUsername,
        email: normalizedEmail,
        role: "user"
      }
    });

  } catch (error) {
    // Trata conflitos de cadastro.
    if (
      error instanceof Error &&
      error.message.includes("UNIQUE constraint failed")
    ) {
      res.status(409).json({
        message: "Username ou e-mail já cadastrado."
      });
      return;
    }

    res.status(500).json({
      message: "Erro interno ao cadastrar usuário."
    });
  }
}

/**
 * Representa os dados necessários para o login.
 */
type LoginUser = {
  id: number;
  password_hash: string;
};

/**
 * Realiza a autenticação de um usuário.
 *
 * Aceita username ou e-mail e verifica a senha
 * antes de gerar o token JWT.
 */
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  // Aceita identifier, username ou email.
  const identifier =
    req.body?.identifier ??
    req.body?.username ??
    req.body?.email;

  const { password } = req.body ?? {};

  // 1. Valida os dados recebidos.
  if (
    typeof identifier !== "string" ||
    !identifier.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    res.status(400).json({
      message: "Nome de usuário ou e-mail e senha são obrigatórios."
    });
    return;
  }

  // 2. Normaliza a identificação.
  const normalizedIdentifier = identifier.trim().toLowerCase();

  // 3. Obtém a configuração do JWT.
  const jwtSecret = process.env.JWT_SECRET;
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1h";

  if (!jwtSecret) {
    res.status(500).json({
      message: "Erro de configuração do servidor."
    });
    return;
  }

  // 4. Busca o usuário por username ou e-mail.
  const sql = `
    SELECT id, password_hash
    FROM users
    WHERE username = ? COLLATE NOCASE
       OR email = ? COLLATE NOCASE
  `;

  let user: LoginUser | undefined;

  try {
    user = db.prepare(sql).get(
      normalizedIdentifier,
      normalizedIdentifier
    ) as LoginUser | undefined;

  } catch {
    res.status(500).json({
      message: "Erro interno do servidor."
    });
    return;
  }

  // 5. Verifica se o usuário existe.
  if (!user) {
    res.status(401).json({
      message: "Nome de usuário/e-mail ou senha inválidos."
    });
    return;
  }

  try {
    // 6. Compara a senha com o hash armazenado.
    const validPassword = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!validPassword) {
      res.status(401).json({
        message: "Nome de usuário/e-mail ou senha inválidos."
      });
      return;
    }

    // 7. Define o conteúdo do token.
    const payload = {
      id: user.id
    };

    // 8. Configura a validade e o algoritmo.
    const options: SignOptions = {
      expiresIn: jwtExpiresIn as SignOptions["expiresIn"],
      algorithm: "HS256"
    };

    // 9. Gera o JWT.
    const token = jwt.sign(
      payload,
      jwtSecret,
      options
    );

    // 10. Retorna o token.
    res.status(200).json({
      message: "Login realizado com sucesso.",
      token
    });

  } catch {
    res.status(500).json({
      message: "Erro interno do servidor."
    });
  }
}
