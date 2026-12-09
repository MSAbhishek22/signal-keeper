const test=require('node:test');const assert=require('node:assert');
const L=require('../logic.js');
test('reflection tables',()=>{assert.equal(L.REFLECT[0][0],3);assert.equal(L.REFLECT[1][0],1);assert.equal(L.REFLECT[0][1],2);assert.equal(L.REFLECT[1][3],2);});
test('every level solvable with stored solution',()=>{L.LEVELS.forEach((lv,i)=>{const r=L.trace(L.solve(L.cloneLevel(i)));assert.equal(r.won,true,lv.name+' '+r.litCount+'/'+r.total);});});
test('no level starts already won',()=>{L.LEVELS.forEach((lv,i)=>assert.equal(L.trace(L.cloneLevel(i)).won,false,lv.name));});
test('rotate flips only chosen mirror and is reversible',()=>{const a=L.cloneLevel(1);const b=L.rotate(a,0);assert.notEqual(b.mirrors[0].a,a.mirrors[0].a);assert.equal(b.mirrors[1].a,a.mirrors[1].a);assert.deepEqual(L.rotate(b,0),a);});
test('blocker stops beam',()=>{const lv={size:5,source:{x:0,y:2,dir:0},mirrors:[],targets:[{x:4,y:2}],blockers:[{x:2,y:2}]};const r=L.trace(lv);assert.equal(r.won,false);assert.equal(r.path.at(-1).blocked,true);});
test('loop terminates',()=>{const lv={size:3,source:{x:0,y:0,dir:0},mirrors:[{x:2,y:0,a:1},{x:2,y:2,a:0},{x:0,y:2,a:1},{x:0,y:0,a:0}],targets:[{x:1,y:1}],blockers:[]};assert.ok(L.trace(lv).path.length<210);});
test('score rewards par and speed, floor 100',()=>{assert.ok(L.score(1,1,5)>L.score(5,1,60));assert.equal(L.score(99,1,9999),100);});
