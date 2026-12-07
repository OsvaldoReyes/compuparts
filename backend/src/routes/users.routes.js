import { Router } from 'express';
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/users.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';
import { requireRole } from '../middlewares/requireRole.js';

// Rutas de usuarios (CP-54, plan 001 §4). Todo /users exige sesión (RF-04 a RF-06)
// y rol administrador (RF-09, RF-11): un empleado recibe 403 FORBIDDEN.
const router = Router();

router.use(verifyToken, requireRole('admin'));

router.get('/', listUsers);
router.get('/:id', getUser);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;
