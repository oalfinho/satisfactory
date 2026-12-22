'use strict'
const networkNames=typeof module==='undefined'?names:require('./engine.js').names
const parts={split:'Divisor',merge:'Juntador',lift:'Elevador',source:'Entrada externa',sink:'Armazém'}
const marks={split:'D',merge:'J',lift:'E',source:'IN',sink:'AR'}
const outputs={split:3,merge:1,lift:1,source:1,sink:0}
const inputs={split:1,merge:3,lift:1,source:0,sink:1}
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
function validNetwork(net){
 if(net===undefined)return true
 const key=k=>typeof k==='string'&&/^(?:[a-z]+_\d+|L\d+)$/.test(k)
 return !!net&&Array.isArray(net.parts)&&Array.isArray(net.links)&&net.parts.length<=2304&&net.links.length<=5000&&
 new Set(net.parts.map(v=>v?.key)).size===net.parts.length&&
 net.parts.every(v=>v&&key(v.key)&&/^L/.test(v.key)&&typeof v.type==='string'&&Object.hasOwn(parts,v.type)&&
 int(v.x,0,23)&&int(v.y,0,23)&&int(v.floor,1,4)&&int(v.end,1,4)&&
 (v.type==='lift'?v.end!==v.floor:v.end===v.floor)&&typeof v.item==='string'&&Object.hasOwn(networkNames,v.item))&&
 net.links.every(l=>l&&key(l.a)&&key(l.b)&&Array.isArray(l.via)&&l.via.length<=64&&
 l.via.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(n=>int(n,0,23)))&&Number.isFinite(l.q)&&l.q>0&&l.q<=1200)
}
const spans=(v,f)=>f>=Math.min(v.floor,v.end)&&f<=Math.max(v.floor,v.end)
function ports(units,net){
 const map=new Map()
 for(const u of units)if(u.floor)map.set(u.key,{...u,type:'machine',item:u.n.id,end:u.floor})
 for(const v of net.parts)map.set(v.key,{...v,label:marks[v.type]+v.key.slice(1),width:1,height:1})
 return map
}
function checkLink(map,links,a,b,belt){
 const src=map.get(a),dst=map.get(b)
 const bad=error=>({error})
 if(!src||!dst)return bad('Máquina ausente na planta.')
 if(a===b||src.end!==dst.floor)return bad('Use um elevador para mudar de andar.')
 if(!src.item||src.type==='sink'||dst.type==='source')return bad('Confira o sentido da conexão.')
 const item=src.item
 const take=dst.n?dst.n.inputs[item]/dst.n.count:dst.item===item?belt:0
 if(!take)return bad('O destino não recebe este item.')
 if(links.some(l=>l.a===a&&l.b===b))return bad('Esta conexão já existe.')
 const out=links.filter(l=>l.a===a)
 const into=links.filter(l=>l.b===b&&map.get(l.a)?.item===item)
 if(out.length>=(src.n?1:outputs[src.type]))return bad('Saída ocupada. Use um divisor antes de ramificar.')
 if(into.length>=(dst.n?1:inputs[dst.type]))return bad('Entrada ocupada. Use um juntador antes do destino.')
 const sum=arr=>arr.reduce((s,l)=>s+l.q,0)
 const supply=src.n?src.n.q/src.n.count:belt
 const max=Math.min(belt,supply-sum(out),take-sum(into))
 return max>1e-8?{max,item}:bad('Sem capacidade disponível nessa porta.')
}
function balances(map,links){
 const amounts=new Map()
 for(const v of map.values())amounts.set(v.key,{in:0,out:0})
 for(const l of links){amounts.get(l.a).out+=l.q;amounts.get(l.b).in+=l.q}
 return [...map.values()].filter(v=>['split','merge','lift'].includes(v.type)).map(v=>({v,...amounts.get(v.key)}))
}
if(typeof module!=='undefined')module.exports={ports,checkLink,balances,validNetwork,spans}
let wiring=false,tool='wire',origin='',bends=[],pending='',targetFloor=2,chosenItem=''
function cancelLine(){origin='';pending='';bends=[]}
function resetWiring(){cancelLine();wiring=false;tool='wire';chosenItem=''}
function networkView({p,units,grids,refresh}){
 const net=p.net??={parts:[],links:[]}
 const map=ports(units,net),floor=floorNo
 const itemsHere=[...new Set(plan.list.map(n=>n.id).concat(net.parts.map(v=>v.item)))]
 if(!itemsHere.includes(chosenItem))chosenItem=itemsHere[0]
 if(targetFloor===floor)targetFloor=floor===4?3:floor+1
 if(!map.has(origin)||map.get(origin).end!==floor)cancelLine()
 const byCell=new Map(),blocked=new Set()
 for(const part of net.parts){
  for(let f=Math.min(part.floor,part.end);f<=Math.max(part.floor,part.end);f++){
   const i=part.y*p.cols+part.x,k=f+':'+i
   if(part.x>=p.cols||part.y>=p.rows||grids[f][i]||mask(p,f)[i]!=='.'||byCell.has(k))blocked.add(part.key)
   byCell.set(k,part)
  }
 }
 const accepted=[],errors=new Map()
 for(const l of net.links){
  const check=checkLink(map,accepted,l.a,l.b,state.belt)
  if(blocked.has(l.a)||blocked.has(l.b))errors.set(l,'Posição ocupada.')
  else if(check.error||l.q>check.max+1e-7)errors.set(l,check.error||'Vazão acima do limite atual.')
  else accepted.push(l)
 }
 const describe=v=>v?v.label+' · '+names[v.item]:'Ausente'
 const el=$('tiles')
 const src=map.get(origin)
 const dest=map.get(pending)
 const demand=dest?checkLink(map,accepted,origin,pending,state.belt):null
 const opts=(obj,k)=>Object.entries(obj).map(([id,n])=>`<option value="${id}" ${id===k?'selected':''}>${n}</option>`).join('')
 const controls=$('wireControls')
 if(wiring){
  controls.innerHTML=`<label>Ferramenta<select id="tool">${opts({wire:'Esteira',...parts,erase:'Remover componente'},tool)}</select></label>
  ${parts[tool]?`<label>Item transportado<select id="cargo">${opts(Object.fromEntries(itemsHere.map(k=>[k,names[k]])),chosenItem)}</select></label>`:''}
  ${tool==='lift'?`<label>Destino do elevador<select id="end">${[1,2,3,4].filter(f=>f!==floor).map(f=>`<option value="${f}" ${targetFloor===f?'selected':''}>${f}º andar</option>`).join('')}</select></label>`:''}
  <p>${tool==='erase'?'Toque no componente a remover.':tool!=='wire'?'Toque em uma fundação livre.':!src?'Toque na origem, marque curvas em espaços livres e toque no destino. Para mudar de andar, conecte um elevador.':describe(src)+' → '+(dest?describe(dest):'Escolha o destino · '+bends.length+' curvas')}</p>
  ${dest&&!demand.error?`<label>Itens/min · máximo ${fmt(demand.max)}<input id="rate" type="number" inputmode="decimal" min="0" step="any" value="${demand.max}"></label><button id="connect">Ligar esteira</button>`:''}
  ${src?'<button id="cancelLine">Cancelar traçado</button>':''}`
  $('tool').onchange=()=>{tool=$('tool').value;cancelLine();refresh()}
  if($('cargo'))$('cargo').onchange=()=>chosenItem=$('cargo').value
  if($('end'))$('end').onchange=()=>targetFloor=+$('end').value
  if(src)$('cancelLine').onclick=()=>{cancelLine();refresh()}
  if($('connect'))$('connect').onclick=()=>{
   const q=$('rate').valueAsNumber
   if(!(q>0&&q<=demand.max+1e-8))return notice('Use uma vazão positiva até o limite indicado.')
   net.links.push({a:origin,b:pending,via:bends,q})
   chosenItem=src.item;cancelLine();refresh()
  }
 }
 const oldClick=el.onclick
 for(const b of el.querySelectorAll('[data-x]')){
  const x=+b.dataset.x,y=+b.dataset.y,i=y*p.cols+x
  const u=byCell.get(floor+':'+i)||grids[floor][i]
  if(!u)continue
  const v=map.get(u.key)
  b.dataset.port=v.key
  if(!v.n){
   b.classList.add('device')
   b.textContent=v.label
   b.setAttribute('aria-label',parts[v.type]+' '+describe(v))
  }
  if(v.type!=='source'&&v.floor===floor)b.classList.add('port-in')
  if(v.type!=='sink'&&v.end===floor)b.classList.add('port-out')
  if(wiring){
   b.classList.toggle('picked',origin===v.key||pending===v.key)
   const ins=v.n?Object.keys(v.n.inputs).length:inputs[v.type]
   const outs=v.n?1:outputs[v.type]
   b.insertAdjacentHTML('beforeend',`<small>${v.type==='lift'?v.floor+'→'+v.end:ins+'→'+outs}</small>`)
  }
 }
 el.onclick=e=>{
  const b=e.target.closest('[data-x]')
  if(!b||b.disabled)return
  const x=+b.dataset.x,y=+b.dataset.y,v=map.get(b.dataset.port)
  if(!wiring){
   if(v&&!v.n)return notice('Edite este componente em Conexões.')
   return oldClick(e)
  }
  if(tool==='erase'){
   if(!v||v.n)return notice('Escolha um componente logístico.')
   if(net.links.some(l=>l.a===v.key||l.b===v.key)&&!confirm('Retirar também as esteiras conectadas?'))return
   net.links=net.links.filter(l=>l.a!==v.key&&l.b!==v.key)
   net.parts=net.parts.filter(k=>k.key!==v.key)
   return refresh()
  }
  if(tool!=='wire'){
   const end=tool==='lift'?targetFloor:floor
   for(let f=Math.min(floor,end);f<=Math.max(floor,end);f++){
    if(mask(p,f)[y*p.cols+x]!=='.'||grids[f][y*p.cols+x]||byCell.has(f+':'+(y*p.cols+x)))return notice('Posição ocupada no '+f+'º andar.')
   }
   let id=1
   while(map.has('L'+id))id++
   net.parts.push({key:'L'+id,type:tool,x,y,floor,end,item:chosenItem})
   tool='wire';return refresh()
  }
  if(!v){
   if(!src)return notice('Selecione uma máquina ou componente primeiro.')
   if(bends.length>=64)return notice('Limite de 64 curvas.')
   bends.push([x,y]);pending='';return refresh()
  }
  if(!src){
   if(v.type==='sink'||v.end!==floor)return notice('Selecione uma saída neste andar.')
   origin=v.key;chosenItem=v.item
  }else{
   const check=checkLink(map,accepted,origin,v.key,state.belt)
   if(check.error)return notice(check.error)
   pending=v.key
  }
  refresh()
 }
 const center=(v,side)=>[v.x+v.width/2,v.y+v.height/2+side*(v.height/2-.13)]
 const path=(a,via,b,color)=>{
  const pts=[center(a,1),...via.map(([x,y])=>[x+.5,y+.5])]
  if(b)pts.push(center(b,-1))
  return `<polyline points="${pts.map(pt=>pt.map(n=>n*40).join(',')).join(' ')}" fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="3" marker-mid="url(#arrow)" marker-end="url(#arrow)"/>`
 }
 const paths=accepted.filter(l=>map.get(l.a).end===floor).map(l=>path(map.get(l.a),l.via,map.get(l.b),'#71e7c6')).join('')
 el.insertAdjacentHTML('beforeend',`<svg class="wires" aria-hidden="true" viewBox="0 0 ${p.cols*40} ${p.rows*40}" preserveAspectRatio="none"><defs><marker id="arrow" orient="auto" markerWidth="5" markerHeight="5" refX="4" refY="2.5"><path d="M0 0L5 2.5L0 5Z" fill="#fff"/></marker></defs>${paths}${wiring&&src?path(src,bends,dest,'#ffb955'):''}</svg>`)
 const balance=balances(map,accepted)
 const summary=$('netList')
 summary.innerHTML=`<h2>Conexões · ${accepted.length} esteiras</h2>
 ${blocked.size?'<p class="warning">Componente sobreposto. Mova a máquina ou remova o componente.</p>':''}
 ${balance.map(v=>`<div class="line"><b>${describe(v.v)} · ${parts[v.v.type]}</b><small class="${Math.abs(v.in-v.out)>1e-6?'warning':''}">${fmt(v.in)} entram → ${fmt(v.out)} saem por minuto${Math.abs(v.in-v.out)>1e-6?' · Desbalanceado':''}</small></div>`).join('')}
 ${net.links.map((l,i)=>`<div class="line"><b>${map.get(l.a)?.label||'?'} → ${map.get(l.b)?.label||'?'} · ${fmt(l.q)}/min</b><button data-unlink="${i}">Desligar</button><small class="${errors.has(l)?'warning':''}">${errors.get(l)||names[map.get(l.a).item]+' · Mk.'+(belts.findIndex(n=>n>=l.q-1e-7)+1)+' · '+map.get(l.a).end+'º andar'}</small></div>`).join('')}
 ${net.parts.map(v=>`<div class="line"><small>${describe(map.get(v.key))} · ${parts[v.type]} · ${v.floor}º${v.type==='lift'?' → '+v.end+'º':''}</small></div>`).join('')}`
 summary.onclick=e=>{
  if(e.target.dataset.unlink!==undefined){net.links.splice(+e.target.dataset.unlink,1);cancelLine();refresh()}
 }
}
