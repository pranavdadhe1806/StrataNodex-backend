import app from './app'
import { env } from './config/env'
import './jobs/cleanup.job'
import './services/telegramBot'
import './jobs/dailyNotification.job'

app.listen(env.PORT, () => {
  console.log(`StrataNodex API running on port ${env.PORT}`)
})
