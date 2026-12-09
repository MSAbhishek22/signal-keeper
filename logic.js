(function(root,factory){const api=factory();if(typeof module!=='undefined'&&module.exports)module.exports=api;root.SignalLogic=api;})(typeof self!=='undefined'?self:this,function(){
'use strict';
const DIRS=[{x:1,y:0,name:'E'},{x:0,y:1,name:'S'},{x:-1,y:0,name:'W'},{x:0,y:-1,name:'N'}];
// mirror 0 = '/' , 1 = '\'
const REFLECT=[[3,2,1,0],[1,0,3,2]];
function key(x,y){return x+','+y;}
const LEVELS=[
{name:'First Light',size:5,par:1,source:{x:0,y:2,dir:0},mirrors:[{x:2,y:2,a:0,sol:1}],targets:[{x:2,y:4}],blockers:[],tip:'Click the mirror to turn the beam downward.'},
{name:'The Bend',size:5,par:2,source:{x:0,y:0,dir:0},mirrors:[{x:3,y:0,a:0,sol:1},{x:3,y:3,a:1,sol:0}],targets:[{x:1,y:0},{x:0,y:3}],blockers:[{x:1,y:2}],tip:'Two turns. Light every crystal on the way.'},
{name:'Northbound',size:6,par:3,source:{x:0,y:4,dir:0},mirrors:[{x:1,y:4,a:1,sol:0},{x:1,y:1,a:1,sol:0},{x:4,y:1,a:0,sol:1}],targets:[{x:1,y:2},{x:3,y:1},{x:4,y:4}],blockers:[{x:3,y:3},{x:5,y:3}],tip:'Send the signal up, across, then home.'},
{name:'Signal Garden',size:6,par:4,source:{x:0,y:2,dir:0},mirrors:[{x:2,y:2,a:1,sol:0},{x:2,y:0,a:1,sol:0},{x:5,y:0,a:0,sol:1},{x:5,y:4,a:1,sol:0}],targets:[{x:2,y:1},{x:4,y:0},{x:5,y:2},{x:1,y:4}],blockers:[{x:4,y:2},{x:3,y:5},{x:0,y:0}],tip:'A full loop around the garden walls.'},
{name:'Crosscurrent',size:7,par:4,source:{x:0,y:6,dir:0},mirrors:[{x:2,y:6,a:1,sol:0},{x:2,y:1,a:1,sol:0},{x:5,y:1,a:0,sol:1},{x:5,y:5,a:1,sol:0},{x:3,y:3,a:0,sol:0}],targets:[{x:2,y:4},{x:4,y:1},{x:5,y:3},{x:1,y:5}],blockers:[{x:4,y:4},{x:6,y:3},{x:0,y:2}],tip:'One mirror is a decoy. Trust the beam.'},
{name:'Keeper\'s Trial',size:7,par:5,source:{x:0,y:3,dir:0},mirrors:[{x:1,y:3,a:1,sol:0},{x:1,y:0,a:1,sol:0},{x:4,y:0,a:0,sol:1},{x:4,y:3,a:0,sol:1},{x:6,y:3,a:0,sol:1}],targets:[{x:1,y:1},{x:3,y:0},{x:4,y:2},{x:5,y:3},{x:6,y:6}],blockers:[{x:3,y:2},{x:2,y:5},{x:5,y:5},{x:0,y:6}],tip:'Five turns between you and the dawn.'}
];
function cloneLevel(i){return JSON.parse(JSON.stringify(LEVELS[i]));}
function trace(level){
 const mirrors=new Map(level.mirrors.map(m=>[key(m.x,m.y),m]));
 const blockers=new Set(level.blockers.map(b=>key(b.x,b.y)));
 const targets=new Map(level.targets.map(t=>[key(t.x,t.y),t]));
 let {x,y,dir}=level.source; const path=[{x,y,dir}]; const lit=new Set(); const seen=new Set();
 for(let step=0;step<200;step++){
   const state=x+','+y+','+dir; if(seen.has(state))break; seen.add(state);
   x+=DIRS[dir].x; y+=DIRS[dir].y;
   if(x<0||y<0||x>=level.size||y>=level.size)break;
   if(blockers.has(key(x,y))){path.push({x,y,dir,blocked:true});break;}
   if(targets.has(key(x,y)))lit.add(key(x,y));
   const m=mirrors.get(key(x,y));
   if(m)dir=REFLECT[m.a][dir];
   path.push({x,y,dir});
 }
 return {path,lit:[...lit],litCount:lit.size,total:level.targets.length,won:lit.size===level.targets.length};
}
function rotate(level,index){const next=JSON.parse(JSON.stringify(level));next.mirrors[index].a=next.mirrors[index].a?0:1;return next;}
function solve(level){const next=JSON.parse(JSON.stringify(level));next.mirrors.forEach(m=>m.a=m.sol);return next;}
function score(moves,par,seconds){return Math.max(100,1000-Math.max(0,moves-par)*60-Math.floor(seconds)*2);}
return {DIRS,REFLECT,LEVELS,cloneLevel,trace,rotate,solve,score,key};
});
