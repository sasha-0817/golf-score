import assert from 'node:assert/strict';
import {onRequestPost} from '../functions/ocr.js';
const pars=[3,4,3,3,3,3,3,3,3];
async function scan(a,b=a) {
 let calls=0;
 const AI={async run(model,input){
   const prompt=input.messages[0].content[0].text;
   assert.match(prompt,/ONLY the printed PAR/);
   return {response: JSON.stringify(calls++?b:a)};
 }};
 const request=new Request('https://example.invalid/ocr',{method:'POST',body:JSON.stringify({image:'data:image/png;base64,AAAA',scope:'par'})});
 const result=await (await onRequestPost({request,env:{AI}})).json();
 assert.equal(calls,2);
 return result;
}
const a={pars,total:28,yards:[123,100]};
const j=await scan(a);
assert.deepEqual(j.result.holes,pars.map((par,i)=>({hole:i+1,par})));
assert(!JSON.stringify(j).includes('yards'));
assert.equal((await scan({pars:[...pars,...pars],out:28,in:28})).result.holes.length,18);
assert.equal((await scan({pars,in:28})).result.totals.par,28);
for(const bad of [{pars:pars.slice().reverse(),total:28},{pars:pars.slice(1)},{pars:[null,...pars.slice(1)]},{pars,total:29}])
 assert.equal((await scan(a,bad)).ok,false);
assert.equal((await scan({pars:Array(19).fill(3)})).ok,false);
console.log('par API OK');
