
import express from "express";
import cors from "cors";
import path from "node:path";

// Importa as rotas.
import testRoutes from "./routes/testRoutes";
import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import friendRoutes from "./routes/friendRoutes";
import followRoutes from "./routes/followRoutes";
import postRoutes from "./routes/postRoutes";
import likeRoutes from "./routes/likeRoutes";
import commentRoutes from "./routes/commentRoutes";
import reportRoutes from "./routes/reportRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import searchRoutes from "./routes/searchRoutes";

// Cria a aplicação Express.
const app = express();

// Configuração do CORS.
const corsOrigin =
  process.env.CORS_ORIGIN || "http://localhost:4200";

app.use(cors({
  origin: corsOrigin
}));

// Middleware para interpretar requisições JSON.
app.use(express.json());

// Disponibiliza as imagens armazenadas no servidor.
app.use(
  "/uploads",
  express.static(path.resolve(process.cwd(), "uploads"))
);

// Registra as rotas de teste.
app.use("/api/test", testRoutes);

// Registra as rotas de autenticação.
app.use("/api/auth", authRoutes);

// Registra as rotas de usuários.
app.use("/api/users", userRoutes);

// Registra as rotas de amizades.
app.use("/api/friends", friendRoutes);

// Registra as rotas de seguidores.
app.use("/api/follows", followRoutes);

app.use("/api/posts", postRoutes);

app.use("/api/likes", likeRoutes);

app.use("/api/comments", commentRoutes);

// Registra as rotas de denúncias.
app.use("/api/reports", reportRoutes);

// Registra as rotas de notificações.
app.use("/api/notifications", notificationRoutes);

// Registra as rotas de busca.
app.use("/api/search", searchRoutes);

// Exporta a aplicação Express.
export default app;
