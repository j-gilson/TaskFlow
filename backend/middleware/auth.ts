import type { RequestHandler } from 'express'

import { getSupabaseClient } from '../lib/supabaseClient'
import { AppError } from './errorHandler'

export const authMiddleware: RequestHandler = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou ausente')
    }

    const token = authHeader.replace('Bearer ', '').trim()

    if (!token) {
      throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou ausente')
    }

    const { data, error } = await getSupabaseClient().auth.getUser(token)

    if (error || !data.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Token inválido ou ausente')
    }

    req.user = data.user
    req.accessToken = token
    next()
  } catch (error) {
    next(error)
  }
}
