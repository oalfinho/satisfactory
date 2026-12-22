'use strict'
const resources = {ore:'Minério de ferro', copper:'Minério de cobre',coal:'Carvão',stone:'Calcário',cat:'Minério de catério'}
const names = {...resources,iron:'Lingote de ferro',cu:'Lingote de cobre',steel:'Lingote de aço',
  caterium:'Lingote de catério',wire:'Fio',cable:'Cabo',sheet:'Chapa de cobre',fast:'Fio rápido',
  concrete:'Concreto',plate:'Chapa de ferro',rod:'Barra de ferro',screw:'Parafuso',reinforced:'Chapa reforçada',
  rotor:'Rotor',frame:'Estrutura modular',beam:'Viga de aço',pipe:'Cano de aço',encased:'Viga industrial revestida',
  stator:'Estator',motor:'Motor',smart:'Chapa inteligente',versatile:'Estrutura versátil',wiring:'Fiação automatizada'}
// Output per minute, then the input rates at the same clock.
const recipes = {
 iron:[30,{ore:30}],cu:[30,{copper:30}],steel:[45,{ore:45,coal:45}],caterium:[15,{cat:45}],
 wire:[30,{cu:15}],cable:[30,{wire:60}],sheet:[10,{cu:20}],fast:[60,{caterium:12}],
 concrete:[15,{stone:45}],plate:[20,{iron:30}],rod:[15,{iron:15}],screw:[40,{rod:10}],
 reinforced:[5,{plate:30,screw:60}],rotor:[4,{rod:20,screw:100}],frame:[2,{reinforced:3,rod:12}],
 beam:[15,{steel:60}],pipe:[20,{steel:30}],encased:[6,{beam:18,concrete:36}],
 stator:[5,{pipe:15,wire:40}],motor:[5,{rotor:10,stator:10}],
 smart:[2,{reinforced:2,rotor:2}],versatile:[5,{frame:2.5,beam:30}],wiring:[2.5,{stator:2.5,cable:50}]
}
const alternatives={
 screw:['Parafuso fundido',50,{iron:12.5}],
 reinforced:['Chapa de ferro costurada',5.625,{plate:18.75,wire:37.5}],
 steel:['Lingote de aço sólido',60,{iron:40,coal:40}],
 rotor:['Rotor de aço',5,{pipe:10,wire:30}]
}
const belts=[60,120,270,480,780,1200]
const ceil=n=>Math.max(1,Math.ceil(n-1e-9))
function solve({goals,imports=[],alts=[],belt=120,extra={}}){
 const nodes={}, edges=[]
 function visit(id,q){
  if(!nodes[id]) nodes[id]={id,q:0,level:0,inputs:{},count:0}
  const node=nodes[id]
  node.q+=q
  if(resources[id]||imports.includes(id)){
   node.machine=resources[id]?'Extração':'Externa'
   return 0
  }
  const [out,inputs]=alts.includes(id)?alternatives[id].slice(1):recipes[id]
  node.machine=id==='steel'?'Fundição':['iron','cu','caterium'].includes(id)?'Fornalha':Object.keys(inputs).length===2?'Montadora':'Construtor'
  // A single port cannot accept more than one belt, even in parallel layouts.
  const load=node.q/out
  node.count=ceil(load*Math.max(1,out/belt,...Object.values(inputs).map(n=>n/belt)))
  node.minimum=node.count
  node.count+=extra[id]||0
  node.clock=100*load/node.count
  for(const [key,n] of Object.entries(inputs)){
   const amount=q*n/out
   node.inputs[key]=(node.inputs[key]||0)+amount
   node.level=Math.max(node.level,1+visit(key,amount))
  }
  return node.level
 }
 for(const [id,q] of goals)visit(id,q)
 const list=Object.values(nodes).sort((a,b)=>a.level-b.level)
 for(const node of list){
  for(const [from,q] of Object.entries(node.inputs))edges.push({from,to:node.id,q})
 }
 return {list,nodes,edges,total:list.reduce((sum,n)=>sum+n.count,0)}
}
if(typeof module!=='undefined')module.exports={solve,recipes,alternatives,belts,names}
