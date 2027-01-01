const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const cfg=window.CHACROU_CONFIG||{};const money=v=>Number(v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const seed=[
{id:1,title:'Recanto das Palmeiras',city:'Monte Mor',neighborhood:'Jardim Paulista',price:650,weekend:850,cleaning:150,bedrooms:3,capacity:20,amenities:['piscina','churrasqueira','wifi','estacionamento'],likes:18,loves:11,rating:4.9,reviews:7,img:'https://images.unsplash.com/photo-1572331165267-854da2b10ccc?auto=format&fit=crop&w=900&q=80',desc:'Piscina grande, área gourmet e gramado amplo a 10 minutos do centro.',example:true},
{id:2,title:'Chácara Lago Azul',city:'Indaiatuba',neighborhood:'Recreio Campestre',price:780,weekend:980,cleaning:180,bedrooms:4,capacity:15,amenities:['lago','churrasqueira','wifi','pet friendly'],likes:12,loves:9,rating:4.8,reviews:5,img:'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',desc:'Refúgio à beira do lago com deck, rede na varanda e muito verde.',example:true},
{id:3,title:'Espaço Festa no Campo',city:'Hortolândia',neighborhood:'Jardim Amanda',price:1200,weekend:1500,cleaning:300,bedrooms:2,capacity:80,amenities:['salão de festas','piscina','campo','estacionamento'],likes:21,loves:14,rating:4.7,reviews:9,img:'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=900&q=80',desc:'Estrutura para festas e eventos com salão coberto e cozinha completa.',example:true},
{id:4,title:'Sítio Boa Vista',city:'Itu',neighborhood:'Estrada do Pirapitingui',price:480,weekend:620,cleaning:100,bedrooms:3,capacity:12,amenities:['piscina','pet friendly','wifi','churrasqueira'],likes:9,loves:13,rating:5,reviews:4,img:'https://images.unsplash.com/photo-1449157291145-7efd050a4d0e?auto=format&fit=crop&w=900&q=80',desc:'Pomar, horta, piscina e vista para as colinas.',example:true},
{id:5,title:'Casa de Campo Ipê Amarelo',city:'Atibaia',neighborhood:'Portão',price:890,weekend:1150,cleaning:200,bedrooms:4,capacity:18,amenities:['piscina','churrasqueira','ar-condicionado','wifi'],likes:16,loves:17,rating:4.9,reviews:8,img:'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80',desc:'Casa charmosa com pergolado gourmet e pôr do sol na varanda.',example:true},
{id:6,title:'Recanto do Sossego',city:'Campinas',neighborhood:'Sousas',price:720,weekend:920,cleaning:160,bedrooms:3,capacity:16,amenities:['piscina','churrasqueira','wifi','playground'],likes:11,loves:8,rating:4.8,reviews:6,img:'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',desc:'Área gourmet completa e gramado para as crianças em Sousas.',example:true}];
seed.forEach((l,i)=>{l.blockedDates=[5,6,12].map(d=>{const t=new Date();t.setDate(t.getDate()+d+i);return t.toISOString().slice(0,10)});l.visitSlots=[{weekday:6,time:'10:00',recurring:true},{weekday:0,time:'15:00',recurring:true}]});
let state=JSON.parse(localStorage.getItem('chacrouState')||'null')||{listings:seed,favs:[],likes:[],loves:[],user:null,reservations:[],reviews:[],mpConnected:false,pixKey:'',transferred:0};
let amenity='';
const save=()=>localStorage.setItem('chacrouState',JSON.stringify(state));
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2800)};
const score=l=>l.likes+l.loves*2+(l.boosted?100:0);

const iso=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)};
const fmtDate=s=>s?new Date(s+'T12:00').toLocaleDateString('pt-BR'):'';
const WEEKDAYS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
function calendarHTML(month,blocked,selected,range,toggle){
 const y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),today=iso(new Date());
 let h=`<div class="cal"><div class="cal-head"><button type="button" data-cal-nav="-1">‹</button><b>${first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</b><button type="button" data-cal-nav="1">›</button></div><div class="cal-grid">${['D','S','T','Q','Q','S','S'].map(d=>`<span class="dow">${d}</span>`).join('')}`;
 for(let i=0;i<first.getDay();i++)h+='<span class="cal-day empty"></span>';
 for(let d=1;d<=days;d++){const s=iso(new Date(y,m,d)),isBlocked=blocked.includes(s),past=s<today;
  const cls=['cal-day',s===today?'today':'',selected===s?'selected':'',range&&range[0]&&range[1]&&s>=range[0]&&s<=range[1]?'selected':'',toggle&&isBlocked?'toggle-blocked':''].join(' ');
  const dis=(!toggle&&(isBlocked||past))||(toggle&&past)?'disabled':'';
  h+=`<button type="button" class="${cls}" data-cal-day="${s}" ${dis} title="${isBlocked?'Indisponível':'Disponível'}">${d}</button>`}
 return h+'</div></div>'}
function mountCalendar(el,opts){let month=new Date();month.setDate(1);
 const draw=()=>{el.innerHTML=calendarHTML(month,opts.blocked(),opts.selected(),opts.range?opts.range():null,opts.toggle);
  el.querySelectorAll('[data-cal-nav]').forEach(b=>b.onclick=()=>{month.setMonth(month.getMonth()+Number(b.dataset.calNav));draw()});
  el.querySelectorAll('[data-cal-day]').forEach(b=>b.onclick=()=>{opts.onPick(b.dataset.calDay);draw()})};
 draw();return draw}
function filtered(){let a=[...state.listings];const q=$('#q').value.toLowerCase(),c=$('#city').value;
 a=a.filter(l=>(!q||`${l.title} ${l.city} ${l.neighborhood}`.toLowerCase().includes(q))&&(!c||l.city===c)&&(!amenity||l.amenities.includes(amenity)));
 const s=$('#sort').value;a.sort((x,y)=>s==='priceAsc'?x.price-y.price:s==='priceDesc'?y.price-x.price:s==='rating'?y.rating-x.rating:score(y)-score(x));return a}
