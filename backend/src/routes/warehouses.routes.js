import { Router } from 'express';
import {
  listWarehouses,
  getWarehouse,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
} from '../controllers/warehouses.controller.js';
import { verifyToken } from '../middlewares/verifyToken.js';
import { requireRole } from '../middlewares/requireRole.js';

// Rutas de almacenes (CP-59, plan.md §4). Todas exigen sesión (RF-04 a RF-06);
// crear, editar y eliminar solo el administrador (RF-09).
const router = Router();

router.use(verifyToken);

router.get('/', listWarehouses);
router.get('/:id', getWarehouse);
router.post('/', requireRole('admin'), createWarehouse);
router.put('/:id', requireRole('admin'), updateWarehouse);
router.delete('/:id', requireRole('admin'), deleteWarehouse); // CP-60

export default router;
