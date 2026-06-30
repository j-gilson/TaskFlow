import { Router } from 'express'

import {
  createProject,
  deleteProject,
  getProject,
  listProjects,
  updateProject,
} from '../controllers/projectController'
import { asyncHandler } from '../middleware/asyncHandler'
import { authMiddleware } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import {
  validateCreateProject,
  validateUpdateProject,
} from '../validators/projectValidator'

const router = Router()

router.use(authMiddleware)

router.get('/', asyncHandler(listProjects))
router.get('/:id', asyncHandler(getProject))
router.post('/', validateBody(validateCreateProject), asyncHandler(createProject))
router.put('/:id', validateBody(validateUpdateProject), asyncHandler(updateProject))
router.delete('/:id', asyncHandler(deleteProject))

export default router