function card(l,i){const fav=state.favs.includes(l.id),like=state.likes.includes(l.id),love=state.loves.includes(l.id);
 return `<article class="card"><div class="photo"><img src="${l.img}" alt="${l.title}">${i<3?'<span class="badge">Recomendada</span>':''}${l.example?'<span class="badge" style="top:48px;background:#19B8D6">Exemplo</span>':''}<button class="fav" onclick="toggleFav(${l.id})" aria-label="Favoritar">${fav?'🔖':'🤍'}</button></div>
 <div class="body"><div class="price">${money(l.price)} <small>/diária</small></div><h3>${l.title}</h3><p class="muted">${l.city} · ${l.neighborhood}<br>${l.capacity} pessoas · ${l.bedrooms} quartos · ⭐ ${l.rating} (${l.reviews})</p>
 <p>${l.amenities.slice(0,4).join(' · ')}</p><div class="reactions"><button class="${like?'on':''}" onclick="react(${l.id},'likes')">👍 Curtir ${l.likes}</button><button class="${love?'on':''}" onclick="react(${l.id},'loves')">❤️ Amei ${l.loves}</button></div>
 <button class="primary" onclick="openDetail(${l.id})">Ver e reservar</button></div></article>`}
function render(){const list=filtered();$('#grid').innerHTML=list.map(card).join('')||'<p>Nenhuma chácara encontrada.</p>';
 const favs=state.listings.filter(l=>state.favs.includes(l.id));$('#favGrid').innerHTML=favs.map(card).join('')||'<p>Você ainda não favoritou nenhuma chácara.</p>';
 $('#mineList').innerHTML=state.reservations.map(r=>`<article class="card body"><h3>${r.title}</h3><p>${r.checkin} a ${r.checkout} · Total ${money(r.total)} · Pago ${money(r.deposit)}</p><p class="muted">Contrato assinado digitalmente · pagamento pelo Mercado Pago · cancelamento a menos de 72h tem taxa de 20%.</p><button onclick="openChat(${r.listingId||0})">💬 Falar com o locador</button> <button onclick="cancelRes('${r.id}')">Cancelar reserva</button> <button onclick="reviewRes('${r.id}')">Avaliar</button></article>`).join('')||'<p>Nenhuma reserva ou visita ainda.</p>';
 $('#authBtn').textContent=state.user?state.user.name.split(' ')[0]:'Entrar';
 const isAdmin=state.user&&cfg.adminEmail&&state.user.email.toLowerCase()===cfg.adminEmail.toLowerCase();$('#adminTab').hidden=!isAdmin;
 if(isAdmin)$('#adminStats').innerHTML=`<article><h3>${state.listings.length}</h3><p>anúncios</p></article><article><h3>${state.reservations.length}</h3><p>reservas</p></article><article><h3>${cfg.feePercent||5}%</h3><p>taxa após período grátis</p></article><article><h3>${cfg.freeUntil||'2027-03-28'}</h3><p>grátis até</p></article>`;
 save();drawWallet()}

function mpBalances(){const today=iso(new Date());let blocked=0,released=0;
 (state.reservations||[]).filter(r=>r.total>0).forEach(r=>{if(r.checkout&&r.checkout<today)released+=r.total;else blocked+=r.total});
 released=Math.max(0,released-(state.transferred||0));return{blocked,released,transferred:state.transferred||0}}
function drawWallet(){const b=mpBalances();const set=(id,v)=>{const e=$(id);if(e)e.textContent=money(v)};
 set('#mpBlocked',b.blocked);set('#mpReleased',b.released);set('#mpTransferred',b.transferred);
 const st=$('#mpStatus');if(st)st.textContent=state.mpConnected?'Conta Mercado Pago conectada. O recebimento segue o prazo configurado na sua conta do Mercado Pago.':'Conta Mercado Pago ainda não conectada. Toque no botão verde e autorize na tela oficial.';
 const pk=$('#pixKey');if(pk&&state.pixKey&&!pk.value)pk.value=state.pixKey}
