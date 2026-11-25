import { checkDatabaseConnection } from '../config/db.js'
import { asyncHandler } from '../utils/errors.js'

export const healthCheck = asyncHandler(async (req, res) => {
  const dbInfo = await checkDatabaseConnection()
  res.json({
    success: true,
    message: 'API và kết nối PostgreSQL hoạt động bình thường.',
    data: {
      status: 'ok',
      database: dbInfo.database,
      dbTime: dbInfo.server_time,
    },
  })
})
