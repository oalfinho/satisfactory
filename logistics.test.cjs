const assert=require('node:assert/strict')
const {solve}=require('./engine.js')
const {layout}=require('./floors.js')
const {checkLink,ports,validNetwork,balances}=require('./logistics.js')
const plan=solve({goals:[['rod',30],['plate',20],['reinforced',5]]})
const net={parts:[],links:[]}
function add(type,floor,x,end=floor){
 const key='L'+(net.parts.length+1)
 net.parts.push({key,type,floor,end,x,y:6,item:'iron'})
 return key
}
const lift=add('lift',1,4,2),split=add('split',2,5),merge=add('merge',1,0),source=add('source',1,1)
const p={cols:8,rows:14,places:{iron_0:[1,4,6,false]},net}
const result=layout(plan.list,p)
assert.ok(!result.grids[1][6*8+4]&&!result.grids[2][6*8+4])
const map=ports(result.units,net)
const check=(a,b)=>checkLink(map,net.links,a,b,120)
const link=(a,b,q)=>{
 assert.ok(check(a,b).max>=q,JSON.stringify(check(a,b)))
 net.links.push({a,b,q,via:[[6,6]]})
}
assert.ok(check('iron_0','rod_0').error)
link('iron_0',lift,30)
link(lift,split,30)
assert.ok(check(split,'screw_0').error)
link(split,'rod_0',15)
link(split,'rod_1',15)
assert.ok(check(split,'rod_1').error)
assert.ok(check('iron_0',merge).error)
link('iron_1',merge,30)
link(source,merge,90)
assert.ok(check('iron_2',merge).error)
assert.deepEqual(balances(map,net.links).map(b=>b.in-b.out),[0,0,120])
assert.ok(validNetwork(JSON.parse(JSON.stringify(net))))
assert.ok(!validNetwork({...net,links:[{a:'L1',b:'L2',via:[['x',2]],q:1}]}))
assert.ok(!validNetwork({...net,parts:[{...net.parts[0],item:'<script>'}]}))
assert.ok(!validNetwork({...net,parts:[{...net.parts[0],end:1}]}))
console.log('OK logistics')
