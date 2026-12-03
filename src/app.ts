import express from "express";
import cors from "cors";
import path from "node:path";

// Importa as rotas de teste.
import testRoutes from "./routes/testRoutes";
import authRoutes from "./routes/authRoutes";

// Importa as rotas de gerenciamento de usuários.
import userRoutes from "./routes/userRoutes";


// Cria a aplicação Express.
const app = express();

/**
 * Configuração do CORS.
 *
 * A variável CORS_ORIGIN define qual origem
 * poderá acessar a API por meio do navegador.
 */
const corsOrigin =
  process.env.CORS_ORIGIN || "http://localhost:4200";

app.use(cors({
  origin: corsOrigin
}));

/**
 * Middleware para interpretar JSON.
 *
 * Permite que a aplicação receba dados JSON
 * no corpo das requisições HTTP.
 */
app.use(express.json());

// Disponibiliza as imagens armazenadas no servidor.
app.use(
  "/uploads",
  express.static(path.resolve(__dirname, "../uploads"))
);

/**
 * Registra as rotas de teste.
 *
 * Todas as rotas definidas em testRoutes
 * receberão o prefixo "/api/test".
 */
app.use("/api/test", testRoutes);


// Registra as rotas de autenticação.
// Exemplo: POST /api/auth/register
app.use("/api/auth", authRoutes);

// Associa as rotas de usuários ao prefixo /api/users.
app.use("/api/users", userRoutes);

// Exporta a aplicação Express.
// O servidor HTTP será iniciado em server.ts.
export default app;