window.toggleFav=id=>{state.favs=state.favs.includes(id)?state.favs.filter(x=>x!==id):[...state.favs,id];render();toast('Favoritos atualizados')};
window.react=(id,k)=>{const l=state.listings.find(x=>x.id===id),arr=state[k];if(arr.includes(id)){state[k]=arr.filter(x=>x!==id);l[k]--}else{state[k].push(id);l[k]++}render()};
function shareText(l){return `🏡 ${l.title} — ${l.city}/${l.neighborhood}\n💰 ${money(l.price)}/diária · ${l.capacity} pessoas · ${l.bedrooms} quartos\n${l.amenities.join(' · ')}\nReserve no Chacrou: https://chacrou.com.br/?chacara=${l.id}`}
window.validCPF=v=>{const c=String(v||'').replace(/\D/g,'');if(c.length!==11||/^(\d)\1{10}$/.test(c))return false;for(const t of [9,10]){let sum=0;for(let i=0;i<t;i++)sum+=+c[i]*(t+1-i);if(((sum*10)%11)%10!==+c[t])return false}return true};
window.maskCPF=el=>{const c=el.value.replace(/\D/g,'').slice(0,11);el.value=c.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');const m=$('#cpfMsg');if(m){const ok=validCPF(c);m.textContent=c.length<11?'Digite os 11 números do CPF.':ok?'✅ CPF válido.':'❌ CPF inválido, confira os números.';m.style.color=ok?'#0E7A3D':'#c0392b'}};
window.lookupCEP=async el=>{const cep=el.value.replace(/\D/g,'');el.value=cep.replace(/(\d{5})(\d)/,'$1-$2');const m=$('#cepMsg');if(cep.length!==8){if(m)m.textContent='Digite os 8 números do CEP.';return}try{const r=await fetch('https://viacep.com.br/ws/'+cep+'/json/');const j=await r.json();if(j.erro)throw 0;$('#ctStreet').value=j.logradouro||'';$('#ctDistrict').value=j.bairro||'';$('#ctCity').value=j.localidade||'';$('#ctState').value=j.uf||'';if(m){m.textContent='✅ Endereço encontrado, confira e complete o número.';m.style.color='#0E7A3D'}}catch(e){if(m){m.textContent='❌ CEP não encontrado, confira ou preencha o endereço manualmente.';m.style.color='#c0392b'}}};
window.toggleDetailMode=function(mode){var r=mode==='reserve';document.getElementById('reserveBox').hidden=!r;document.getElementById('reservePayBox').hidden=!r;document.getElementById('visitBox').hidden=r;document.getElementById('btnReserve').className=r?'primary':'';document.getElementById('btnVisit').className=r?'':'primary'};window.updateReserveTotal=function(id){var l=state.listings.find(function(x){return x.id==id}),box=document.getElementById('reserveTotal');if(!l||!box)return;var a=window._checkin,b=window._checkout;if(!a||!b){box.innerHTML='Selecione entrada e saída para ver o total.';return}var nights=Math.max(1,Math.round((new Date(b)-new Date(a))/864e5)),daily=nights*l.price,subtotal=daily+l.cleaning,adminFee=Math.round(subtotal*0.05*100)/100,total=subtotal+adminFee;box.innerHTML='<b>Resumo da reserva</b><br>'+nights+' diária(s) × '+money(l.price)+' = '+money(daily)+'<br>Taxa de limpeza: '+money(l.cleaning)+'<br>Subtotal: '+money(subtotal)+'<br>Taxa administrativa (5%): '+money(adminFee)+'<br><b>Total: '+money(total)+'</b>'};window.openDetail=id=>{const l=state.listings.find(x=>x.id===id),d=$('#detail'),txt=encodeURIComponent(shareText(l)),url=encodeURIComponent('https://chacrou.com.br/?chacara='+id);
 const revs=state.reviews.filter(r=>r.listingId===id&&(r.approved||Date.now()-r.createdAt>15*864e5));
 d.innerHTML=`<button onclick="this.closest('dialog').close()">Fechar ✕</button><h2>${l.title}</h2><img src="${l.img}" style="width:100%;height:300px;object-fit:cover;border-radius:18px">
 <p><b>${money(l.price)}/diária</b> · fim de semana ${money(l.weekend)} · limpeza ${money(l.cleaning)}</p><p>${l.desc}</p><p class="muted">${l.city} · ${l.neighborhood} · ${l.capacity} pessoas · ${l.bedrooms} quartos</p>
 <h3>Compartilhar</h3><p class="row share"><a target="_blank" href="https://wa.me/?text=${txt}">WhatsApp</a><a target="_blank" href="https://www.facebook.com/sharer/sharer.php?u=${url}">Facebook</a><button onclick="navigator.clipboard.writeText(decodeURIComponent('${txt}'));toast('Texto copiado para grupo/Status')">Copiar para grupo ou Status</button></p>
 <h3>Você quer reservar ou visitar?</h3><div class="row" style="margin:12px 0"><button id="btnReserve" class="primary" onclick="toggleDetailMode('reserve')">Quero reservar</button><button id="btnVisit" onclick="toggleDetailMode('visit')">Quero visitar</button></div><div id="reserveBox"><h3>Dias disponíveis para locação</h3><p class="muted">Toque no dia de entrada e depois no dia de saída. Dias em cinza estão indisponíveis.</p><div id="reserveCalendar"></div><p id="reserveChosen" class="muted">Escolha entrada e saída no calendário.</p>
 <div id="reserveTotal" class="notice">Selecione entrada e saída para ver o total.</div></div><div id="visitBox" hidden><h3>Agendar visita</h3><p class="muted">Dias em branco estão disponíveis; dias em cinza estão indisponíveis e não dá para selecionar.${(l.visitSlots&&l.visitSlots.length)?'<br>Horários do dono: '+l.visitSlots.map(s=>WEEKDAYS[s.weekday]+' às '+s.time+(s.recurring?' (recorrente, toda semana)':'')).join(' · '):''}</p><div id="visitCalendar"></div><p id="visitChosen" class="muted">Escolha o dia da visita no calendário.</p><div class="row"><input type="time" id="visitTime" value="10:00"><button onclick="bookVisit(${id})">Agendar visita</button></div>
 </div><div id="reservePayBox"><p class="notice">Você paga o valor total antecipadamente pelo Mercado Pago, incluindo taxa administrativa de 5% da plataforma e assina o contrato no ato. As datas ficam reservadas para você por 1 hora; se o pagamento não for concluído nesse prazo, elas voltam a ficar disponíveis. Cancelamento com mais de 72h de antecedência: reembolso total. Cancelamento a menos de 72h do check-in: taxa de cancelamento de 20% do valor total, com reembolso de 80%.</p>
 <h3>Contrato de locação</h3>${l.ownerName?`<p class="notice"><b>Locador (dono da chácara):</b> ${l.ownerName}${l.ownerPhone?' · WhatsApp '+l.ownerPhone:''}${l.ownerEmail?' · '+l.ownerEmail:''}<br>Confira se quem está falando com você é essa pessoa. Nunca pague fora do Chacrou.</p>`:''}<p class="muted">Preencha com os dados do seu login. Todos os campos são obrigatórios para assinar.</p>
 <div class="form"><label>Nome completo *<input id="ctName" required placeholder="Nome completo" value="${state.user?state.user.name:''}"></label>
 <label>E-mail do login *<input id="ctEmail" type="email" required value="${state.user?state.user.email:''}"></label>
 <label>WhatsApp *<input id="ctPhone" required placeholder="(19) 99999-9999" value="${state.user?(state.user.phone||''):''}"></label>
 <label>CPF *<input id="ctCPF" required inputmode="numeric" placeholder="000.000.000-00" value="${state.user?(state.user.cpf||''):''}" oninput="maskCPF(this)"></label><p id="cpfMsg" class="muted"></p>
 <label>CEP *<input id="ctCEP" required inputmode="numeric" placeholder="00000-000" value="${state.user?(state.user.cep||''):''}" oninput="lookupCEP(this)"></label><p id="cepMsg" class="muted"></p>
 <label>Rua/Avenida *<input id="ctStreet" required value="${state.user?(state.user.street||''):''}"></label>
 <label>Número *<input id="ctNumber" required value="${state.user?(state.user.number||''):''}"></label>
 <label>Complemento<input id="ctComplement" value="${state.user?(state.user.complement||''):''}"></label>
 <label>Bairro *<input id="ctDistrict" required value="${state.user?(state.user.district||''):''}"></label>
 <label>Cidade *<input id="ctCity" required value="${state.user?(state.user.city||''):''}"></label>
 <label>Estado (UF) *<input id="ctState" required maxlength="2" value="${state.user?(state.user.state||''):''}"></label></div>
 <label>Assinatura (digite seu nome completo) *<input id="signName" placeholder="Nome completo"></label><p><button class="primary" onclick="reserve(${id})">Assinar contrato e pagar o total</button></p>
 </div><h3>Avaliações</h3>${revs.map(r=>`<p>${'⭐'.repeat(r.stars)} ${r.text}</p>`).join('')||'<p>Ainda sem avaliações publicadas.</p>'}`;d.showModal();
 window._visitDate='';window._checkin='';window._checkout='';
 mountCalendar($('#visitCalendar'),{blocked:()=>l.blockedDates||[],selected:()=>window._visitDate,onPick:s=>{window._visitDate=s;$('#visitChosen').textContent='Visita em '+fmtDate(s)+' ('+WEEKDAYS[new Date(s+'T12:00').getDay()]+')';const slot=(l.visitSlots||[]).find(x=>x.weekday===new Date(s+'T12:00').getDay());if(slot)$('#visitTime').value=slot.time}});
 mountCalendar($('#reserveCalendar'),{blocked:()=>l.blockedDates||[],selected:()=>window._checkin,range:()=>[window._checkin,window._checkout],onPick:s=>{if(!window._checkin||(window._checkin&&window._checkout)||s<=window._checkin){window._checkin=s;window._checkout='';updateReserveTotal(l.id)}else{const bad=(l.blockedDates||[]).some(x=>x>window._checkin&&x<s);if(bad){toast('Há dias indisponíveis nesse período');return}window._checkout=s;updateReserveTotal(l.id)}$('#reserveChosen').textContent='Entrada: '+fmtDate(window._checkin)+(window._checkout?' · Saída: '+fmtDate(window._checkout):' · agora toque no dia de saída')}})};
window.bookVisit=id=>{if(!state.user||!state.user.accessToken)return openAuth();if(!window._visitDate)return toast('Escolha o dia da visita no calendário');const l=state.listings.find(x=>x.id===id);state.reservations.push({id:'v'+Date.now(),title:'Visita: '+l.title,checkin:window._visitDate,checkout:$('#visitTime').value,total:0,deposit:0});render();toast('Visita agendada')};
window.reserve=id=>{if(!state.user||!state.user.accessToken)return openAuth();const l=state.listings.find(x=>x.id===id),a=new Date(window._checkin),b=new Date(window._checkout),nights=Math.max(1,Math.round((b-a)/864e5));
 if(isNaN(a)||isNaN(b)||b<=a){toast('Falta escolher a data de saída: toque no dia de entrada e depois no dia de saída no calendário');const cal=$('#detail .cal');if(cal)cal.scrollIntoView({behavior:'smooth',block:'center'});return}const ct={name:$('#ctName').value.trim(),email:$('#ctEmail').value.trim(),phone:$('#ctPhone').value.trim(),cpf:$('#ctCPF').value.trim(),cep:$('#ctCEP').value.trim(),street:$('#ctStreet').value.trim(),number:$('#ctNumber').value.trim(),complement:$('#ctComplement').value.trim(),district:$('#ctDistrict').value.trim(),city:$('#ctCity').value.trim(),state:$('#ctState').value.trim().toUpperCase()};
 if(ct.name.split(/\s+/).length<2)return toast('Preencha o nome completo no contrato');
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ct.email))return toast('Preencha um e-mail válido no contrato');
 if(ct.phone.replace(/\D/g,'').length<10)return toast('Preencha o WhatsApp com DDD no contrato');
 if(!validCPF(ct.cpf)){maskCPF($('#ctCPF'));return toast('CPF inválido, confira os números')}
 if(ct.cep.replace(/\D/g,'').length!==8)return toast('Preencha o CEP completo no contrato');
 if(!ct.street||!ct.number||!ct.district||!ct.city||ct.state.length!==2)return toast('Preencha o endereço completo: rua, número, bairro, cidade e estado');
 const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();if(!norm(ct.name).split(' ').every(w=>norm($('#signName').value).includes(w)))return toast('Assine digitando seu nome completo, igual ao campo Nome completo');
 Object.assign(state.user,ct);
 const subtotal=nights*l.price+l.cleaning;const adminFee=Math.round(subtotal*0.05*100)/100;const total=subtotal+adminFee;const days=[];for(let d=new Date(a);d<b;d.setDate(d.getDate()+1))days.push(d.toISOString().slice(0,10));l.blockedDates=[...new Set([...(l.blockedDates||[]),...days])].sort();fetch('/api/listings/block',{method:'POST',headers:apiHeaders(),body:JSON.stringify({id,dates:days,pendingUntil:new Date(Date.now()+36e5).toISOString()})}).catch(()=>{});state.reservations.push({id:'r'+Date.now(),listingId:id,title:l.title,checkin:window._checkin,checkout:window._checkout,total,deposit:total,contract:ct});$('#detail').close();render();toast('Reserva criada: total de '+money(total));
 if(!l.example){fetch('/api/reservations/pay',{method:'POST',headers:apiHeaders(),body:JSON.stringify({listingId:id,amount:total,reservationId:Date.now(),guestName:ct.name,guestEmail:ct.email,cpf:ct.cpf,address:ct.street+', '+ct.number+' - '+ct.district+', '+ct.city+'/'+ct.state+' CEP '+ct.cep,checkin:window._checkin,checkout:window._checkout})}).then(r=>r.json()).then(d=>{if(d.url)location.href=d.url;else toast(d.error||'Pagamento não iniciado')}).catch(()=>toast('Pagamento não iniciado'))}};
