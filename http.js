import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {timingSafeEqual,createHash} from 'node:crypto'
import {products,statuses,payments} from './catalog.js'

const read=file=>readFileSync(new URL(file,import.meta.url))
const assets=new Map()
function asset(route,type,data){assets.set(route,{type,data})}
asset('/','text/html; charset=utf-8',read('index.html').toString().replace('OWNER_LINK',''))
asset('/owner','text/html; charset=utf-8',assets.get('/').data)
asset('/shop.js','text/javascript; charset=utf-8',read('catalog.js').toString().split('export {')[0]+'\n'+read('shop.js'))
asset('/style.css','text/css',read('style.css'))
for(const name of ['groceries','market','fruit','veg','dairy','pantry','treats']){
 asset('/'+name+'.webp','image/webp',read(name+'.webp'))
}
const hash=value=>createHash('sha256').update(value).digest()
export function app(db,password){
 if(!password||password.length<24)throw Error('Configure OWNER_PASSWORD')
 const expected=hash(password)
 return createServer(async(req,res)=>{
  const send=(code,data={})=>{
   res.writeHead(code,{'Content-Type':'application/json'})
   res.end(JSON.stringify(data))
  }
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  try{
   const path=new URL(req.url,'http://localhost').pathname
   const asset=assets.get(path)
   if(asset&&['GET','HEAD'].includes(req.method)){
    if(asset.type==='image/webp')res.setHeader('Cache-Control','public,max-age=86400')
    res.writeHead(200,{'Content-Type':asset.type})
    return res.end(asset.data)
   }
   if(path==='/health'){await db.query('SELECT 1');return send(200,{ok:true})}
   if(path==='/favicon.ico')return send(204)
   if(path!=='/orders')return send(404)
   if(req.method!=='POST'&&!timingSafeEqual(hash(req.headers['x-dashboard-key']||''),expected))return send(401)
   if(req.method==='GET')return send(200,(await db.query('SELECT * FROM orders ORDER BY created DESC')).rows)
   if(!['POST','PATCH'].includes(req.method))return send(405)
   if(req.headers['content-type']!=='application/json')return send(415)
   let raw=''
   req.setEncoding('utf8')
   for await(const chunk of req){raw+=chunk;if(raw.length>8000)return send(413)}
   let b
   try{b=JSON.parse(raw)}catch{return send(400)}
   if(!b||typeof b.id!=='string'||! /^[a-f0-9-]{36}$/.test(b.id))return send(400)
   const {id,status,paid,name,phone,address,cart,payment}=b
   if(req.method==='PATCH'){
    if(![0,1].includes(paid)||!statuses.includes(status))return send(400)
    const result=await db.query('UPDATE orders SET status=$1,paid=$2 WHERE id=$3',[status,paid,id])
    return send(result.rowCount?200:404)
   }
   if(typeof name!=='string'||name.trim().length<2||name.length>80||
      typeof phone!=='string'||!/^\d{10}$/.test(phone)||
      typeof address!=='string'||address.trim().length<8||address.length>400||
      !payments.includes(payment)||!Array.isArray(cart)||cart.length!==products.length||
      !cart.every(n=>Number.isInteger(n)&&n>=0&&n<=99)||!cart.some(Boolean))return send(400)
   const total=products.reduce((s,p)=>s+p.price*cart[p.id],0)
   const items=products.filter(p=>cart[p.id]).map(p=>cart[p.id]+' × '+p.name+' ('+p.unit+')').join(', ')
   await db.query('INSERT INTO orders(id,created,name,phone,address,items,total,payment) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO NOTHING',
    [id,new Date(),name,phone,address,items,total,payment])
   return send(200,{id,total})
  }catch{if(!res.headersSent)send(503)}
 })
}
