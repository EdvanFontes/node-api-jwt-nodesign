
import db from "./database";

// Ativa a verificação das chaves estrangeiras do SQLite.
db.exec("PRAGMA foreign_keys = ON;");

// Verifica se a tabela users já existe.
const usersTable = db.prepare(`
  SELECT name
  FROM sqlite_master
  WHERE type = 'table' AND name = 'users'
`).get() as { name: string } | undefined;

// Se existir, verifica se é a estrutura antiga.
if (usersTable) {
  const columns = db.prepare(
    "PRAGMA table_info(users)"
  ).all() as { name: string }[];

  const hasUsername = columns.some(
    (column) => column.name === "username"
  );

  // A estrutura antiga não possui username.
  if (!hasUsername) {
    const result = db.prepare(
      "SELECT COUNT(*) AS total FROM users"
    ).get() as { total: number };

    // Não permite apagar usuários existentes.
    if (result.total > 0) {
      throw new Error(
        "A tabela users possui dados. É necessária uma migração segura antes de continuar."
      );
    }

    // A tabela antiga está vazia, então pode ser recriada.
    db.exec("DROP TABLE users");
  }
}

// Cria as tabelas do Aquietar.
db.exec(`

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user'
      CHECK (role IN ('user', 'admin')),
    bio TEXT,
    profile_photo TEXT,
    neurodivergent INTEGER NOT NULL DEFAULT 0
      CHECK (neurodivergent IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    image_path TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT ''
      CHECK (length(caption) <= 4000),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS likes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (user_id, post_id),

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (post_id)
      REFERENCES posts(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS comments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    post_id INTEGER NOT NULL,
    content TEXT NOT NULL
      CHECK (length(content) <= 300),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (post_id)
      REFERENCES posts(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS friends (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    friend_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (user_id, friend_id),
    CHECK (user_id <> friend_id),

    FOREIGN KEY (user_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (friend_id)
      REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS follows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    follower_id INTEGER NOT NULL,
    following_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (follower_id, following_id),
    CHECK (follower_id <> following_id),

    FOREIGN KEY (follower_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (following_id)
      REFERENCES users(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recipient_id INTEGER NOT NULL,
    actor_id INTEGER NOT NULL,
    type TEXT NOT NULL
      CHECK (type IN ('like', 'comment', 'follow', 'report')),
    post_id INTEGER,
    is_read INTEGER NOT NULL DEFAULT 0
      CHECK (is_read IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (recipient_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (actor_id)
      REFERENCES users(id)
      ON DELETE CASCADE,

    FOREIGN KEY (post_id)
      REFERENCES posts(id)
      ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_id INTEGER,
    reporter_username TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (reporter_id)
      REFERENCES users(id)
      ON DELETE SET NULL
  );

    CREATE TABLE IF NOT EXISTS account_deletions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    admin_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    deleted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  -- Índices para facilitar consultas frequentes.

  CREATE INDEX IF NOT EXISTS idx_posts_user_id
    ON posts(user_id);

  CREATE INDEX IF NOT EXISTS idx_posts_created_at
    ON posts(created_at);

  CREATE INDEX IF NOT EXISTS idx_likes_post_id
    ON likes(post_id);

  CREATE INDEX IF NOT EXISTS idx_comments_post_id
    ON comments(post_id);

  CREATE INDEX IF NOT EXISTS idx_friends_user_id
    ON friends(user_id);

  CREATE INDEX IF NOT EXISTS idx_follows_follower_id
    ON follows(follower_id);

  CREATE INDEX IF NOT EXISTS idx_follows_following_id
    ON follows(following_id);

  CREATE INDEX IF NOT EXISTS idx_notifications_recipient
    ON notifications(recipient_id, is_read);

  CREATE INDEX IF NOT EXISTS idx_reports_created_at
    ON reports(created_at);

`);
// Verifica se a coluna reporter_name já existe.
const reportColumns = db.prepare(
  "PRAGMA table_info(reports)"
).all() as { name: string }[];

const hasReporterName = reportColumns.some(
  (column) => column.name === "reporter_name"
);

// Adiciona a coluna caso ainda não exista.
if (!hasReporterName) {
  db.exec(`
    ALTER TABLE reports
    ADD COLUMN reporter_name TEXT NOT NULL DEFAULT '';
  `);
}

// Exibe as tabelas criadas.
const tables = db.prepare(`
  SELECT name
  FROM sqlite_master
  WHERE type = 'table'
    AND name NOT LIKE 'sqlite_%'
  ORDER BY name
`).all();

console.log("Banco de dados inicializado com sucesso!");
console.log("Tabelas disponíveis:");
console.table(tables);

// Exibe a estrutura da tabela users.
const userColumns = db.prepare(
  "PRAGMA table_info(users)"
).all();

console.log("Estrutura da tabela users:");
console.table(userColumns);

// Exibe a quantidade de usuários cadastrados.
const result = db.prepare(
  "SELECT COUNT(*) AS total FROM users"
).get() as { total: number };

db.exec(`
  CREATE TABLE IF NOT EXISTS account_deletions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    admin_id INTEGER NOT NULL,
    message TEXT NOT NULL,
    deleted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log("Total de usuários:", result.total);