window.cancelRes=id=>{const r=state.reservations.find(x=>x.id===id);if(!r)return;const h=(new Date(r.checkin)-Date.now())/36e5;toast(h<72?'Cancelamento a menos de 72h: taxa de 20% ('+money(r.total*0.2)+'), reembolso de '+money(r.total*0.8):'Reserva cancelada com reembolso total de '+money(r.total));const days=[];for(let d=new Date(r.checkin);d<new Date(r.checkout);d.setDate(d.getDate()+1))days.push(d.toISOString().slice(0,10));const l=state.listings.find(x=>x.id===r.listingId);if(l)l.blockedDates=(l.blockedDates||[]).filter(x=>!days.includes(x));fetch('/api/listings/block',{method:'POST',headers:apiHeaders(),body:JSON.stringify({id:r.listingId,dates:days,unblock:true})}).catch(()=>{});state.reservations=state.reservations.filter(x=>x.id!==id);render()};
window.reviewRes=id=>{const r=state.reservations.find(x=>x.id===id);const stars=Number(prompt('Quantas estrelas? 1 a 5','5')),text=prompt('Seu comentário:');if(!text)return;
 state.reviews.push({listingId:r.listingId,stars:Math.min(5,Math.max(1,stars||5)),text,approved:false,createdAt:Date.now()});render();toast('Avaliação enviada: aguarda OK do dono ou publica em 15 dias')};
