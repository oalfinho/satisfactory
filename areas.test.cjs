const assert=require('node:assert/strict')
const {solve}=require('./engine.js')
const {layout,areaOf,mask,validFloor,zoneEdit,resizePlan}=require('./floors.js')
const {list}=solve({goals:[['reinforced',5]]})
const p={cols:14,rows:10,places:{}}
const all=[1,2,3,4]
const stairs=zoneEdit(p,list,all,'s',[0,0,1,1])
assert.equal(stairs.displaced,5) // Duas fornalhas, dois construtores e uma montadora.
for(const f of all){
 assert.deepEqual(areaOf(stairs.next,f),{total:140,corridor:28,stairs:4,reserved:0,usable:108})
 const grid=layout(list,stairs.next).grids[f]
 for(const i of [0,1,14,15])assert.equal(grid[i],undefined)
}
assert.equal(p.areas,undefined)
const edited=zoneEdit(stairs.next,list,[2],'r',[10,6,13,9]).next
assert.equal(areaOf(edited,2).reserved,16)
assert.equal(areaOf(edited,1).reserved,0)
const freed=zoneEdit(edited,list,[2],'.',[0,3,13,3]).next
assert.equal(areaOf(freed,2).corridor,14)
assert.equal(areaOf(freed,1).corridor,28)
assert.ok(validFloor(JSON.parse(JSON.stringify(freed))))
assert.ok(!validFloor({...p,areas:['bad',null,null,null]}))
const wider=resizePlan(freed,list,{cols:16,rows:12})
assert.equal(mask(wider.next,2)[16*9+13],'r')
assert.ok(!wider.removed)
assert.ok(resizePlan(freed,list,{cols:12,rows:8}).removed)
const linked={...p,net:{parts:[{key:'L1',type:'lift',x:7,y:6,floor:1,end:3}],links:[{a:'iron_0',b:'L1',via:[[4,2]]}]}}
for(const [x,y] of [[7,6],[4,2],[0,0]]){
 assert.ok(zoneEdit(linked,list,all,'r',[x,y,x,y]).error)
}
assert.ok(zoneEdit(linked,list,[2],'s',[7,6,7,6]).error)
assert.ok(zoneEdit(linked,list,[4],'s',[7,6,7,6]).next)
const free=zoneEdit(p,list,[1],'.',[0,3,13,4]).next
free.places.iron_0=[1,1,3,false]
assert.equal(layout(list,free).grids[1][43].key,'iron_0')
console.log('OK areas')
