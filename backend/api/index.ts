import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'

import membersRouter from './members'
import projectTasksRouter from './projectTasks'
import projectsRouter from './projects'
import tasksRouter from './tasks'
import { sendSuccess } from '../lib/responses'
import { errorHandler, AppError } from '../middleware/errorHandler'

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => {
  sendSuccess(res, 200, 'API disponível', { status: 'ok' })
})

app.use('/api/projects/:projectId/members', membersRouter)
app.use('/api/projects/:projectId/tasks', projectTasksRouter)
app.use('/api/projects', projectsRouter)
app.use('/api/tasks', tasksRouter)

app.use((_req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Rota não encontrada'))
})

app.use(errorHandler)

const port = Number(process.env.PORT ?? 3001)

if (process.env.VERCEL !== '1') {
  app.listen(port, () => {
    console.log(`API listening on port ${port}`)
  })
}

export default app