const authHeaders=()=>({'Content-Type':'application/json',apikey:cfg.supabaseAnonKey||''});
const userToken=()=>state.user&&state.user.accessToken;
const apiHeaders=()=>({'Content-Type':'application/json',...(userToken()?{Authorization:'Bearer '+userToken()}:{})});
async function authFetch(path,opts={}){const r=await fetch((cfg.supabaseUrl||'')+'/auth/v1/'+path,{...opts,headers:{...authHeaders(),...(opts.headers||{})}});const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.msg||j.message||j.error_description||'Não foi possível concluir');return j}
function openAuth(mode='login'){const d=$('#auth');
 const tabs=`<div class="row" style="margin:12px 0"><button class="${mode==='login'?'primary':''}" onclick="openAuth('login')">Entrar</button><button class="${mode==='signup'?'primary':''}" onclick="openAuth('signup')">Criar conta</button></div>`;
 if(mode==='login'){d.innerHTML=`<button onclick="this.closest('dialog').close()">Fechar ✕</button><h2>Entrar no Chacrou</h2>${tabs}
 <form id="loginForm" class="form" style="grid-template-columns:1fr"><label>E-mail<input name="email" type="email" required autocomplete="username"></label>
 <label>Senha<input name="password" type="password" required autocomplete="current-password"></label>
 <label class="check"><input type="checkbox" name="keep" checked> Manter logado neste aparelho</label>
 <button class="primary">Entrar</button></form><p style="text-align:center" class="muted">ou</p><button style="width:100%" onclick="googleLogin()">Continuar com Google</button>
 <p class="muted">Ainda não tem conta? <a href="#" onclick="openAuth('signup');return false">Criar conta</a></p><div id="codeArea"></div>`;d.showModal();
 $('#loginForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  try{const j=await authFetch('token?grant_type=password',{method:'POST',body:JSON.stringify({email:f.get('email'),password:f.get('password')})});
   const meta=(j.user&&j.user.user_metadata)||{};
   state.user={name:meta.name||'Usuário',email:f.get('email'),phone:meta.phone||'',id:j.user&&j.user.id,accessToken:j.access_token,refreshToken:j.refresh_token,verified:true,keep:!!f.get('keep')};
   if(!state.user.keep)sessionStorage.setItem('chacrouSessionOnly','1');else sessionStorage.removeItem('chacrouSessionOnly');
   d.close();render();toast('Bem-vindo de volta ao Chacrou!')}
  catch(err){toast('E-mail ou senha incorretos. Se ainda não tem conta, toque em Criar conta.')}};return}
 d.innerHTML=`<button onclick="this.closest('dialog').close()">Fechar ✕</button><h2>Criar conta no Chacrou</h2>${tabs}
 <p class="muted">Cadastro com link de verificação enviado para o seu e-mail. Sem clicar no link e criar sua senha forte, a conta não anuncia, não agenda visita e não reserva.</p>
 <form id="authForm" class="form" style="grid-template-columns:1fr"><label>Nome<input name="name" required></label><label>E-mail<input name="email" type="email" required></label>
 <label>WhatsApp<input name="phone" placeholder="(19) 99999-9999"></label><button class="primary">Receber link de verificação no e-mail</button></form>
 <p class="muted">Já tem conta? <a href="#" onclick="openAuth('login');return false">Entrar com e-mail e senha</a></p><div id="codeArea"></div>`;d.showModal();
 $('#authForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  window._pending={name:f.get('name'),email:f.get('email'),phone:f.get('phone')};
  localStorage.setItem('chacrouPending',JSON.stringify(window._pending));
  try{await authFetch('otp',{method:'POST',body:JSON.stringify({email:window._pending.email,create_user:true,email_redirect_to:'https://chacrou.com.br',data:{name:window._pending.name,phone:window._pending.phone}})});
  $('#codeArea').innerHTML=`<p class="notice">Enviamos um link de verificação para <b>${window._pending.email}</b>. Abra o e-mail e clique no link para voltar ao Chacrou e criar sua senha forte. Confira também o spam.</p>`;toast('Link enviado para o seu e-mail')}
  catch(err){toast('Não foi possível enviar o link: '+err.message)}}}
window.openAuth=openAuth;
window.googleLogin=()=>{location.href=(cfg.supabaseUrl||'')+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent('https://chacrou.com.br')}
if(sessionStorage.getItem('chacrouSessionOnly')&&state.user&&state.user.keep===false){state.user=null}
window.setPassword=async()=>{const p=$('#newPassword').value;
 if(!/^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/.test(p))return toast('Senha fraca: use letra, número e especial');
 try{await authFetch('user',{method:'PUT',headers:{Authorization:'Bearer '+state.user.accessToken},body:JSON.stringify({password:p,data:{name:state.user.name,phone:state.user.phone}})});
  $('#auth').close();render();toast('E-mail verificado e senha criada. Bem-vindo ao Chacrou!')}
 catch(err){toast('Não foi possível criar a senha: '+err.message)}};
