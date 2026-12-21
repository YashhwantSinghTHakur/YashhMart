import {app} from './http.js'
import assert from 'node:assert/strict'
import {products,payments} from './catalog.js'
const key=crypto.randomUUID()
let saved
const db={async query(sql,args){
 if(sql.startsWith('INSERT'))saved=args
 return {rows:[],rowCount:1}
}}
const server=app(db,key)
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{
 const get=(path,opts)=>fetch('http://127.0.0.1:'+server.address().port+path,opts)
 for(const path of ['/','/health','/shop.js','/owner','/treats.webp'])assert.equal((await get(path)).status,200)
 assert.equal((await get('/orders')).status,401)
 assert.equal((await get('/orders',{method:'PATCH'})).status,401)
 assert.equal((await get('/orders',{headers:{'X-Dashboard-Key':key}})).status,200)
 assert.equal((await get('/orders',{headers:{'X-Dashboard-Key':'invalid'}})).status,401)
 assert.equal((await get('/orders',{method:'POST',body:'plain text'})).status,415)
 assert.equal((await get('/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'})).status,400)
 assert.equal(saved,undefined)
 const cart=products.map(()=>1)
 assert.equal(cart.length,96)
 const result=await get('/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),name:'Test',address:'Sample address',phone:'0000000000',cart,payment:payments[0],total:1})})
 assert.equal(result.status,200)
 assert.equal(saved[6],products.reduce((sum,p)=>sum+p.price,0))
 console.log('Storefront, dashboard access, pricing and checkout tests passed')
}finally{server.close()}
