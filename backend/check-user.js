require('dotenv').config()
const { Client } = require('pg')

async function run() {
  const c = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  })
  await c.connect()
  const res = await c.query(
    'SELECT id, full_name, email, role, profile_type, password_hash, created_at FROM users'
  )
  console.log('Total users in DB:', res.rows.length)
  console.log(JSON.stringify(res.rows, null, 2))
  await c.end()
}

run().catch(console.error)