(function handleAuthReturn(){const h=new URLSearchParams(location.hash.slice(1));const token=h.get('access_token');if(!token)return;
 const pending=JSON.parse(localStorage.getItem('chacrouPending')||'{}');
 state.user={name:pending.name||'Usuário',email:pending.email||'',phone:pending.phone||'',accessToken:token,refreshToken:h.get('refresh_token'),verified:true};
 history.replaceState(null,'',location.pathname);save();
 setTimeout(()=>{const d=$('#auth');d.innerHTML=`<h2>E-mail verificado ✅</h2><p class="muted">Agora crie sua senha forte para concluir a conta.</p><label>Senha forte<input id="newPassword" type="password" placeholder="mín. 6, letra, número e especial"></label><p><button class="primary" onclick="setPassword()">Criar senha e entrar</button></p>`;d.showModal()},300)})();
$('#authBtn').onclick=()=>state.user?(confirm('Sair da conta?')&&(state.user=null,render())):openAuth();
$$('nav button').forEach(b=>b.onclick=()=>{$$('nav button').forEach(x=>x.classList.toggle('active',x===b));$$('.view').forEach(v=>v.classList.toggle('active',v.id==='view-'+b.dataset.view))});
$('#theme').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('chacrouTheme',document.body.className)};if(localStorage.getItem('chacrouTheme')==='dark')document.body.classList.add('dark');
['piscina','churrasqueira','wifi','pet friendly','salão de festas','campo'].forEach(a=>{const b=document.createElement('button');b.textContent=a;b.onclick=()=>{amenity=amenity===a?'':a;$$('#amenities button').forEach(x=>x.classList.toggle('on',x.textContent===amenity));render()};$('#amenities').append(b)});
[...new Set(state.listings.map(l=>l.city))].forEach(c=>$('#city').insertAdjacentHTML('beforeend',`<option>${c}</option>`));
['q','city','sort'].forEach(id=>$('#'+id).addEventListener('input',render));
$('#photos').onchange=e=>{const files=[...e.target.files].slice(0,8);$('#photoPreview').innerHTML='';files.forEach(f=>{const img=document.createElement('img');img.src=URL.createObjectURL(f);$('#photoPreview').append(img)});if(e.target.files.length>8)toast('Máximo de 8 fotos')};

let announceBlocked=[],announceSlots=[];
function drawSlots(){$('#visitSlots').innerHTML=announceSlots.map((s,i)=>`<span class="slot">${WEEKDAYS[s.weekday]} às ${s.time}${s.recurring?' · recorrente 🔁':''}<button type="button" onclick="removeSlot(${i})">✕</button></span>`).join('')||'<span class="muted">Nenhum horário adicionado ainda.</span>'}
window.removeSlot=i=>{announceSlots.splice(i,1);drawSlots()};
$('#addVisitSlot').onclick=()=>{const s={weekday:Number($('#visitWeekday').value),time:$('#visitSlotTime').value,recurring:$('#visitRecurring').checked};if(!s.time)return toast('Escolha o horário');if(announceSlots.some(x=>x.weekday===s.weekday&&x.time===s.time))return toast('Esse horário já foi adicionado');announceSlots.push(s);drawSlots();toast('Horário de visita adicionado'+(s.recurring?' como recorrente':''))};
drawSlots();
mountCalendar($('#announceCalendar'),{toggle:true,blocked:()=>announceBlocked,selected:()=>'',onPick:s=>{announceBlocked=announceBlocked.includes(s)?announceBlocked.filter(x=>x!==s):[...announceBlocked,s].sort();$('#blockedSummary').textContent=announceBlocked.length?'Datas bloqueadas: '+announceBlocked.map(fmtDate).join(', '):'Nenhuma data bloqueada.'}});
$('#announceForm').onsubmit=e=>{e.preventDefault();if(!state.user||!state.user.accessToken)return openAuth();if(!$('#mpConnect').checked)return toast('Conecte o Mercado Pago pelo botão verde para anunciar');
 const f=new FormData(e.target),file=$('#photos').files[0];const add=async img=>{const draft={title:f.get('title'),city:f.get('city'),neighborhood:f.get('neighborhood'),price:+f.get('price'),weekend:+f.get('weekend')||+f.get('price'),cleaning:+f.get('cleaning')||0,bedrooms:+f.get('bedrooms'),capacity:+f.get('capacity'),amenities:f.get('amenities').split(',').map(s=>s.trim()).filter(Boolean),img:img||seed[0].img,description:f.get('description'),blockedDates:[...announceBlocked],visitSlots:[...announceSlots],ownerName:state.user.name,ownerPhone:state.user.phone||'',ownerEmail:state.user.email};
  try{const r=await fetch('/api/listings',{method:'POST',headers:apiHeaders(),body:JSON.stringify(draft)});const d=await r.json();if(!r.ok)throw new Error(d.error||'erro');state.listings.unshift(fromDb(d.listing));render();toast('Anúncio publicado e salvo no banco: já aparece para todos')}
  catch(err){state.listings.unshift({id:Date.now(),...draft,desc:draft.description,likes:0,loves:0,rating:5,reviews:0});render();toast('Anúncio salvo só neste aparelho: banco indisponível agora')}
  document.querySelector('[data-view=home]').click()};
 if(file){const url=URL.createObjectURL(file);const im=new Image();im.onload=()=>{const scale=Math.min(1,1200/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);add(c.toDataURL('image/jpeg',0.82))};im.src=url}else add()};

