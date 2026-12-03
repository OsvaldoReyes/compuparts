import { Router } from 'express';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/products.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';
import { requireRole } from '../middlewares/requireRole.js';

// Rutas de productos (CP-39, plan 005 §4). Todas exigen sesión (RF-04 a RF-06);
// crear, editar y eliminar solo el administrador (RF-09).
const router = Router();

router.use(verifyToken);

router.get('/', listProducts);
router.get('/:id', getProduct);
router.post('/', requireRole('admin'), createProduct);
router.put('/:id', requireRole('admin'), updateProduct);
router.delete('/:id', requireRole('admin'), deleteProduct);

export default router;
