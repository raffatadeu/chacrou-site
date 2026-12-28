const http=require('http'),fs=require('fs'),path=require('path');
const port=process.env.PORT||3000,root=path.join(__dirname,'public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon'};
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({ok:true,service:'chacrou'}));}
 if(url.pathname==='/config.js'){
  const cfg={supabaseUrl:process.env.SUPABASE_URL||'https://ffoybnyaroiiikfbbmse.supabase.co',supabaseAnonKey:process.env.SUPABASE_ANON_KEY||'',adminEmail:process.env.ADMIN_EMAIL||'',freeUntil:process.env.FREE_UNTIL||'2027-03-28',feePercent:Number(process.env.FEE_PERCENT||5)};
  res.writeHead(200,{'Content-Type':types['.js'],'Cache-Control':'no-store'});return res.end('window.CHACROU_CONFIG='+JSON.stringify(cfg)+';');
 }
 let file=path.join(root,url.pathname==='/'?'index.html':decodeURIComponent(url.pathname));
 if(!file.startsWith(root)||!fs.existsSync(file)||fs.statSync(file).isDirectory())file=path.join(root,'index.html');
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
 fs.createReadStream(file).pipe(res);
}).listen(port,()=>console.log('Chacrou em http://localhost:'+port));
