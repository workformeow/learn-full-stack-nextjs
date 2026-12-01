import { Router } from 'express'
import { authRouter } from '@/features/auth'
import { docsRouter } from '@/features/docs'
import { healthRouter } from '@/features/health'

const router = Router()
router.use('/health', healthRouter)
router.use('/docs', docsRouter)
router.get('/', (_req, res) => res.redirect('/docs'))

const API_VERSION = '/api/v1'
const apiRouter = Router()
apiRouter.use('/auth', authRouter)
router.use(API_VERSION, apiRouter)

export const mainRoutes = router
