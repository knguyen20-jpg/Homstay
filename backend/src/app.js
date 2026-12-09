import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js'
import apiRoutes from './routes/index.js'

const app = express()
app.set('trust proxy', 1)

const allowAnyOrigin = env.corsOrigins.includes('*')

app.use(helmet())
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowAnyOrigin || env.corsOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error('Origin không được phép bởi CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Homestay Nha Bong API',
    health: '/api/health',
  })
})

app.use('/api', apiRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app
