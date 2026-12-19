const assert = require('node:assert/strict')
const html = require('node:fs').readFileSync(__dirname+'/index.html','utf8')
const {plan,parseNodes} = require('node:vm').runInNewContext(
 html.split('<script id="engine">')[1].split('</script>')[0]+';({plan,parseNodes})')
const nodes = parseNodes('Quero uma siderurgia usando duas jazidas puras de ferro e duas normais de carvão')
assert.deepEqual({...nodes},{iron:2,ip:2,coal:2,cp:1})
assert.equal(parseNodes('1 pura de ferro'),null)
const run = changes=>plan({...nodes,miner:120,belt:120,reserve:0,product:0,...changes})
assert.equal(run().steel,240)
assert.equal(run().lines,2)
assert.equal(run().foundries,3)
assert.equal(run({reserve:120,product:2}).output,80)
assert.equal(run({reserve:250}).lines,0)
assert.equal(run({product:1,target:15}).steel,60)
assert.equal(run({product:1,target:100}).output,60)
assert.equal(run({belt:60}).steel,120)
for(const belt of [60,120,270,480,780,1200]){
 for(const product of [0,1,2]){
  for(let reserve=0;reserve<240;reserve++){
   const p=run({belt,product,reserve})
   assert.ok(p.rate<=belt && p.steel<=Math.min(p.fe,p.available))
   assert.ok(p.foundries*45>=p.rate)
   if(product)assert.ok(p.constructors*(product===1?60:30)>=p.rate)
  }
 }
}
console.log('OK')
