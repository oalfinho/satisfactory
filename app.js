'use strict'
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:4})
const items=Object.keys(recipes).sort((a,b)=>names[a].localeCompare(names[b],'pt'))
const examples=[[],[['reinforced',5]],[['motor',5]],[['smart',5],['versatile',5],['wiring',1]],[['pipe',40],['beam',15]],[['wire',30],['cable',15],['sheet',10]]]
let state,plan,tab=0,focusId,zoom=1,timer,moving=false
function notice(text){
 $('status').textContent=text
 $('status').hidden=false
 clearTimeout(timer)
 timer=setTimeout(()=>$('status').hidden=true,3500)
}
function valid(s){
 const map=(value,check)=>value===undefined||(value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([k,v])=>check(k,v)))
 const count=v=>Number.isInteger(v)&&v>=0&&v<=999
 return s && validFloor(s.floor) && validNetwork(s.floor?.net) && map(s.extra,(k,v)=>items.includes(k)&&count(v)) &&
 map(s.parallel,(k,v)=>/^[a-z]+-[a-z]+$/.test(k)&&count(v)) &&
 map(s.positions,(k,v)=>Object.hasOwn(names,k)&&Array.isArray(v)&&v.length===2&&v.every(x=>Number.isFinite(x)&&x>=0&&x<=12000)) &&
 belts.includes(s.belt) && Array.isArray(s.goals)&&s.goals.length>0&&s.goals.length<=items.length &&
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
 resetWiring()
 resetAreas()
 selectedUnit="";floorNo=1
 state={floor:{cols:14,rows:8,places:{}},extra:{},parallel:{},positions:{},...structuredClone(next)}
 syncSize()
 moving=false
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
 if(changed){cancelLine();anchor=null;undoArea=null}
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
function transport({q,from,to}){
 const count=ceil(q/state.belt)+(state.parallel[from+'-'+to]||0)
 const mk=belts.findIndex(b=>b+1e-9>=q/count)+1
 return `${count} × Mk.${mk} · ${fmt(q/count)}/min cada`
}
const title=n=>n.count?`${n.count} × ${n.machine} · ${fmt(n.clock)}%`:n.machine==='Externa'?'Receber pronta':'Extrair da jazida'
function routes(){
 return [...plan.edges,...state.goals.map(([from,q])=>({from,q,to:'storage'}))]
}
function dest(e){return e.to==='storage'?'Estoque':names[e.to]}
function stepper(group,id,label){
 const value=state[group][id]||0
 return `<div class="step"><button data-dir="-1" data-group="${group}" data-key="${id}" aria-label="Diminuir ${label}" ${value?'':'disabled'}>−</button>
 <small>${label} · +${value}</small>
 <button data-dir="1" data-group="${group}" data-key="${id}" aria-label="Aumentar ${label}" ${value>=999?'disabled':''}>+</button></div>`
}
$('view').addEventListener('click',e=>{
 const btn=e.target.closest('[data-dir]')
 if(!btn)return
 const {dir,group,key}=btn.dataset
 const c=$('canvas')
 const scroll=c&&[c.scrollLeft,c.scrollTop]
 state[group][key]=(state[group][key]||0)+Number(dir)
 calculate(true)
 if(scroll)$('canvas').scrollTo(...scroll)
})
function info(){
 const n=plan.nodes[focusId]
 $('info').innerHTML=`<b>${names[n.id]} · ${fmt(n.q)}/min</b><p>${title(n)}</p>`+
 (n.count?`${stepper("extra",n.id,"Máquinas extras")}<small>Por máquina · ${Object.entries(n.inputs).map(([id,q])=>fmt(q/n.count)+' '+names[id]+'/min').join(' + ')} → ${fmt(n.q/n.count)}/min</small>`:'')+
 routes().filter(e=>e.from===n.id).map(e=>`<p>→ ${dest(e)} · ${fmt(e.q)}/min<br><small>${transport(e)}</small></p>${stepper("parallel",e.from+"-"+e.to,"Linhas extras")}`).join('')
}
function render(){
 if(!plan)return
 if(tab===0)return graph()
 if(tab===3)return floorView()
 const rows=tab===1?plan.list.filter(n=>n.count).map(n=>`<div class="line"><b>${names[n.id]}</b><span>${title(n)}</span><small>${state.alts.includes(n.id)?alternatives[n.id][0]+' · ':''}${fmt(n.q/n.count)}/min por máquina · ${fmt(n.q)}/min no total</small></div>`):
 routes().map(e=>`<div class="line"><b>${names[e.from]} → ${dest(e)}</b><span>${fmt(e.q)}/min</span><small>${transport(e)}</small>${stepper("parallel",e.from+"-"+e.to,"Linhas extras")}</div>`)
 $('view').innerHTML='<div class="hint">'+(tab===1?'¹ Sem mineradoras. Ajuste todas as máquinas de cada grupo para o percentual indicado.':'Cada conexão usa linhas independentes com carga igual. Use divisores para repartir e juntadores para somar fluxos do mesmo item.')+'</div>'+rows.join('')
}
function graph(){
 const levels=[]
 for(const n of plan.list)(levels[n.level]??=[]).push(n)
 const max=Math.max(...levels.map(l=>l.length))
 let width=320*(levels.length-1)+248,height=max*142+16
 const pos={}
 levels.forEach((l,i)=>l.forEach((n,j)=>pos[n.id]={x:i*320+12,y:20+142*(j+(max-l.length)/2)}))
 for(const [id,[x,y]] of Object.entries(state.positions)){
  if(!pos[id])continue
  pos[id]={x,y}
  width=Math.max(width,x+248)
  height=Math.max(height,y+140)
 }
 if(moving){width+=320;height+=180}
 function drawLinks(){
  return plan.edges.map(({from,to,q})=>{
   const a=pos[from],b=pos[to],forward=b.x>=a.x
   const x=a.x+(forward?224:0),y=a.y+55,end=b.y+55,target=b.x+(forward?0:224)
   const color=[from,to].includes(focusId)?'#ffab55':'#56859b'
   const d=forward?1:-1
   const path=Math.abs(target-x)>105
    ? `M${x} ${y}h${30*d} V9 H${target-30*d} V${end} H${target}`
    : `M${x} ${y} C${x+65*d} ${y},${target-65*d} ${end},${target} ${end}`
   return `<g><title>${names[from]} → ${names[to]} · ${fmt(q)}/min</title><path d="${path}" stroke="${color}" stroke-width="2.5" fill="none"/><path d="M${target} ${end}l${-9*d} -5v10z" fill="${color}"/></g>`
  }).join('')
 }
 const cards=plan.list.map(n=>{
  const {x,y}=pos[n.id],selected=focusId===n.id
  const color=selected?'#ffab55':state.goals.some(g=>g[0]===n.id)?'#80e4c0':'#55718b'
  return `<g transform="translate(${x},${y})" data-id="${n.id}" role="button" tabindex="0" style="cursor:pointer">
  <rect width="224" height="110" rx="12" fill="#1b2935" stroke="${color}" stroke-width="2"/>
  <text x="12" y="26" font-size="15" font-weight="600" fill="#fff">${names[n.id]}</text>
  <text x="12" y="59" fill="#80e4c0" font-size="21">${fmt(n.q)}/min</text>
  <text x="12" y="90" fill="#c1d1df" font-size="13">${title(n)}</text></g>`
 }).join('')
 $('view').innerHTML=`<div class="zoom"><button id="move" aria-pressed="${moving}">${moving?'Concluir':'Mover'}</button><button id="reset">Organizar</button><button id="minus" aria-label="Diminuir">−</button><button id="fit">Ajustar</button><button id="plus" aria-label="Ampliar">+</button></div>
 <small class="guide">${moving?'Arraste um bloco para reposicioná-lo. Arraste o fundo para navegar.':'Toque em um bloco para ajustar máquinas e esteiras abaixo.'}</small><div id="canvas" class="${moving?'editing':''}"><svg viewBox="0 0 ${width} ${height}" aria-label="Fluxo da esquerda para a direita"><g id="links">${drawLinks()}</g>${cards}</svg></div><div id="info"></div><div class="hint">¹ Sem mineradoras. Taxas em itens por minuto.</div>`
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
 function redraw(){
  const x=c.scrollLeft,y=c.scrollTop
  graph()
  $('canvas').scrollTo(x,y)
 }
 $('move').onclick=()=>{moving=!moving;redraw()}
 $('reset').onclick=()=>{
  state.positions={}
  write('forja.current',state)
  moving=false
  zoom=1
  graph()
 }
 let drag=null,moved=false,block=null
 c.onpointerdown=e=>{
  moved=false
  const card=e.target.closest('[data-id]')
  if(moving&&card){
   const id=card.dataset.id
   card.setPointerCapture(e.pointerId)
   block={card,id,x:e.clientX,y:e.clientY,start:pos[id],pointer:e.pointerId}
   return
  }
  if(e.pointerType==='mouse')drag=[e.clientX,e.clientY,c.scrollLeft,c.scrollTop]
 }
 c.onpointermove=e=>{
  if(block&&block.pointer===e.pointerId){
   const dx=e.clientX-block.x,dy=e.clientY-block.y
   if(!moved&&Math.hypot(dx,dy)<5)return
   moved=true
   const x=Math.round(Math.max(12,Math.min(12000,width-232,block.start.x+dx/zoom)))
   const y=Math.round(Math.max(18,Math.min(12000,height-118,block.start.y+dy/zoom)))
   pos[block.id]={x,y}
   block.card.setAttribute('transform',`translate(${x},${y})`)
   $('links').innerHTML=drawLinks()
   return
  }
  if(!drag||!e.buttons)return
  const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY
  if(Math.abs(dx)+Math.abs(dy)>4)moved=true
  c.scrollTo(drag[2]+dx,drag[3]+dy)
 }
 c.onpointerup=c.onpointercancel=e=>{
  drag=null
  if(!block||block.pointer!==e.pointerId)return
  const {id}=block
  block=null
  if(!moved)return
  const {x,y}=pos[id]
  if(e.type==='pointercancel'||Object.entries(pos).some(([k,p])=>k!==id&&Math.abs(p.x-x)<230&&Math.abs(p.y-y)<116)){
   notice('Movimento cancelado. Deixe espaço entre os blocos.')
  }else{
   state.positions[id]=[x,y]
   write('forja.current',state)
   focusId=id
  }
  redraw()
 }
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
function showSize(){
 const size=parseSize($('size').value)
 const changed=size&&(size.rows!==state.floor.rows||size.cols!==state.floor.cols)
 $('size').setAttribute('aria-invalid',String(!size))
 $('area').textContent=size?
  `${size.rows} fileiras × ${size.cols} colunas · ${areaOf(size).total} fundações${changed?' · Aplique para atualizar':''}`:
  'Use de 6 a 24 por lado. Exemplo: 10x14.'
 return size
}
function syncSize(){
 $('size').value=state.floor.rows+' × '+state.floor.cols
 showSize()
}
$('size').oninput=showSize
$('foundation').onsubmit=e=>{
 e.preventDefault()
 const size=showSize()
 if(!size)return $('size').focus()
 if(!plan)return notice('Revise as quantidades dos produtos.')
 const p=state.floor
 if(size.rows!==p.rows||size.cols!==p.cols){
  const {error,next,displaced,missing,removed}=resizePlan(p,plan.list,size)
  if(error)return notice(error)
  if(displaced&&!confirm(`A nova área exige reposicionar ${displaced} máquina(s). Sem espaço após a mudança: ${missing}. Aplicar aos quatro andares?`))return syncSize()
  if(removed&&!confirm('A redução corta marcações de área. Aplicar mesmo assim?'))return syncSize()
  anchor=null;undoArea=null
  state.floor=next
  selectedUnit=''
  cancelLine()
  write('forja.current',state)
 }
 syncSize()
 tabs[3].click()
 $('workspace').scrollIntoView({block:'start'})
}
function preset(i){
 const {rows=8,cols=14,areas}=state?.floor||{}
 load({floor:{rows,cols,areas,places:{}},goals:examples[i],imports:[],alts:[],belt:120},i)
}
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
