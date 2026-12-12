
import { Router } from "express";

// Importa o middleware responsável pela autenticação.
import { authMiddleware } from "../middlewares/authMiddleware";

// Middleware de autorização da Etapa 7.
import { adminMiddleware } from '../middlewares/adminMiddleware';

import { profilePhotoUpload } from "../middlewares/uploadMiddleware";

// Importa os controllers das operações da própria conta.
import {
  getMe,
  updateMe,
  deleteMe,
  listUsers,
  searchUsers,
  getUserById,
  updateUserById,
  deleteUserById,
  uploadProfilePhoto,
  deleteProfilePhoto
} from "../controllers/userController";

const router = Router();

// GET: consulta os dados do usuário autenticado.
router.get("/me", authMiddleware, getMe);

// PUT: atualiza os dados do usuário autenticado.
router.put("/me", authMiddleware, updateMe);

// DELETE: exclui a conta do usuário autenticado.
router.delete("/me", authMiddleware, deleteMe);

// Envia ou substitui a foto de perfil.
router.post(
  "/me/photo",
  authMiddleware,
  profilePhotoUpload,
  uploadProfilePhoto
);

// Remove a foto de perfil.
router.delete(
  "/me/photo",
  authMiddleware,
  deleteProfilePhoto
);

/*
 * ROTAS ADMINISTRATIVAS
 *
 * Primeiro verificamos a autenticação.
 * Depois verificamos o papel administrativo.
 * Por último, executamos o controller.
 */

// Lista todos os usuários.
router.get(
  '/',
  authMiddleware,
  adminMiddleware,
  listUsers
);

router.get("/search", authMiddleware, searchUsers);

// Consulta o perfil de qualquer usuário autenticado pelo ID.
router.get(
  '/:id',
  authMiddleware,
  getUserById
);

// Atualiza um usuário pelo ID.
router.put(
  '/:id',
  authMiddleware,
  adminMiddleware,
  updateUserById
);

// Exclui um usuário pelo ID.
router.delete(
  '/:id',
  authMiddleware,
  adminMiddleware,
  deleteUserById
);
export default router;
