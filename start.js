import pg from 'pg'
import {app} from './http.js'
if(!process.env.DATABASE_URL)throw Error('Configure DATABASE_URL')
const db=new pg.Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:3500})
db.on('error',()=>console.error('Database connection interrupted'))
await db.query(`CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY, created TIMESTAMPTZ NOT NULL, name TEXT NOT NULL,
 phone TEXT NOT NULL, address TEXT NOT NULL, items TEXT NOT NULL, total INTEGER NOT NULL,
 payment TEXT NOT NULL, paid INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'New')`)
const server=app(db,process.env.OWNER_PASSWORD)
server.listen(Number(process.env.PORT||10000),'0.0.0.0',()=>console.log('YashhMart ready'))
process.on('SIGTERM',()=>server.close(()=>db.end()))
