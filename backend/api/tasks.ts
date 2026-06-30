import { Router } from 'express'

import {
  deleteTask,
  getTask,
  listTaskHistory,
  updateTask,
} from '../controllers/taskController'
import { asyncHandler } from '../middleware/asyncHandler'
import { authMiddleware } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { validateUpdateTask } from '../validators/taskValidator'

const router = Router()

router.use(authMiddleware)

router.get('/:taskId', asyncHandler(getTask))
router.put('/:taskId', validateBody(validateUpdateTask), asyncHandler(updateTask))
router.delete('/:taskId', asyncHandler(deleteTask))
router.get('/:taskId/history', asyncHandler(listTaskHistory))

export default router
