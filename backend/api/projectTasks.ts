import { Router } from 'express'

import { createTask, listTasks } from '../controllers/taskController'
import { asyncHandler } from '../middleware/asyncHandler'
import { authMiddleware } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { validateCreateTask } from '../validators/taskValidator'

const router = Router({ mergeParams: true })

router.use(authMiddleware)

router.get('/', asyncHandler(listTasks))
router.post('/', validateBody(validateCreateTask), asyncHandler(createTask))

export default router
