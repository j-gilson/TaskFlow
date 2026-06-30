import { Router } from 'express'

import {
  addMember,
  listMembers,
  removeMember,
} from '../controllers/memberController'
import { asyncHandler } from '../middleware/asyncHandler'
import { authMiddleware } from '../middleware/auth'
import { validateBody } from '../middleware/validate'
import { validateAddMember } from '../validators/memberValidator'

const router = Router({ mergeParams: true })

router.use(authMiddleware)

router.get('/', asyncHandler(listMembers))
router.post('/', validateBody(validateAddMember), asyncHandler(addMember))
router.delete('/:userId', asyncHandler(removeMember))

export default router