$('#mpHowBtn').onclick=()=>{const h=$('#mpHow');h.hidden=!h.hidden};
$('#mpConnectBtn').onclick=()=>{if(!state.user||!state.user.accessToken)return openAuth();location.href='/api/mercadopago/connect?owner='+encodeURIComponent(state.user.id||'')};
(function(){const q=new URLSearchParams(location.search);if(q.get('mp')==='connected'){state.mpConnected=true;const c=$('#mpConnect');if(c)c.checked=true;save();setTimeout(()=>toast('Mercado Pago conectado de verdade ✅'),400)}if(q.get('mp')==='error')setTimeout(()=>toast('Não foi possível conectar o Mercado Pago, tente de novo'),400);if(q.get('pay')==='success')setTimeout(()=>toast('Pagamento aprovado ✅'),400)})();
$('#pixTransferBtn').onclick=()=>{const key=$('#pixKey').value.trim();if(!state.mpConnected)return toast('Conecte sua conta Mercado Pago primeiro');if(!key)return toast('Digite sua chave Pix');const b=mpBalances();if(b.released<=0)return toast('Ainda não há saldo liberado para transferir');state.pixKey=key;state.transferred=(state.transferred||0)+b.released;render();toast('Transferência de '+money(b.released)+' para seu Pix registrada (simulado)')};
$$('.buySim').forEach(b=>b.onclick=()=>toast('Compra simulada registrada para aprovação do Admin'));

function fromDb(r){return{id:r.id,title:r.title,city:r.city,neighborhood:r.neighborhood||'',price:Number(r.price),weekend:Number(r.weekend||r.price),cleaning:Number(r.cleaning||0),bedrooms:r.bedrooms,capacity:r.capacity,amenities:r.amenities||[],likes:r.likes||0,loves:r.loves||0,rating:Number(r.rating||5),reviews:r.reviews||0,img:r.img||seed[0].img,desc:r.description||'',example:!!r.example,ownerId:r.owner_id,ownerName:r.owner_name,ownerPhone:r.owner_phone,ownerEmail:r.owner_email,blockedDates:r.blocked_dates||[],visitSlots:r.visit_slots||[]}}
async function loadRealListings(){try{const r=await fetch('/api/listings');if(!r.ok)return;const d=await r.json();const real=(d.listings||[]).map(fromDb);state.listings=[...real,...seed];render()}catch(e){}}
render();loadRealListings().then(()=>{const id=new URLSearchParams(location.search).get('chacara');if(id&&state.listings.some(x=>String(x.id)===id))openDetail(isNaN(id)?id:Number(id))});
// Supabase: quando SUPABASE_ANON_KEY estiver no Render, o cliente público pode ler anúncios reais via REST.
// Sem a chave, a primeira versão funciona com dados locais/exemplos, sem expor credencial alguma.
if(cfg.supabaseAnonKey){fetch(cfg.supabaseUrl+'/rest/v1/listings?select=*&active=eq.true',{headers:{apikey:cfg.supabaseAnonKey,Authorization:'Bearer '+cfg.supabaseAnonKey}}).then(r=>r.ok?r.json():[]).then(rows=>{if(rows.length){state.listings=rows;render()}}).catch(()=>{})}

async function checkMp(){if(!state.user||!state.user.id)return;try{const r=await fetch('/api/mercadopago/status?owner='+encodeURIComponent(state.user.id));const d=await r.json();if(d.connected){state.mpConnected=true;const c=$('#mpConnect');if(c)c.checked=true;const b=$('#mpConnectBtn');if(b)b.textContent='✅ Mercado Pago conectado';save();render()}}catch(e){}}
checkMp();

async function refreshUser(){if(!state.user||!state.user.accessToken)return;try{const j=await authFetch('user',{headers:{Authorization:'Bearer '+state.user.accessToken}});if(j.id){state.user.id=j.id;state.user.email=j.email||state.user.email;const m=j.user_metadata||{};if(m.name)state.user.name=m.name;if(m.phone)state.user.phone=m.phone;save();render();checkMp()}}catch(e){}}
refreshUser();

function drawMyAds(){const el=$('#myAdsList');if(!el)return;const mine=state.user?state.listings.filter(l=>l.ownerId&&state.user.id&&l.ownerId===state.user.id):[];
 el.innerHTML=mine.map(l=>`<article class="card body"><h3>${l.title}</h3><p>${l.city}/${l.neighborhood} · ${money(l.price)}/diária</p><p class="row"><button onclick="openDetail(${l.id})">Abrir</button><button onclick="editAd(${l.id})">Editar</button><button onclick="deleteAd(${l.id})">Excluir</button></p></article>`).join('')||'<p>Você ainda não tem anúncios. Toque em Anunciar para publicar sua chácara.</p>'}
window.editAd=id=>{const l=state.listings.find(x=>x.id===id);const d=$('#detail');d.innerHTML=`<button onclick="this.closest('dialog').close()">Fechar ✕</button><h2>Editar anúncio</h2><form id="editForm" class="form">
 <label>Nome<input name="title" value="${l.title}"></label><label>Cidade<input name="city" value="${l.city}"></label><label>Bairro<input name="neighborhood" value="${l.neighborhood||''}"></label>
 <label>Diária (R$)<input name="price" type="number" value="${l.price}"></label><label>Fim de semana (R$)<input name="weekend" type="number" value="${l.weekend}"></label><label>Limpeza (R$)<input name="cleaning" type="number" value="${l.cleaning}"></label>
 <label>Quartos<input name="bedrooms" type="number" value="${l.bedrooms}"></label><label>Capacidade<input name="capacity" type="number" value="${l.capacity}"></label>
 <label class="wide">Descrição<textarea name="description">${l.desc||''}</textarea></label><button class="primary">Salvar alterações</button></form>`;d.showModal();
 $('#editForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);const body={id,...Object.fromEntries(f)};
  try{const r=await fetch('/api/listings/update',{method:'POST',headers:apiHeaders(),body:JSON.stringify(body)});if(!r.ok)throw 0;Object.assign(l,{title:body.title,city:body.city,neighborhood:body.neighborhood,price:+body.price,weekend:+body.weekend,cleaning:+body.cleaning,bedrooms:+body.bedrooms,capacity:+body.capacity,desc:body.description});d.close();render();drawMyAds();toast('Anúncio atualizado ✅')}catch(e){toast('Não foi possível salvar')}}};
window.deleteAd=async id=>{if(!confirm('Excluir este anúncio de vez?'))return;try{const r=await fetch('/api/listings/update',{method:'POST',headers:apiHeaders(),body:JSON.stringify({id,delete:true})});if(!r.ok)throw 0;state.listings=state.listings.filter(x=>x.id!==id);render();drawMyAds();toast('Anúncio excluído')}catch(e){toast('Não foi possível excluir')}};
setInterval(drawMyAds,1500);drawMyAds();

