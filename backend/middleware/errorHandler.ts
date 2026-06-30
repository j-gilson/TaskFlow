import type { ErrorRequestHandler } from 'express'

import { sendError } from '../lib/responses'

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    sendError(res, err.statusCode, err.message, err.code)
    return
  }

  console.error(err)
  sendError(res, 500, 'Erro interno do servidor', 'INTERNAL_ERROR')
}
