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

// X counts rows, Y counts columns. Existing plans store the opposite order
// for tile coordinates [floor, column, row, rotation].
const {parseSize,areaOf,resizePlan}=require('./floors.js')
for(const input of ['10x14',' 10 × 14 ','10 X 14']){
 assert.deepEqual(parseSize(input),{rows:10,cols:14})
 assert.deepEqual(areaOf(parseSize(input)),{total:140,corridor:28,stairs:0,reserved:0,usable:112})
}
for(const input of ['10','0x14','10x25','10.5x14','10x14x2','-10x14'])assert.equal(parseSize(input),null)
assert.equal(areaOf(parseSize('14x10')).corridor,20)
const legacy={cols:8,rows:14,places:{iron_0:[1,5,6,false]},net:{
 parts:[{floor:1,end:2,x:7,y:8}],links:[{a:'iron_0',b:'L1',via:[[6,7]]}]}}
const original=JSON.stringify(legacy)
const changed=resizePlan(legacy,factory.list,parseSize('10x14'))
assert.equal(changed.displaced,0)
assert.deepEqual(changed.next.places.iron_0,[1,5,6,false])
assert.deepEqual(changed.next.net,legacy.net)
assert.ok(resizePlan(legacy,factory.list,parseSize('8x14')).error)
assert.ok(resizePlan(legacy,factory.list,parseSize('14x7')).error)
assert.equal(JSON.stringify(legacy),original)
const shifted=resizePlan({rows:14,cols:8,places:{iron_0:[1,5,11,false]}},factory.list,parseSize('10x14'))
assert.equal(shifted.displaced,1)
assert.equal(shifted.missing,0)
const projected=layout(factory.list,changed.next)
assert.ok(projected.grids.every(g=>g.slice(42,70).filter(Boolean).length===0))
console.log('OK foundation')
