const http=require('http'),fs=require('fs'),path=require('path');
const port=process.env.PORT||3000,root=path.join(__dirname,'public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};

const SUPA_URL=process.env.SUPABASE_URL||'https://ffoybnyaroiiikfbbmse.supabase.co';
const SUPA_KEY=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_ANON_KEY||'';
async function supa(pathname,opts={},userToken){const r=await fetch(SUPA_URL+'/rest/v1/'+pathname,{...opts,headers:{apikey:SUPA_KEY,Authorization:'Bearer '+(userToken||SUPA_KEY),'Content-Type':'application/json',Prefer:'return=representation',...(opts.headers||{})}});const t=await r.text();let data;try{data=JSON.parse(t)}catch{data=t}if(!r.ok)throw new Error('supabase '+r.status);return data}
function json(res,code,obj){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
function readBody(req){return new Promise((resolve,reject)=>{let b='';req.on('data',c=>{b+=c;if(b.length>8e6)req.destroy()});req.on('end',()=>{try{resolve(JSON.parse(b||'{}'))}catch(e){reject(e)}})})}
const clean=(v,n=200)=>String(v||'').slice(0,n);
http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:true,service:'chacrou'}));}
 if(url.pathname==='/config.js'){
  const cfg={supabaseUrl:process.env.SUPABASE_URL||'https://ffoybnyaroiiikfbbmse.supabase.co',supabaseAnonKey:process.env.SUPABASE_ANON_KEY||'',adminEmail:process.env.ADMIN_EMAIL||'',freeUntil:process.env.FREE_UNTIL||'2027-03-28',feePercent:Number(process.env.FEE_PERCENT||5)};
  res.writeHead(200,{'Content-Type':types['.js'],'Cache-Control':'no-store'});return res.end('window.CHACROU_CONFIG='+JSON.stringify(cfg)+';');
 }

 if(url.pathname==='/api/listings'&&req.method==='GET'){
  if(!SUPA_KEY)return json(res,200,{listings:[],source:'none'});
  try{const rows=await supa('listings?select=*&active=eq.true&order=created_at.desc');
   for(const r of rows){const pend=Array.isArray(r.pending_blocks)?r.pending_blocks:[];const alive=pend.filter(x=>new Date(x.until)>new Date());if(alive.length!==pend.length){const expired=pend.filter(x=>new Date(x.until)<=new Date()).flatMap(x=>x.dates||[]);r.blocked_dates=(r.blocked_dates||[]).filter(d=>!expired.includes(d));r.pending_blocks=alive;try{await supa('listings?id=eq.'+r.id,{method:'PATCH',body:JSON.stringify({blocked_dates:r.blocked_dates,pending_blocks:alive})})}catch(e){}}}
   return json(res,200,{listings:rows,source:'supabase'})}catch(e){return json(res,502,{error:'banco indisponível'})}
 }
 if(url.pathname==='/api/listings'&&req.method==='POST'){
  if(!SUPA_KEY)return json(res,503,{error:'banco não configurado'});
  try{const token=(req.headers.authorization||'').replace('Bearer ','');if(!token)return json(res,401,{error:'conta verificada necessária para anunciar'});const b=await readBody(req);
   if(!clean(b.title)||!clean(b.city)||!(Number(b.price)>0))return json(res,400,{error:'nome, cidade e diária são obrigatórios'});
   const row={title:clean(b.title,120),city:clean(b.city,80),neighborhood:clean(b.neighborhood,80),price:Number(b.price),weekend:Number(b.weekend)||Number(b.price),cleaning:Number(b.cleaning)||0,bedrooms:Math.min(20,Math.max(1,Number(b.bedrooms)||2)),capacity:Math.min(500,Math.max(1,Number(b.capacity)||10)),amenities:Array.isArray(b.amenities)?b.amenities.slice(0,20).map(x=>clean(x,40)):[],description:clean(b.description,2000),img:clean(b.img,2000000),blocked_dates:Array.isArray(b.blockedDates)?b.blockedDates.slice(0,366):[],visit_slots:Array.isArray(b.visitSlots)?b.visitSlots.slice(0,30):[],example:false,active:true,owner_id:(()=>{try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).sub}catch(e){return null}})()};
   const saved=await supa('listings',{method:'POST',body:JSON.stringify(row)},token);
   return json(res,201,{listing:saved[0]});
  }catch(e){return json(res,502,{error:'não foi possível salvar o anúncio'})}
 }
 if(url.pathname==='/api/listings/block'&&req.method==='POST'){
  if(!SUPA_KEY)return json(res,503,{error:'banco não configurado'});
  try{const b=await readBody(req);const id=Number(b.id);const dates=(Array.isArray(b.dates)?b.dates:[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0,366);
   if(!id||!dates.length)return json(res,400,{error:'anúncio e datas obrigatórios'});
   const token=(req.headers.authorization||'').replace('Bearer ','');if(!token)return json(res,401,{error:'conta verificada necessária'});
   const saved=await supa('rpc/block_listing_dates',{method:'POST',body:JSON.stringify({p_id:id,p_dates:dates,p_unblock:!!b.unblock})},token);
   if(b.pendingUntil&&!b.unblock){try{await supa('rpc/add_pending_block',{method:'POST',body:JSON.stringify({p_id:id,p_dates:dates,p_until:b.pendingUntil})},token)}catch(e){}}
   return json(res,200,{blocked_dates:saved});
  }catch(e){return json(res,502,{error:'não foi possível atualizar o calendário'})}
 }
 const SEED_OG={1:{title:'Recanto das Palmeiras',city:'Monte Mor',neighborhood:'Jardim Paulista',price:650,bedrooms:3,capacity:20,img:'https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=900&q=80'},2:{title:'Chácara Lago Azul',city:'Indaiatuba',neighborhood:'Recreio Campestre',price:780,bedrooms:4,capacity:15,img:'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80'},3:{title:'Espaço Festa no Campo',city:'Hortolândia',neighborhood:'Jardim Amanda',price:1200,bedrooms:2,capacity:80,img:'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80'},4:{title:'Sítio Boa Vista',city:'Itu',neighborhood:'Estrada do Pirapitingui',price:480,bedrooms:3,capacity:12,img:'https://images.unsplash.com/photo-1449157291145-7efd050a4d0e?auto=format&fit=crop&w=900&q=80'},5:{title:'Casa de Campo Ipê Amarelo',city:'Atibaia',neighborhood:'Portão',price:890,bedrooms:4,capacity:18,img:'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80'},6:{title:'Recanto do Sossego',city:'Campinas',neighborhood:'Sousas',price:720,bedrooms:3,capacity:16,img:'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80'}};
const MP_ID=process.env.MP_CLIENT_ID||'',MP_SECRET=process.env.MP_CLIENT_SECRET||'',RPC_KEY=process.env.RPC_KEY||'';
 if(url.pathname==='/api/mercadopago/connect'){
  const owner=url.searchParams.get('owner')||'';
  if(!MP_ID)return json(res,503,{error:'Mercado Pago ainda não configurado'});
  const auth='https://auth.mercadopago.com.br/authorization?client_id='+encodeURIComponent(MP_ID)+'&response_type=code&platform_id=mp&redirect_uri='+encodeURIComponent('https://chacrou.com.br/api/mercadopago/callback')+'&state='+encodeURIComponent(owner);
  res.writeHead(302,{Location:auth});return res.end();
 }
 if(url.pathname==='/api/mercadopago/callback'){
  try{const code=url.searchParams.get('code'),owner=url.searchParams.get('state');
   const r=await fetch('https://api.mercadopago.com/oauth/token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({client_id:MP_ID,client_secret:MP_SECRET,grant_type:'authorization_code',code,redirect_uri:'https://chacrou.com.br/api/mercadopago/callback'})});
   const j=await r.json();if(!r.ok||!j.access_token)throw new Error('oauth');
   await supa('rpc/save_mp_account',{method:'POST',body:JSON.stringify({p_owner:owner,p_access:j.access_token,p_refresh:j.refresh_token||'',p_mp_user:String(j.user_id||''),p_key:RPC_KEY})});
   res.writeHead(302,{Location:'/?mp=connected'});return res.end();
  }catch(e){res.writeHead(302,{Location:'/?mp=error'});return res.end()}
 }
 if(url.pathname==='/api/mercadopago/status'){
  try{const owner=url.searchParams.get('owner')||'';const t=owner?await supa('rpc/get_mp_token',{method:'POST',body:JSON.stringify({p_owner:owner,p_key:RPC_KEY})}):null;return json(res,200,{connected:!!t})}catch(e){return json(res,200,{connected:false})}
 }
 if(url.pathname==='/api/mercadopago/webhook'&&req.method==='POST'){
  try{const b=await readBody(req);const payId=(b.data&&b.data.id)||url.searchParams.get('data.id');
   if(payId&&(b.type==='payment'||b.topic==='payment')){
    const tok=await (await fetch('https://api.mercadopago.com/oauth/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'client_credentials',client_id:MP_ID,client_secret:MP_SECRET})})).json();
    const pay=await (await fetch('https://api.mercadopago.com/v1/payments/'+payId,{headers:{Authorization:'Bearer '+tok.access_token}})).json();
    if(pay.status==='approved'&&pay.external_reference){
     const rows=await supa('rpc/confirm_reservation',{method:'POST',body:JSON.stringify({p_ref:pay.external_reference,p_key:RPC_KEY})});
     const r=rows&&rows[0];
     if(r&&process.env.RESEND_API_KEY&&r.guest_email){await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.RESEND_API_KEY},body:JSON.stringify({from:'Chacrou <nao-responda@chacrou.com.br>',to:[r.guest_email],subject:'Reserva confirmada e paga no Chacrou: '+r.listing_title,html:'<h2>Reserva confirmada e paga ✅</h2><p>Chácara: <b>'+r.listing_title+'</b></p><p>Entrada: '+r.checkin+' · Saída: '+r.checkout+'</p><p>Valor pago: R$ '+Number(r.total).toFixed(2).replace('.',',')+'</p><h3>Contrato assinado</h3><p>'+(r.contract_text||'')+'</p><p>Postou, reservou, relaxou! chacrou.com.br</p>'})})}
    }
   }}catch(e){}
  return json(res,200,{ok:true})}
 if(url.pathname==='/api/reservations/pay'&&req.method==='POST'){
  try{const token=(req.headers.authorization||'').replace('Bearer ','');if(!token)return json(res,401,{error:'conta verificada necessária'});
   const b=await readBody(req);const listingId=Number(b.listingId),amount=Number(b.amount);
   if(!listingId||!(amount>0))return json(res,400,{error:'reserva inválida'});
   const rows=await supa('listings?id=eq.'+listingId+'&select=id,title,owner_id');if(!rows.length||!rows[0].owner_id)return json(res,404,{error:'anúncio sem dono conectado'});
   const sellerToken=await supa('rpc/get_mp_token',{method:'POST',body:JSON.stringify({p_owner:rows[0].owner_id,p_key:RPC_KEY})});
   if(!sellerToken)return json(res,409,{error:'dono ainda não conectou o Mercado Pago'});
   const free=new Date()<new Date(process.env.FREE_UNTIL||'2027-03-28');
   const fee=free?0:Math.round(amount*(Number(process.env.FEE_PERCENT||5)/100)*100)/100;
   if(process.env.RESEND_API_KEY&&b.guestEmail){try{await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+process.env.RESEND_API_KEY},body:JSON.stringify({from:'Chacrou <nao-responda@chacrou.com.br>',to:[b.guestEmail],subject:'Reserva confirmada no Chacrou: '+rows[0].title,html:'<h2>Reserva no Chacrou</h2><p>Chácara: <b>'+rows[0].title+'</b></p><p>Entrada: '+b.checkin+' · Saída: '+b.checkout+'</p><p>Valor total: R$ '+Number(amount).toFixed(2).replace('.',',')+'</p><h3>Contrato assinado</h3><p>Nome: '+clean(b.guestName,120)+'<br>CPF: '+clean(b.cpf,20)+'<br>Endereço: '+clean(b.address,300)+'<br>Assinatura: '+clean(b.guestName,120)+'</p><p>Cancelamento com mais de 72h: reembolso total. A menos de 72h: taxa de 20%.</p><p>Postou, reservou, relaxou! chacrou.com.br</p>'})})}catch(e){}}
   try{await supa('rpc/save_reservation',{method:'POST',body:JSON.stringify({p_listing:listingId,p_owner:rows[0].owner_id,p_guest_name:clean(b.guestName,120),p_checkin:b.checkin||null,p_checkout:b.checkout||null,p_total:amount,p_ref:String(b.reservationId||''),p_email:clean(b.guestEmail,160),p_contract:clean('Nome: '+b.guestName+'<br>CPF: '+b.cpf+'<br>Endereço: '+b.address+'<br>Assinatura: '+b.guestName,600),p_key:RPC_KEY})})}catch(e){}
   const pref={items:[{title:'Reserva Chacrou: '+rows[0].title,quantity:1,currency_id:'BRL',unit_price:amount}],marketplace_fee:fee,external_reference:String(b.reservationId||''),back_urls:{success:'https://chacrou.com.br/?pay=success',failure:'https://chacrou.com.br/?pay=failure',pending:'https://chacrou.com.br/?pay=pending'},auto_return:'approved',notification_url:'https://chacrou.com.br/api/mercadopago/webhook'};
   const r=await fetch('https://api.mercadopago.com/checkout/preferences',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sellerToken},body:JSON.stringify(pref)});
   const j=await r.json();if(!r.ok||!j.init_point)return json(res,502,{error:'Mercado Pago não criou o pagamento'});
   return json(res,200,{url:j.init_point});
  }catch(e){return json(res,502,{error:'não foi possível iniciar o pagamento'})}
 }
 if(url.pathname==='/api/listings/update'&&req.method==='POST'){
  try{const token=(req.headers.authorization||'').replace('Bearer ','');if(!token)return json(res,401,{error:'conta necessária'});const b=await readBody(req);const id=Number(b.id);if(!id)return json(res,400,{error:'anúncio inválido'});
   if(b.delete){await supa('listings?id=eq.'+id,{method:'DELETE'},token);return json(res,200,{ok:true})}
   const row={title:clean(b.title,120),city:clean(b.city,80),neighborhood:clean(b.neighborhood,80),price:Number(b.price),weekend:Number(b.weekend)||Number(b.price),cleaning:Number(b.cleaning)||0,bedrooms:Math.min(20,Math.max(1,Number(b.bedrooms)||2)),capacity:Math.min(500,Math.max(1,Number(b.capacity)||10)),description:clean(b.description,2000)};
   if(!row.title||!row.city||!(row.price>0))return json(res,400,{error:'nome, cidade e diária são obrigatórios'});
   const saved=await supa('listings?id=eq.'+id,{method:'PATCH',body:JSON.stringify(row)},token);return json(res,200,{listing:saved[0]});
  }catch(e){return json(res,502,{error:'não foi possível salvar'})}
 }
 if(url.pathname==='/api/reservations/received'){
  try{const token=(req.headers.authorization||'').replace('Bearer ','');if(!token)return json(res,401,{error:'conta necessária'});
   const owner=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).sub;
   const rows=await supa('rpc/list_received_reservations',{method:'POST',body:JSON.stringify({p_owner:owner,p_key:RPC_KEY})});
   return json(res,200,{reservations:rows||[]})}catch(e){return json(res,200,{reservations:[]})}
 }
 if(url.pathname==='/api/chat'&&req.method==='POST'){
  try{const token=(req.headers.authorization||'').replace('Bearer ','');if(!token)return json(res,401,{error:'conta necessária'});const b=await readBody(req);
   const sender=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).sub;
   await supa('rpc/save_message',{method:'POST',body:JSON.stringify({p_listing:Number(b.listingId),p_sender:sender,p_sender_name:clean(b.senderName,80),p_text:clean(b.text,2000),p_audio:clean(b.audio,3000000),p_key:RPC_KEY})});
   return json(res,200,{ok:true})}catch(e){return json(res,502,{error:'não foi possível enviar'})}
 }
 if(url.pathname==='/api/chat'){
  try{const rows=await supa('rpc/list_messages',{method:'POST',body:JSON.stringify({p_listing:Number(url.searchParams.get('listingId')),p_key:RPC_KEY})});return json(res,200,{messages:rows||[]})}catch(e){return json(res,200,{messages:[]})}
 }
 const photoMatch=url.pathname.match(/^\/api\/listings\/(\d+)\/photo$/);
 if(photoMatch){try{const rows=await supa('listings?id=eq.'+photoMatch[1]+'&select=img');const img=rows[0]&&rows[0].img||'';const m=img.match(/^data:(image\/[a-z+]+);base64,(.+)$/);if(m){res.writeHead(200,{'Content-Type':m[1],'Cache-Control':'public,max-age=86400'});return res.end(Buffer.from(m[2],'base64'))}res.writeHead(302,{Location:'/logo.png'});return res.end()}catch(e){res.writeHead(302,{Location:'/logo.png'});return res.end()}}
 if((url.pathname==='/'||url.pathname==='/index.html')&&url.searchParams.get('chacara')){
  try{const id=Number(url.searchParams.get('chacara'));let rows=id?await supa('listings?id=eq.'+id+'&select=title,city,neighborhood,price,capacity,bedrooms'):[];if(!rows.length&&SEED_OG[id])rows=[SEED_OG[id]];let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
   if(rows.length){const l=rows[0],esc=x=>String(x||'').replace(/"/g,'&quot;');const title=esc(l.title+' — '+l.city+'/'+(l.neighborhood||''));const desc=esc('R$ '+Number(l.price).toFixed(2).replace('.',',')+'/diária · '+l.capacity+' pessoas · '+l.bedrooms+' quartos. Reserve no Chacrou!');
    html=html.replace(/<meta property="og:title"[^>]*>/,'<meta property="og:title" content="'+title+'">').replace(/<meta property="og:description"[^>]*>/,'<meta property="og:description" content="'+desc+'">').replace(/<meta property="og:url"[^>]*>/,'<meta property="og:url" content="https://chacrou.com.br/?chacara='+id+'"><meta property="og:image" content="https://chacrou.com.br/api/listings/'+id+'/photo"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">');}
   res.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-store'});return res.end(html)}catch(e){}
 }
 let file=path.join(root,url.pathname==='/'?'index.html':decodeURIComponent(url.pathname));
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
 fs.createReadStream(file).pipe(res);
}).listen(port,()=>console.log('Chacrou em http://localhost:'+port));
