const assert=require('node:assert/strict')
const {solve,recipes,alternatives,belts}=require('./engine.js')
const run=(goals,options)=>solve({goals,...options})
assert.equal(run([['reinforced',5]]).nodes.ore.q,60)
assert.equal(run([['reinforced',5],['plate',20]]).nodes.ore.q,90)
assert.equal(run([['reinforced',5]],{imports:['screw']}).nodes.ore.q,45)
assert.equal(run([['rotor',4]],{belt:60}).nodes.rotor.count,2)
assert.equal(run([['reinforced',5.625]],{alts:['reinforced']}).nodes.wire.q,37.5)
assert.equal(run([['beam',15],['pipe',40]]).nodes.steel.q,120)
assert.equal(run([['steel',60]],{alts:['steel']}).nodes.coal.q,40)
for(const id of Object.keys(recipes))for(const belt of belts)for(const alts of [[],Object.keys(alternatives)]){
 const {list,edges}=run([[id,127.5]],{belt,alts})
 for(const n of list){
  const used=edges.filter(e=>e.from===n.id).reduce((s,e)=>s+e.q,0)
  assert.ok(Math.abs(n.q-used-(id===n.id?127.5:0))<1e-6)
  if(n.count){
   assert.ok(n.clock<=100.000001)
   assert.ok(Math.max(n.q,...Object.values(n.inputs))<=belt*n.count+1e-6)
  }
 }
}
console.log('OK planner')
const custom=run([['rotor',4]],{belt:60,extra:{rotor:2}})
assert.equal(custom.nodes.rotor.count,4)
assert.equal(custom.nodes.rotor.clock,25)
assert.equal(custom.nodes.screw.q,100)
assert.equal(custom.total,run([['rotor',4]],{belt:60}).total+2)
const {layout,validFloor}=require('./floors.js')
const p={cols:8,rows:14,places:{}}
const factory=run([['reinforced',5]])
let result=layout(factory.list,p)
assert.equal(result.missing,0)
assert.equal(result.units.length,factory.total)
for(const g of result.grids)assert.equal(g.slice(24,40).filter(Boolean).length,0)
p.places.reinforced_0=[4,0,0,true]
assert.ok(validFloor(p))
assert.equal(layout(factory.list,p).grids[4][0].n.id,'reinforced')
p.places.reinforced_0=[4,0,3,false]
assert.equal(layout(factory.list,p).grids[4].length,0)
assert.ok(layout(run([['plate',10000]]).list,p).missing>0)
