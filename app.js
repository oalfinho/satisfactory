'use strict'
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:4})
const items=Object.keys(recipes).sort((a,b)=>names[a].localeCompare(names[b],'pt'))
const examples=[[],[['reinforced',5]],[['motor',5]],[['smart',5],['versatile',5],['wiring',1]],[['pipe',40],['beam',15]],[['wire',30],['cable',15],['sheet',10]]]
let state,plan,tab=0,focusId,zoom=1,timer
function notice(text){
 $('status').textContent=text
 $('status').hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>$('status').hidden=true,3500)
}
function valid(s){
 return s && belts.includes(s.belt) && Array.isArray(s.goals)&&s.goals.length>0&&s.goals.length<=items.length &&
 s.goals.every(g=>Array.isArray(g)&&g.length===2&&items.includes(g[0])&&Number.isFinite(g[1])&&g[1]>=0.01&&g[1]<=100000) &&
 new Set(s.goals.map(g=>g[0])).size===s.goals.length &&
 Array.isArray(s.alts)&&s.alts.every(k=>Object.hasOwn(alternatives,k)) &&
 Array.isArray(s.imports)&&s.imports.every(k=>items.includes(k)&&!s.goals.some(g=>g[0]===k))
}
function read(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
function load(next,preset=0){
 if(!valid(next))return notice('Não foi possível carregar este plano.')
 state=structuredClone(next)
 $('preset').selectedIndex=preset
 $('belt').value=state.belt
 focusId=state.goals[0][0]
 controls()
 calculate()
}
function controls(){
 const used=id=>state.goals.some(g=>g[0]===id)
 $('goals').innerHTML=state.goals.map(([id,n],i)=>`<div class="group">
 <select aria-label="Produto ${i+1}">${items.filter(k=>k===id||!used(k)).map(k=>`<option value="${k}" ${k===id?'selected':''}>${names[k]}</option>`).join('')}</select>
 <input type="number" min="0.01" max="100000" step="any" required inputmode="decimal" aria-label="${names[id]} por minuto" value="${n}">
 ${state.goals.length>1?`<button aria-label="Remover ${names[id]}">×</button>`:''}</div>`).join('')
 $('add').disabled=state.goals.length===items.length
 Array.from($('goals').children).forEach((row,i)=>{
  const [select,input,remove]=row.children
  select.onchange=()=>{
   state.goals[i][0]=select.value
   state.imports=state.imports.filter(k=>!used(k))
   edit()
  }
  input.oninput=()=>{
   if(input.validity.valid)state.goals[i][1]=input.valueAsNumber
   calculate(true)
  }
  if(remove)remove.onclick=()=>{state.goals.splice(i,1);edit()}
 })
 for(const key of ['alts','imports']){
  const options=key==='alts'?Object.keys(alternatives):items.filter(k=>!used(k))
  $(key).innerHTML=options.map(k=>`<label><input type="checkbox" value="${k}" ${state[key].includes(k)?'checked':''}>${key==='alts'?alternatives[k][0]:names[k]}</label>`).join('')
  $(key).onchange=()=>{
   state[key]=Array.from($(key).querySelectorAll('input:checked'),el=>el.value)
   calculate(true)
  }
 }
}
function edit(){controls();calculate(true)}
function calculate(changed=false){
 if(changed)$('preset').selectedIndex=0
 if(document.querySelector('#goals input:invalid')){
  plan=null
  $('metrics').textContent='Informe uma taxa entre 0,01 e 100.000 itens/min.'
  $('view').replaceChildren()
  return
 }
 plan=solve(state)
 if(!plan.nodes[focusId])focusId=state.goals[0][0]
 write('forja.current',state)
 if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 $('metrics').innerHTML=`<div><small>Máquinas¹</small><b>${plan.total}</b></div>`+
 plan.list.filter(n=>!n.count).map(n=>`<div><small>${names[n.id]}</small><b>${fmt(n.q)}/min</b></div>`).join('')
 render()
}
function transport(q){
 const count=ceil(q/state.belt)
 const mk=belts.findIndex(b=>b+1e-9>=q/count)+1
 return `${count} × Mk.${mk} · ${fmt(q/count)}/min cada`
}
const title=n=>n.count?`${n.count} × ${n.machine} · ${fmt(n.clock)}%`:n.machine==='Externa'?'Receber pronta':'Extrair da jazida'
function routes(){
 return [...plan.edges,...state.goals.map(([from,q])=>({from,q,to:'storage'}))]
}
function dest(e){return e.to==='storage'?'Estoque':names[e.to]}
function info(){
 const n=plan.nodes[focusId]
 $('info').innerHTML=`<b>${names[n.id]} · ${fmt(n.q)}/min</b><p>${title(n)}</p>`+
 (n.count?`<small>Por máquina · ${Object.entries(n.inputs).map(([id,q])=>fmt(q/n.count)+' '+names[id]+'/min').join(' + ')} → ${fmt(n.q/n.count)}/min</small>`:'')+
 routes().filter(e=>e.from===n.id).map(e=>`<p>→ ${dest(e)} · ${fmt(e.q)}/min<br><small>${transport(e.q)}</small></p>`).join('')
}
function render(){
 if(!plan)return
 if(tab===0)return graph()
 const rows=tab===1?plan.list.filter(n=>n.count).map(n=>`<div class="line"><b>${names[n.id]}</b><span>${title(n)}</span><small>${state.alts.includes(n.id)?alternatives[n.id][0]+' · ':''}${fmt(n.q/n.count)}/min por máquina · ${fmt(n.q)}/min no total</small></div>`):
 routes().map(e=>`<div class="line"><b>${names[e.from]} → ${dest(e)}</b><span>${fmt(e.q)}/min</span><small>${transport(e.q)}</small></div>`)
 $('view').innerHTML='<div class="hint">'+(tab===1?'¹ Sem mineradoras. Ajuste todas as máquinas de cada grupo para o percentual indicado.':'Cada conexão usa linhas independentes com carga igual. Use divisores para repartir e juntadores para somar fluxos do mesmo item.')+'</div>'+rows.join('')
}
function graph(){
 const levels=[]
 for(const n of plan.list)(levels[n.level]??=[]).push(n)
 const max=Math.max(...levels.map(l=>l.length))
 const width=320*(levels.length-1)+248,height=max*142+16
 const pos={}
 levels.forEach((l,i)=>l.forEach((n,j)=>pos[n.id]={x:i*320+12,y:20+142*(j+(max-l.length)/2)}))
 // Route edges that skip a column around the cards, along the top gutter.
 const links=plan.edges.map(({from,to,q})=>{
  const a=pos[from],b=pos[to],x=a.x+224,y=a.y+55,end=b.y+55
  const active=[from,to].includes(focusId)
  const color=active?'#ffab55':'#56859b'
  const path=b.x-x>100
    ? `M${x} ${y}h30 V9 H${b.x-30} V${end} H${b.x}`
    : `M${x} ${y} C${x+65} ${y},${b.x-65} ${end},${b.x} ${end}`
  return `<g><title>${names[from]} → ${names[to]} · ${fmt(q)}/min</title><path d="${path}" stroke="${color}" stroke-width="${active?3:2}" fill="none"/><path d="M${b.x} ${end}l-9 -5v10z" fill="${color}"/></g>`
 }).join('')
 const cards=plan.list.map(n=>{
  const {x,y}=pos[n.id],selected=focusId===n.id
  const color=selected?'#ffab55':state.goals.some(g=>g[0]===n.id)?'#80e4c0':'#55718b'
  return `<g transform="translate(${x},${y})" data-id="${n.id}" role="button" tabindex="0" style="cursor:pointer">
  <rect width="224" height="110" rx="12" fill="#1b2935" stroke="${color}" stroke-width="2"/>
  <text x="12" y="26" font-size="15" font-weight="600" fill="#fff">${names[n.id]}</text>
  <text x="12" y="59" fill="#80e4c0" font-size="21">${fmt(n.q)}/min</text>
  <text x="12" y="90" fill="#c1d1df" font-size="13">${title(n)}</text></g>`
 }).join('')
 $('view').innerHTML=`<div class="zoom"><small>Arraste e toque nos blocos</small><button id="minus" aria-label="Diminuir">−</button><button id="fit">Ajustar</button><button id="plus" aria-label="Ampliar">+</button></div>
 <div id="canvas"><svg viewBox="0 0 ${width} ${height}" aria-label="Fluxo da esquerda para a direita">${links}${cards}</svg></div><div id="info"></div><div class="hint">¹ Sem mineradoras. Taxas em itens por minuto.</div>`
 const c=$('canvas'),svg=c.firstElementChild
 function size(z,center=true){
  const ratio=z/zoom
  const x=c.scrollLeft+c.clientWidth/2,y=c.scrollTop+c.clientHeight/2
  zoom=z
  svg.setAttribute('width',width*z);svg.setAttribute('height',height*z)
  if(center)c.scrollTo(x*ratio-c.clientWidth/2,y*ratio-c.clientHeight/2)
 }
 size(zoom,false)
 c.scrollTo(0,Math.max(0,(height*zoom-c.clientHeight)/2))
 $('fit').onclick=()=>size(Math.min(1,c.clientWidth/width,c.clientHeight/height))
 $('minus').onclick=()=>size(Math.max(.05,zoom/1.3))
 $('plus').onclick=()=>size(Math.min(2,zoom*1.3))
 let drag=null,moved=false
 c.onpointerdown=e=>{
  moved=false
  if(e.pointerType==='mouse')drag=[e.clientX,e.clientY,c.scrollLeft,c.scrollTop]
 }
 c.onpointermove=e=>{
  if(!drag||!e.buttons)return
  const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY
  if(Math.abs(dx)+Math.abs(dy)>4)moved=true
  c.scrollTo(drag[2]+dx,drag[3]+dy)
 }
 c.onpointerup=()=>drag=null
 for(const el of svg.querySelectorAll('[data-id]')){
  function select(){
   const x=c.scrollLeft,y=c.scrollTop
   focusId=el.dataset.id
   graph()
   $('canvas').scrollTo(x,y)
   $('canvas').querySelector('[data-id="'+focusId+'"]').focus({preventScroll:true})
  }
  el.onclick=()=>{if(!moved)select()}
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select()}}
 }
 info()
}
$('belt').innerHTML=belts.map((n,i)=>`<option value="${n}">Mk.${i+1} · ${n}/min</option>`).join('')
$('belt').onchange=()=>{state.belt=+$('belt').value;calculate(true)}
function preset(i){load({goals:examples[i],imports:[],alts:[],belt:120},i)}
$('preset').onchange=()=>{if($('preset').selectedIndex)preset($('preset').selectedIndex)}
$('add').onclick=()=>{
 const id=items.find(k=>!state.goals.some(g=>g[0]===k))
 if(!id)return
 state.goals.push([id,recipes[id][0]])
 state.imports=state.imports.filter(k=>k!==id)
 edit()
 $('goals').lastElementChild.firstElementChild.focus()
}
$('go').onclick=()=>$('workspace').scrollIntoView({behavior:'smooth'})
const tabs=document.querySelectorAll('nav button')
tabs.forEach((button,i)=>button.onclick=()=>{
 tab=i
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 render()
})
$('share').onclick=async()=>{
 if(!plan)return notice('Revise as quantidades.')
 const url=location.href.split('#')[0]+'#'+encodeURIComponent(JSON.stringify(state))
 if(location.protocol==='file:')return prompt('Plano local. Cole este trecho no fim do endereço de outra cópia do Forja.',url.slice(url.indexOf('#')))
 try{await navigator.clipboard.writeText(url);notice('Link copiado.')}catch{prompt('Copie o endereço do plano',url)}
}
function savedPlans(){
 const records=read('forja.saved')
 return Array.isArray(records)?records.filter(r=>r&&valid(r.state)):[]
}
function library(){
 $('saved').replaceChildren()
 savedPlans().forEach(r=>{
  const b=document.createElement('button')
  b.textContent=r.name
  b.onclick=()=>load(r.state)
  $('saved').append(b)
 })
}
$('save').onclick=()=>{
 if(!plan)return notice('Revise as quantidades.')
 const name=$('name').value.trim()||names[state.goals[0][0]]
 if(!write('forja.saved',[{name,state},...savedPlans()]))return notice('Não foi possível salvar neste navegador.')
 library()
 notice('Plano salvo neste navegador.')
}
library()
function openLink(){
 try{
 const data=JSON.parse(decodeURIComponent(location.hash.slice(1)))
 if(valid(data)){load(data);return true}
 }catch{}
 if(location.hash)notice('Link de plano inválido.')
 return false
}
window.onhashchange=openLink
if(!openLink()){
 const recent=read('forja.current')
 if(valid(recent))load(recent)
 else preset(1)
}