async function drawReceived(){const el=$('#myAdsList');if(!el||!state.user||!state.user.accessToken)return;try{const r=await fetch('/api/reservations/received',{headers:apiHeaders()});const d=await r.json();const list=d.reservations||[];
 const today=iso(new Date());let blocked=0,released=0;list.forEach(x=>{if(x.checkout>=today)blocked+=Number(x.total||0);else released+=Number(x.total||0)});
 const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=money(v)};set('mpBlocked',blocked);set('mpReleased',released);
 if(list.length){const total=list.reduce((a,x)=>a+Number(x.total||0),0);el.insertAdjacentHTML('beforeend','<h2>💳 Saldo Mercado Pago</h2><div class="grid"><article class="card body"><h3>'+money(blocked)+'</h3><p>🔒 Bloqueado<br><span class="muted">reservas que ainda vão acontecer</span></p></article><article class="card body"><h3>'+money(released)+'</h3><p>✅ Liberado<br><span class="muted">locações já concluídas</span></p></article></div><p class="muted">O dinheiro cai direto na sua conta do Mercado Pago, no prazo configurado nela. Confira o saldo real no aplicativo do Mercado Pago.</p><h2>Reservas recebidas</h2><p><b>Total recebido: '+money(total)+'</b></p>'+list.map(x=>'<article class="card body"><h3>'+x.listing_title+'</h3><p>'+(x.guest_name||'Hóspede')+' · '+x.checkin+' a '+x.checkout+' · '+money(Number(x.total))+'</p><button onclick="openChat('+x.listing_id+')">💬 Falar com o hóspede</button></article>').join(''))}}catch(e){}}
setTimeout(drawReceived,2000);

window.openChat=async listingId=>{const d=$('#detail');d.innerHTML=`<button onclick="this.closest('dialog').close()">Fechar ✕</button><h2>Conversa da reserva</h2><div id="chatMsgs" style="max-height:50vh;overflow:auto"></div>
 <p class="row"><input id="chatText" placeholder="Escreva sua mensagem" style="flex:1"><button class="primary" onclick="sendChat(${listingId})">Enviar</button><button id="recBtn" onclick="toggleRec(${listingId})">🎙️ Áudio</button></p>`;d.showModal();loadChat(listingId);window._chatTimer=setInterval(()=>loadChat(listingId),5000);d.onclose=()=>clearInterval(window._chatTimer)};
async function loadChat(id){try{const r=await fetch('/api/chat?listingId='+id);const d=await r.json();const el=$('#chatMsgs');if(!el)return;el.innerHTML=(d.messages||[]).map(m=>`<p><b>${m.sender_name||'Usuário'}:</b> ${m.text||''}${m.audio?'<br><audio controls src="'+m.audio+'"></audio>':''}</p>`).join('')||'<p class="muted">Nenhuma mensagem ainda. Diga oi!</p>';el.scrollTop=el.scrollHeight}catch(e){}}
window.sendChat=async id=>{const t=$('#chatText').value.trim();if(!t)return;await fetch('/api/chat',{method:'POST',headers:apiHeaders(),body:JSON.stringify({listingId:id,senderName:state.user.name,text:t})});$('#chatText').value='';loadChat(id)};
let _rec,_chunks=[];
window.toggleRec=async id=>{const btn=$('#recBtn');if(_rec&&_rec.state==='recording'){_rec.stop();btn.textContent='🎙️ Áudio';return}
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});_rec=new MediaRecorder(stream);_chunks=[];_rec.ondataavailable=e=>_chunks.push(e.data);
 _rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());const blob=new Blob(_chunks,{type:_rec.mimeType});const rd=new FileReader();rd.onload=async()=>{await fetch('/api/chat',{method:'POST',headers:apiHeaders(),body:JSON.stringify({listingId:id,senderName:state.user.name,text:'🎙️ mensagem de áudio',audio:rd.result})});loadChat(id)};rd.readAsDataURL(blob)};
 _rec.start();btn.textContent='⏹️ Parar e enviar'}catch(e){toast('Permita o microfone para gravar áudio')}};

// Aba Mensagens: reúne conversas como locador (reservas recebidas) e como locatário (minhas reservas).
async function renderChats(){
  const box=document.getElementById('chatList'); if(!box) return;
  box.innerHTML='<p class="muted">Carregando conversas…</p>';
  let received=[];
  try{
    const r=await fetch('/api/reservations/received',{headers:apiHeaders()});
    const d=await r.json().catch(()=>[]);
    received=Array.isArray(d)?d:(d.reservations||d.received||[]);
  }catch(e){ received=[]; }
  const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asLocador=(received||[]).map(r=>Object.assign({},r,{_role:'Locador'}));
  const asLocatario=(state.reservations||[]).map(r=>Object.assign({},r,{_role:'Locatário'}));
  const all=asLocador.concat(asLocatario);
  if(!all.length){ box.innerHTML='<p class="muted">Nenhuma conversa ainda. Quando houver reservas recebidas nos seus anúncios ou reservas feitas por você, elas aparecem aqui.</p>'; return; }
  box.innerHTML=all.map(r=>{
    const listing_id=r.listing_id||r.listingId||(r.listing&&r.listing.id)||r.id;
    const title=r.title||r.listing_title||(r.listing&&r.listing.title)||'Chácara';
    const when=[r.checkin||r.check_in,r.checkout||r.check_out].filter(Boolean).join(' → ');
    const who=r.guest_name||r.guest_email||r.owner_name||'';
    return '<article class="card body"><h3>'+esc(title)+'</h3><p>'+esc(r._role)+(who?' · '+esc(who):'')+'</p>'+(when?'<p class="muted">'+esc(when)+'</p>':'')+(r.status?'<p class="muted">'+esc(r.status)+'</p>':'')+'<div class="row"><button class="primary" onclick="openChat(\''+esc(listing_id)+'\')">💬 Abrir conversa</button></div></article>';
  }).join('');
}
document.querySelector('[data-view="chats"]').addEventListener('click',renderChats);

