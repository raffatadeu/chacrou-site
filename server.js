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
  try{const rows=await supa('listings?select=*&active=eq.true&order=created_at.desc');return json(res,200,{listings:rows,source:'supabase'})}catch(e){return json(res,502,{error:'banco indisponível'})}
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
   return json(res,200,{blocked_dates:saved});
  }catch(e){return json(res,502,{error:'não foi possível atualizar o calendário'})}
 }
 let file=path.join(root,url.pathname==='/'?'index.html':decodeURIComponent(url.pathname));
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
 fs.createReadStream(file).pipe(res);
}).listen(port,()=>console.log('Chacrou em http://localhost:'+port));
