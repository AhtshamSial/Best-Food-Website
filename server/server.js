import mongoose from 'mongoose'
import { env, assertEnv } from './src/config/env.js'
import { connectDB } from './src/config/db.js'
import { createApp } from './src/app.js'

assertEnv()
await connectDB(env.mongoUri)

const app = createApp()
const server = app.listen(env.port, () => {
  console.log(`Best-Food API running on port ${env.port} (${env.nodeEnv})`)
})

// Render stops the server with SIGTERM: finish current requests, then close the database
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down...`)
  server.close(async () => {
    await mongoose.disconnect()
    process.exit(0)
  })
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
