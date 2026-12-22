'use strict'
// Reserve whole foundations, including clearance around each machine.
const zones={
 'Fornalha':[1,2,1,'F'],'Fundição':[2,2,1,'A'],'Construtor':[1,2,2,'C'],'Montadora':[2,2,3,'M']
}
function fits(grid,x,y,w,h,cols,rows){
 if(x<0||y<0||x+w>cols||y+h>rows)return false
 for(let r=y;r<y+h;r++)for(let c=x;c<x+w;c++){
  if(grid[r*cols+c])return false
 }
 return true
}
const areaLabels={c:'Corredor',s:'Escada',r:'Reserva','.':'Liberar'}
function defaultAreas(rows,cols){
 return '.'.repeat(3*cols)+'c'.repeat(2*cols)+'.'.repeat((rows-5)*cols)
}
function mask(p,f){
 return p.areas?.[f-1]??defaultAreas(p.rows,p.cols)
}
function validAreas(p){
 return p.areas===undefined||(Array.isArray(p.areas)&&p.areas.length===4&&
 p.areas.every(m=>m===null||(typeof m==='string'&&m.length===p.rows*p.cols&&/^[.csr]+$/.test(m))))
}
function resizeAreas(p,rows,cols){
 return p.areas?.map(m=>{
  if(m===null)return null
  return Array.from({length:rows},(_,y)=>y>=p.rows?'.'.repeat(cols):
   m.slice(y*p.cols,y*p.cols+Math.min(cols,p.cols)).padEnd(cols,'.')).join('')
 })
}
function layout(list,p){
 const {cols,rows,places,net}=p
 const grids=Array.from({length:5},()=>[])
 const reserved=grids.map((_,f)=>f?[...mask(p,f)].map(code=>code!=='.'):[])
 for(const part of net?.parts||[]){
  for(let f=Math.min(part.floor,part.end);f<=Math.max(part.floor,part.end);f++){
   if(part.x<cols&&part.y<rows)reserved[f][part.y*cols+part.x]=true
  }
 }
 const units=[]
 let missing=0
 for(const n of list){
  if(!n.count)continue
  const [w,h,f,letter]=zones[n.machine]
  const cap=Math.min(n.count,cols*rows)
  missing+=n.count-cap
  for(let i=0;i<cap;i++)units.push({key:n.id+'_'+i,n,w,h,f,label:letter+(units.length+1)})
 }
 function put(u,f,x,y,rot){
  const [w,h]=rot?[u.h,u.w]:[u.w,u.h]
  if(!fits(grids[f],x,y,w,h,cols,rows)||!fits(reserved[f],x,y,w,h,cols,rows))return false
  Object.assign(u,{floor:f,x,y,rot,width:w,height:h})
  for(let r=y;r<y+h;r++)for(let c=x;c<x+w;c++)grids[f][r*cols+c]=u
  return true
 }
 for(const u of units)if(places[u.key])put(u,...places[u.key])
 for(const u of units){
  if(u.floor)continue
  search:for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   if(put(u,u.f,x,y,false)||put(u,u.f,x,y,true))break search
  }
  if(!u.floor)missing++
 }
 return {units,grids,missing}
}
function validFloor(p){
 const inRange=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
 return p===undefined||!!(p&&inRange(p.cols,6,24)&&inRange(p.rows,6,24)&&validAreas(p)&&p.places&&typeof p.places==='object'&&!Array.isArray(p.places)&&
 Object.entries(p.places).every(([k,a])=>/^[a-z]+_\d+$/.test(k)&&Array.isArray(a)&&a.length===4&&inRange(a[0],1,4)&&inRange(a[1],0,23)&&inRange(a[2],0,23)&&typeof a[3]==='boolean'))
}
// Foundation dimensions use X = rows and Y = columns. Existing tile
// coordinates remain [column, row] so shared plans keep their orientation.
function parseSize(text){
 const match=/^\s*(\d{1,2})\s*[xX×]\s*(\d{1,2})\s*$/.exec(text)
 if(!match)return null
 const rows=Number(match[1]),cols=Number(match[2])
 return validFloor({rows,cols,places:{}})?{rows,cols}:null
}
function areaOf(p,f=1){
 const m=mask(p,f)
 const count=code=>m.split(code).length-1
 return {total:m.length,corridor:count('c'),stairs:count('s'),reserved:count('r'),usable:count('.')}
}
function zoneEdit(p,list,floors,kind,rect){
 const {cols,rows}=p
 const [x1,y1,x2,y2]=rect
 const before=layout(list,p)
 const areas=p.areas?.slice()||[null,null,null,null]
 const places={}
 const displaced=new Set()
 const connected=new Set((p.net?.links||[]).flatMap(l=>[l.a,l.b]))
 const ends=new Map(before.units.map(u=>[u.key,u.floor]))
 for(const part of p.net?.parts||[])ends.set(part.key,part.end)
 for(const f of floors){
  const cells=[...mask(p,f)]
  const inside=(x,y)=>x>=x1&&x<=x2&&y>=y1&&y<=y2
  if(kind!=='.'){
   if(p.net?.parts.some(v=>inside(v.x,v.y)&&f>=Math.min(v.floor,v.end)&&f<=Math.max(v.floor,v.end))||
      p.net?.links.some(l=>ends.get(l.a)===f&&l.via.some(pt=>inside(...pt)))){
    return {error:'Há logística no '+f+'º andar. Mova o componente ou a curva antes de marcar.'}
   }
  }
  for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
   const i=y*cols+x
   const u=before.grids[f][i]
   if(u&&kind!=='.'){
    if(connected.has(u.key))return {error:'Mova '+u.label+' no '+f+'º andar antes de marcar. A máquina tem conexões.'}
    displaced.add(u.key)
   }
   cells[i]=kind
  }
  areas[f-1]=cells.join('')
 }
 for(const u of before.units)if(u.floor&&!displaced.has(u.key))places[u.key]=[u.floor,u.x,u.y,u.rot]
 const next={...p,places,areas}
 return {next,displaced:displaced.size,missing:layout(list,next).missing}
}
function resizePlan(p,list,{rows,cols}){
 const outside=(x,y)=>x>=cols||y>=rows
 if(p.net?.parts.some(v=>outside(v.x,v.y))||p.net?.links.some(l=>l.via.some(pt=>outside(...pt)))){
  return {error:'Há componentes ou curvas fora da nova área. Reposicione-os antes de reduzir.'}
 }
 const places={}
 let displaced=0
 for(const u of layout(list,p).units){
  if(!u.floor)continue
  if(outside(u.x+u.width-1,u.y+u.height-1))displaced++
  else places[u.key]=[u.floor,u.x,u.y,u.rot]
 }
 const areas=resizeAreas(p,rows,cols)
 const removed=areas?.some((m,i)=>m!==null&&(p.areas[i].replaceAll('.','').length>m.replaceAll('.','').length))
 const next={...p,rows,cols,places,areas}
 const result=layout(list,next)
 const present=new Set(result.units.filter(u=>u.floor).map(u=>u.key))
 if(p.net?.links.some(l=>[l.a,l.b].some(k=>!k.startsWith('L')&&!present.has(k)))){
  return {error:'Uma máquina conectada ficaria sem espaço. Aumente a área ou mova a máquina primeiro.'}
 }
 return {next,displaced,removed,missing:result.missing}
}
let painting=false,brush='c',shape='cell',allFloors=false,anchor=null,undoArea=null
function resetAreas(){
 painting=false;anchor=null;undoArea=null;allFloors=false
}
let floorNo=1,selectedUnit='',turned=false
function floorView(){
 const p=state.floor
 const {cols,rows}=p
 const {units,grids,missing}=layout(plan.list,p)
 const here=units.filter(u=>u.floor===floorNo)
 const selected=units.find(u=>u.key===selectedUnit)
 const area=areaOf(p,floorNo),marksHere=mask(p,floorNo)
 const caption=u=>u.label+' · '+names[u.n.id]
 const list=units.filter(u=>!u.floor||u.floor===floorNo||u===selected)
 const grid=grids[floorNo]
 const devices=p.net?.parts.filter(v=>spans(v,floorNo))||[]
 let cells=''
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const u=grid[y*cols+x]
  if(!painting&&u&&(x!==u.x||y!==u.y))continue
  const code=marksHere[y*cols+x],marked=code!=='.'
  const label=marked?areaLabels[code]:u?caption(u):'Livre'
  const glyph={c:'·',s:'↗',r:'R'}[code]||u?.label||''
  const start=anchor&&anchor[0]===x&&anchor[1]===y
  cells+=`<button data-x="${x}" data-y="${y}" class="${marked?({c:'lane',s:'stairs',r:'held'})[code]:u?'unit tier'+u.f:'empty'}" ${marked&&!painting?'disabled':''} aria-pressed="${painting?!!start:!!u&&u===selected}" style="grid-column:${x+1}/span ${painting?1:u?.width||1};grid-row:${y+1}/span ${painting?1:u?.height||1}" aria-label="${label}, X ${y+1}, Y ${x+1}">${glyph}</button>`
 }
 $('view').innerHTML=`<div class="plant">
 <div class="floorbar">${['Fornos','Construção','Montagem','Reserva'].map((s,i)=>`<button aria-pressed="${i+1===floorNo}" data-floor="${i+1}">${i+1}º <small>${s}</small></button>`).join('')}</div>
 <div class="size-summary"><b>${rows} × ${cols} · ${area.total} fundações</b><button id="changeSize">Editar área</button></div>
 <small>↕ X · ${rows} fileiras &nbsp; ↔ Y · ${cols} colunas</small>
 <p>${area.corridor} em corredores · ${area.stairs} em escadas · ${area.reserved} reservadas<br>${area.usable} utilizáveis · ${area.usable-grid.filter(Boolean).length-devices.length} livres</p>
 <div class="size-summary"><span>${here.length} ${here.length===1?'máquina':'máquinas'}</span><button id="auto">Reorganizar</button></div>
 ${missing?`<p class="warning">${missing} sem espaço. Amplie a planta ou leve máquinas para outro andar.</p>`:''}
 <div class="modes"><button id="machines" aria-pressed="${!wiring&&!painting}">Máquinas</button><button id="logistics" aria-pressed="${wiring}">Conexões</button><button id="areas" aria-pressed="${painting}">Áreas</button></div>
 ${painting?`<div class="zone-editor">
 <label>Marcação<select id="brush">${Object.entries(areaLabels).map(([k,v])=>`<option value="${k}" ${brush===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label>Formato<select id="shape">${Object.entries({cell:'Uma casa',row:'Fileira',column:'Coluna',box:'Retângulo'}).map(([k,v])=>`<option value="${k}" ${shape===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <label class="scope"><input type="checkbox" id="allFloors" ${allFloors?'checked':''}>Aplicar nos quatro andares</label>
 <button id="undoArea" ${undoArea?'':'disabled'}>Desfazer</button>
 </div><p>${shape==='box'?anchor?'Toque no canto oposto.':'Toque em dois cantos opostos.':'Toque na grade para marcar ou liberar.'} ${allFloors?'Todos os andares.':'Somente o '+floorNo+'º andar.'}</p>`:''}
 <div id="wireControls"></div>
 <div ${wiring||painting?'hidden':''}><label>Máquina<select id="pick"><option value="">Selecione na planta ou aqui</option>${list.map(u=>`<option value="${u.key}" ${u===selected?'selected':''}>${caption(u)} · ${u.floor?u.floor+'º':'sem espaço'}</option>`).join('')}</select></label>
 ${selected?`<div class="group"><button id="rotate">Girar ↻</button><small>${turned?selected.w:selected.h} × ${turned?selected.h:selected.w} · Toque no canto superior esquerdo do destino.</small></div>`:'<p>Selecione uma máquina e toque no destino. Você pode trocar de andar antes de posicionar.</p>'}
 </div><div class="floor-scroll"><div id="tiles" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr);aspect-ratio:${cols}/${rows};min-width:${cols*38}px;max-width:${cols*54}px">${cells}</div></div>
 <p>${painting?'Cada casa ocupada exibe o código da máquina.':'Laranja · entrada. Verde · saída.'} Faixas · corredor. ↗ · escada. R · reserva.</p>
 <small>Traçado esquemático. As setas indicam o sentido. Confira no jogo a altura, as curvas e as colisões do caminho.</small>
 <div id="netList"></div>
 ${here.map(u=>`<div class="line"><b>${caption(u)}</b><span>${fmt(u.n.q/u.n.count)}/min</span><small>${u.n.machine} · ${fmt(u.n.clock)}% · X ${u.y+1} · Y ${u.x+1}</small><small>Entradas · ${Object.entries(u.n.inputs).map(([id,q])=>names[id]+' '+fmt(q/u.n.count)+'/min').join(' + ')}<br>Saída · ${names[u.n.id]} ${fmt(u.n.q/u.n.count)}/min</small></div>`).join('')}
 </div>`
 const scroll=document.querySelector('.floor-scroll')
 function refresh(){
  const x=scroll.scrollLeft,y=scroll.scrollTop
  write('forja.current',state)
  floorView()
  document.querySelector('.floor-scroll').scrollTo(x,y)
 }
 function pick(u){selectedUnit=u?.key||'';turned=!!u?.rot;refresh()}
 $('areas').onclick=()=>{resetWiring();painting=true;anchor=null;pick(null)}
 $('logistics').onclick=()=>{resetAreas();wiring=true;cancelLine();pick(null)}
 $('machines').onclick=()=>{resetAreas();resetWiring();pick(null)}
 for(const b of document.querySelectorAll('[data-floor]'))b.onclick=()=>{cancelLine();anchor=null;floorNo=+b.dataset.floor;refresh()}
 $('pick').onchange=()=>pick(units.find(u=>u.key===$('pick').value))
 if(selected)$('rotate').onclick=()=>{turned=!turned;refresh()}
 $('changeSize').onclick=()=>{
  $('foundation').scrollIntoView({block:'center'})
  $('size').focus()
  $('size').select()
 }
 $('auto').onclick=()=>{if(confirm('Restaurar as posições automáticas dos quatro andares?')){p.places={};undoArea=null;anchor=null;cancelLine();pick(null)}}
 if(painting){
  $('brush').onchange=()=>{brush=$('brush').value;anchor=null;refresh()}
  $('shape').onchange=()=>{shape=$('shape').value;anchor=null;refresh()}
  $('allFloors').onchange=()=>{allFloors=$('allFloors').checked;anchor=null;refresh()}
  $('undoArea').onclick=()=>{
   if(!undoArea)return
   state.floor=undoArea;undoArea=null;anchor=null;refresh()
  }
  $('tiles').onclick=e=>{
   const b=e.target.closest('[data-x]')
   if(!b)return
   const x=+b.dataset.x,y=+b.dataset.y
   if(shape==='box'&&!anchor){anchor=[x,y];return refresh()}
   const [a,bottom]=anchor||[x,y]
   anchor=null
   const rect=shape==='row'?[0,y,cols-1,y]:shape==='column'?[x,0,x,rows-1]:
    [Math.min(a,x),Math.min(bottom,y),Math.max(a,x),Math.max(bottom,y)]
   const edit=zoneEdit(p,plan.list,allFloors?[1,2,3,4]:[floorNo],brush,rect)
   if(edit.error){refresh();return notice(edit.error)}
   if(edit.displaced&&!confirm(`Reposicionar ${edit.displaced} máquina(s)? Total sem espaço após a mudança: ${edit.missing}.`))return refresh()
   undoArea=p;state.floor=edit.next;refresh()
  }
  for(const part of devices){
   const b=$('tiles').querySelector(`[data-x="${part.x}"][data-y="${part.y}"]`)
   if(b){b.classList.add('device');b.textContent=marks[part.type];b.setAttribute('aria-label',parts[part.type])}
  }
  return
 }
 $('tiles').onclick=e=>{
  const b=e.target.closest('[data-x]')
  if(!b)return
  const x=+b.dataset.x,y=+b.dataset.y,u=grid[y*cols+x]
  if(!selected||u&&u!==selected)return pick(u)
  const available=grid.map(v=>v===selected?null:v)
  for(let i=0;i<marksHere.length;i++)if(marksHere[i]!=='.')available[i]=true
  for(const part of devices)available[part.y*cols+part.x]=true
  if(!fits(available,x,y,turned?selected.h:selected.w,turned?selected.w:selected.h,cols,rows))return notice('Sem espaço livre nessa posição.')
  for(const v of units)if(v.floor)p.places[v.key]=[v.floor,v.x,v.y,v.rot]
  p.places[selected.key]=[floorNo,x,y,turned]
  pick(null)
 }
 networkView({p,units,grids,refresh})
}
if(typeof module!=='undefined')module.exports={layout,validFloor,parseSize,areaOf,resizePlan,zoneEdit,mask}
