import type { RequestHandler } from 'express'

import { AppError } from './errorHandler'

export type BodyValidator = (body: unknown) => string | null

export function validateBody(validator: BodyValidator): RequestHandler {
  return (req, _res, next) => {
    const errorMessage = validator(req.body)

    if (errorMessage) {
      next(new AppError(400, 'VALIDATION_ERROR', errorMessage))
      return
    }

    next()
  }
}
