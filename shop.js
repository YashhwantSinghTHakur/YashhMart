const $=s=>document.querySelector(s),modal=$('dialog'),local=localStorage
const sheets=["groceries","fruit","veg","dairy","pantry","treats"]
const photo=i=>`<i style="background-image:url(/${sheets[Math.floor(i/16)]}.webp);background-position:${i%4*100/3}% ${Math.floor(i%16/4)*100/3}%"></i>`
const blank=()=>products.map(()=>0)
const previous=JSON.parse(local.ymcart||'null')||[]
let cart=products.map(({id})=>previous[id]??0),fav=JSON.parse(local.ymfav||'[]'),cat=0,key='',busy=false
function selectCat(n,jump){cat=n;$('.search input').value='';render();if(jump)$('section').scrollIntoView({behavior:'smooth'})}
function save(i){fav=fav.includes(i)?fav.filter(x=>x!==i):fav.concat(i);local.ymfav=JSON.stringify(fav);render()}
function change(i,d){cart[i]=Math.max(0,Math.min(99,cart[i]+d));local.ymcart=JSON.stringify(cart);key='';render();if(modal.open)basket()}
function qty(i){return cart[i]?`<div class="qty"><button aria-label="Decrease" onclick="change(${i},-1)">−</button>${cart[i]}<button aria-label="Increase" onclick="change(${i},1)">+</button></div>`:`<button class="add" onclick="change(${i},1)">Add <span>+</span></button>`}
function render(){
 $('.cart b').textContent=cart.reduce((a,b)=>a+b,0)
 const term=$('.search input').value.toLowerCase().trim()
 const q=term==='cakes'?'cake':term==='drink'||term==='drinks'?'beverages':term
 $('.hero').hidden=!!q||cat===-1
 $('.cats').innerHTML=categories.map((c,i)=>`<button class="${i===cat?'chosen':''}" onclick="selectCat(${i})"><div style="background:${['#ddf5e8','#ffeded','#eaf7df','#ebf5ff','#fff1df','#faf1e0','#fff6d7','#ffecdf'][i]}">${i?photo([0,4,5,2,3,6,8,7][i]):'<svg><use href="#grid"/></svg>'}</div>${c}</button>`).join('')
 $('#heading').textContent=q?'Search results':cat===-1?'Saved items':cat?categories[cat]:'All groceries ('+products.length+')'
 $('#reset').hidden=!q&&!cat
 $('.grid').innerHTML=products.filter(p=>(cat===-1?fav.includes(p.id):!cat||cat===p.cat)&&(p.name+' '+categories[p.cat]).toLowerCase().includes(q)).map(({id,name,unit,price,mrp})=>`<article>
 ${mrp?'<small>'+Math.round(100-price*100/mrp)+'% OFF</small>':''}<button class="heart" aria-label="Save ${name}" aria-pressed="${fav.includes(id)}" onclick="save(${id})"><svg><use href="#heart"/></svg></button>
 ${photo(id)}<strong>${name}</strong><p>${unit}</p><div class="between"><strong>₹${price} ${mrp?'<del>₹'+mrp+'</del>':''}</strong>${qty(id)}</div></article>`).join('')||'<p class="empty">'+(cat===-1?'Tap the heart on a product to save it here.':'No matches. Try another search.')+'</p>'
}
function show(title,body){modal.innerHTML=`<div class="between"><h2>${title}</h2><button aria-label="Close" onclick="modal.close()">×</button></div>`+body;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.oncancel=e=>{if(busy)e.preventDefault()}
function basket(check=false){
 if(!cart.some(Boolean))return show('My cart','<p>Your cart is empty. Add groceries to get started.</p>')
 const total=products.reduce((s,p)=>s+p.price*cart[p.id],0)
 show(check?'Checkout':'My cart',products.filter(p=>cart[p.id]).map(p=>`<div class="line">${photo(p.id)}<div>${p.name}<p>${cart[p.id]} × ${p.unit} · ₹${p.price*cart[p.id]}</p></div>${check?'':qty(p.id)}</div>`).join('')+`<p>Free delivery</p><h3>Total ₹${total}</h3>`+(!check?'<button class="primary wide" onclick="basket(true)">Checkout</button>':`<form>
 <label>Full name<input name="name" required minlength="2" maxlength="80"></label>
 <label>Mobile number<input name="phone" required type="tel" pattern="[0-9]{10}" placeholder="10 digits"></label>
 <label>Delivery address<textarea name="address" required minlength="8" maxlength="400" placeholder="House number, street, city and PIN code"></textarea></label>
 <h3>Payment method</h3>${payments.map((m,i)=>'<label class="radio"><input type="radio" name="payment" value="'+m+'" '+(!i?'checked':'')+'>'+m+'</label>').join('')}
 <p role="alert"></p><button class="primary wide">Place order · ₹${total}</button><button type="button" class="wide" onclick="basket()">Edit cart</button></form>`))
 if(check)$('form').onsubmit=async e=>{
 e.preventDefault();if(busy)return
 const data=Object.fromEntries(new FormData(e.target))
 busy=true;key ||= crypto.randomUUID()
 modal.querySelectorAll('button').forEach(b=>b.disabled=true)
 try{
 const r=await fetch('/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id:key,cart})})
 if(!r.ok)throw Error()
 await r.json()
 show('Order placed',`<h3>#${key.slice(0,8).toUpperCase()} · ₹${total}</h3><p>${data.payment}. Please pay when your groceries arrive.</p><button class="primary" onclick="modal.close()">Continue shopping</button>`)
 key='';cart=blank();local.ymcart=JSON.stringify(cart);render()
 }catch{$('[role=alert]').textContent='Could not confirm your order. Check your details and try again.'}finally{busy=false;modal.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
}
let dashboardKey=''
async function login(){
 rows=[];dashboardKey=''
 $('main').innerHTML=`<article class="login"><h2>Owner sign-in</h2>
 <form><label>Owner ID<input value="owner" readonly autocomplete="username"></label>
 <label>Dashboard password<input id="pass" autocomplete="current-password" type="password" required></label>
 <label class="radio"><input type="checkbox" id="reveal">Show password</label>
 <p role="alert"></p><button class="primary wide" type="submit">Sign in</button></form><a href="/">Return to shop</a></article>`
 const field=$('#pass')
 $('#reveal').onchange=e=>field.type=e.target.checked?'text':'password'
 $('form').onsubmit=async e=>{
  e.preventDefault()
  const button=$('button[type=submit]');button.disabled=true
  try{
   dashboardKey=field.value.trim()
   const result=await fetch('/orders',{headers:{'X-Dashboard-Key':dashboardKey}})
   if(result.status===401){$('[role=alert]').textContent='Incorrect dashboard password. Try again.';return}
   if(!result.ok)throw Error()
   await dashboard(await result.json())
  }catch{$('[role=alert]').textContent='Could not sign in. Try again.'}finally{button.disabled=false}
 }
}
let rows=[]
function esc(s){const a=document.createElement('span');a.textContent=s;return a.innerHTML}
async function dashboard(data){
 $('main').innerHTML='<p>Loading orders…</p>'
 try{
 if(!data){
 const r=await fetch('/orders',{headers:{'X-Dashboard-Key':dashboardKey}});if(!r.ok)throw Error()
 data=await r.json()
 }
 rows=data
 const live=rows.filter(o=>o.status!=='Cancelled'),sum=a=>a.reduce((s,o)=>s+o.total,0)
 $('main').innerHTML=`<div class="between"><h2>Owner dashboard</h2><a class="primary" href="/owner">Lock dashboard</a></div>
 <div class="metrics">${[['Orders',rows.length],['Sales excluding cancellations','₹'+sum(live)],['Payments received','₹'+sum(rows.filter(o=>o.paid))],['Awaiting payment','₹'+sum(live.filter(o=>!o.paid))]].map(([k,v])=>'<article>'+k+'<h2>'+v+'</h2></article>').join('')}</div>
 <div class="between"><h2>Order history</h2><button onclick="dashboard()">Refresh</button></div>${rows.map((o,i)=>`<article class="order"><div class="between"><strong>#${o.id.slice(0,8).toUpperCase()} · ₹${o.total}</strong>${new Date(o.created).toLocaleString('en-IN')}</div>
 <h3>${esc(o.name)} · ${esc(o.phone)}</h3><p>${esc(o.address)}</p>${esc(o.items)}
 <div class="line">${esc(o.payment)}<label>Delivery <select id="s${i}">${statuses.map(s=>'<option '+(o.status===s?'selected':'')+'>'+s+'</option>').join('')}</select></label><label><input id="p${i}" type="checkbox" ${o.paid?'checked':''}> Paid</label><button class="primary" onclick="update(${i},this)">Save</button></div></article>`).join('')||'<p>No orders yet. New orders will appear here.</p>'}`
 }catch{$('main').innerHTML='<p>Unable to load orders. <a href="/owner">Try again</a></p>'}
}
async function update(i,b){
 b.disabled=true
 try{
 const r=await fetch('/orders',{method:'PATCH',headers:{'X-Dashboard-Key':dashboardKey,'Content-Type':'application/json'},body:JSON.stringify({id:rows[i].id,status:$('#s'+i).value,paid:Number($('#p'+i).checked)})})
 if(!r.ok)throw Error()
 await dashboard()
 }catch{b.disabled=false;alert('Update failed. Please retry.')}
}
if(location.pathname==='/owner'){document.body.classList.add('admin');login();window.onpageshow=e=>{if(e.persisted)location.reload()}}
else{$('.search input').oninput=()=>{cat=0;render()};render()}


