import type { Response } from 'express'

import type { ApiErrorResponse, ApiSuccessResponse } from '../types/api'

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
): Response<ApiSuccessResponse<T>> {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta: null,
  })
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  code: string,
): Response<ApiErrorResponse> {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    code,
  })
}
