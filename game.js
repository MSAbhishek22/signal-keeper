import * as THREE from 'three';
const L=window.SignalLogic,$=id=>document.getElementById(id);
const canvas=$('scene'),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();scene.fog=new THREE.FogExp2(0x0b1026,.028);
const camera=new THREE.PerspectiveCamera(46,1,.1,100);
let yaw=.0,pitch=.92,dist=11.5;
function cam(){camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist);camera.lookAt(0,0,0);}
scene.add(new THREE.AmbientLight(0x8899ff,.75));
const key=new THREE.DirectionalLight(0xffd9a0,2.2);key.position.set(5,9,4);key.castShadow=true;scene.add(key);
const rim=new THREE.PointLight(0x40e0d0,28,24);rim.position.set(-6,4,-5);scene.add(rim);
const warm=new THREE.PointLight(0xff8a3c,20,22);warm.position.set(6,3,6);scene.add(warm);
// stars
{const g=new THREE.BufferGeometry(),p=[];for(let i=0;i<420;i++){p.push((Math.random()-.5)*42,Math.random()*14-2,(Math.random()-.5)*42);}g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xcdd8ff,size:.055,transparent:true,opacity:.75})));}
let board=new THREE.Group();scene.add(board);
let levelIndex=0,level,moves=0,totalScore=0,seconds=0,playing=false,selected=0,sound=true,done=new Set(JSON.parse(localStorage.getItem('signal-keeper-done')||'[]'));
let mirrorMeshes=[],targetMeshes=new Map(),beamGroup=null,animMirrors=[];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pos=(x,y,size)=>new THREE.Vector3((x-(size-1)/2)*1.16,0,(y-(size-1)/2)*1.16);
const MAT={tile:new THREE.MeshStandardMaterial({color:0x18204a,roughness:.45,metalness:.25}),tile2:new THREE.MeshStandardMaterial({color:0x111737,roughness:.5,metalness:.2}),frame:new THREE.MeshStandardMaterial({color:0x2a356e,roughness:.35,metalness:.65}),mirror:new THREE.MeshStandardMaterial({color:0xd9f6ff,roughness:.08,metalness:.95,emissive:0x225577}),block:new THREE.MeshStandardMaterial({color:0x33244d,roughness:.8}),source:new THREE.MeshStandardMaterial({color:0xffb03a,emissive:0xff7a1a,emissiveIntensity:1.6})};
function box(w,h,d,mat,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m;}
function build(){
 board.clear();mirrorMeshes=[];targetMeshes.clear();animMirrors=[];
 const s=level.size;
 const base=box(s*1.16+.7,.28,s*1.16+.7,new THREE.MeshStandardMaterial({color:0x0d1332,roughness:.35,metalness:.4}),0,-.18,0);board.add(base);
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){const p=pos(x,y,s);board.add(box(1.02,.16,1.02,(x+y)%2?MAT.tile:MAT.tile2,p.x,0,p.z));}
 // source
 {const p=pos(level.source.x,level.source.y,s),g=new THREE.Group();g.position.copy(p);
  g.add(box(.62,.5,.62,MAT.frame,0,.32,0));
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.27,28,20),MAT.source);orb.position.y=.82;g.add(orb);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.42,.035,10,40),new THREE.MeshStandardMaterial({color:0xffb03a,emissive:0xff8a1a,emissiveIntensity:1.2}));ring.position.y=.82;ring.rotation.x=Math.PI/2.4;g.add(ring);board.add(g);}
 level.blockers.forEach(b=>{const p=pos(b.x,b.y,s);const m=box(.82,.95,.82,MAT.block,p.x,.55,p.z);m.rotation.y=.25;board.add(m);});
 level.targets.forEach(t=>{const p=pos(t.x,t.y,s),g=new THREE.Group();g.position.copy(p);
   g.add(box(.55,.22,.55,MAT.frame,0,.18,0));
   const c=new THREE.Mesh(new THREE.OctahedronGeometry(.34),new THREE.MeshStandardMaterial({color:0x35506a,roughness:.15,metalness:.3,emissive:0x0a2233,transparent:true,opacity:.92}));
   c.position.y=.78;c.castShadow=true;g.add(c);board.add(g);targetMeshes.set(t.x+','+t.y,c);});
 level.mirrors.forEach((m,i)=>{const p=pos(m.x,m.y,s),g=new THREE.Group();g.position.copy(p);g.userData.index=i;
   const foot=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,.18,28),MAT.frame);foot.position.y=.16;foot.castShadow=true;g.add(foot);
   const post=box(.1,.62,.1,MAT.frame,0,.48,0);g.add(post);
   const pane=new THREE.Group();pane.position.y=.82;
   const glass=box(.92,.78,.06,MAT.mirror,0,0,0);pane.add(glass);
   const edge=new THREE.Mesh(new THREE.TorusGeometry(.5,.025,8,4),new THREE.MeshStandardMaterial({color:0xffb03a,emissive:0xcc6600,emissiveIntensity:.7}));
   edge.rotation.z=Math.PI/4;edge.scale.set(1.25,1.05,1);pane.add(edge);g.add(pane);
   g.traverse(o=>o.userData.mirrorIndex=i);board.add(g);mirrorMeshes.push(g);animMirrors.push({pane,target:mirrorAngle(m.a)});pane.rotation.y=mirrorAngle(m.a);});
 updateBeam();updateHud();renderLevels();
}
function mirrorAngle(a){return a? -Math.PI/4:Math.PI/4;}
function cylinderBetween(a,b,r,mat){const d=b.clone().sub(a),len=d.length();const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),mat);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m;}
function updateBeam(){
 if(beamGroup)board.remove(beamGroup);beamGroup=new THREE.Group();
 const r=L.trace(level),pts=r.path.map(p=>{const v=pos(p.x,p.y,level.size);v.y=.82;return v;});
 const core=new THREE.MeshBasicMaterial({color:0xfff2c4}),glow=new THREE.MeshBasicMaterial({color:0xffa63c,transparent:true,opacity:.34});
 for(let i=0;i<pts.length-1;i++){beamGroup.add(cylinderBetween(pts[i],pts[i+1],.085,glow));beamGroup.add(cylinderBetween(pts[i],pts[i+1],.032,core));}
 pts.forEach(p=>{const s=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),core);s.position.copy(p);beamGroup.add(s);});
 board.add(beamGroup);
 targetMeshes.forEach((c,k)=>{const lit=r.lit.includes(k);c.material.color.set(lit?0x7dffd4:0x35506a);c.material.emissive.set(lit?0x18c98f:0x0a2233);c.material.emissiveIntensity=lit?1.8:.4;c.scale.setScalar(lit?1.22:1);});
 $('crystals').textContent=r.litCount+'/'+r.total;
 if(r.won&&playing)win(r);
 return r;
}
function updateHud(){$('levelName').textContent=(levelIndex+1)+' · '+level.name;$('moves').textContent=moves;$('score').textContent=totalScore;$('tip').textContent=level.tip;$('time').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
function renderLevels(){$('levels').innerHTML=L.LEVELS.map((l,i)=>`<button data-i="${i}" class="${i===levelIndex?'active':''} ${done.has(i)?'done':''}">${i+1}${done.has(i)?' ✓':''}</button>`).join('');
 document.querySelectorAll('#levels button').forEach(b=>b.onclick=()=>load(+b.dataset.i));}
function load(i){levelIndex=i;level=L.cloneLevel(i);moves=0;seconds=0;selected=0;playing=true;$('banner').classList.add('hidden');dist=8.5+level.size*.72;build();toast(level.name+' — '+level.tip);}
function toast(t){$('toast').textContent=t;}
// sound (original, generated)
let actx;function tone(f,t=.14,type='sine',g=.12,when=0){if(!sound)return;actx??=new(window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),gn=actx.createGain();o.type=type;o.frequency.value=f;gn.gain.setValueAtTime(g,actx.currentTime+when);gn.gain.exponentialRampToValueAtTime(.001,actx.currentTime+when+t);o.connect(gn).connect(actx.destination);o.start(actx.currentTime+when);o.stop(actx.currentTime+when+t);}
function rotateMirror(i){if(!playing)return;selected=i;const before=L.trace(level).litCount;level=L.rotate(level,i);moves++;animMirrors[i].target+=Math.PI/2;tone(320+i*45,.1,'triangle',.1);const r=updateBeam();if(r.litCount>before)tone(660+r.litCount*110,.22,'sine',.14,.05);updateHud();}
function win(){playing=false;const gained=L.score(moves,level.par,seconds);totalScore+=gained;done.add(levelIndex);localStorage.setItem('signal-keeper-done',JSON.stringify([...done]));
 [523,659,784,1046].forEach((f,i)=>tone(f,.32,'sine',.14,i*.11));
 $('bannerTitle').textContent=levelIndex===L.LEVELS.length-1?'Dawn kept. You win.':'Crystal lit. Level clear.';
 $('bannerText').textContent=`${moves} moves (par ${level.par}) · ${$('time').textContent} · +${gained} points`;
 $('startBtn').textContent=levelIndex===L.LEVELS.length-1?'Play again':'Next level';$('banner').classList.remove('hidden');updateHud();renderLevels();}
// input
const ray=new THREE.Raycaster(),mouse=new THREE.Vector2();let drag=null,moved=false;
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};moved=false;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)moved=true;if(moved){yaw-=dx*.005;pitch=Math.max(.45,Math.min(1.25,pitch+dy*.004));drag={x:e.clientX,y:e.clientY};}});
canvas.addEventListener('pointerup',e=>{drag=null;if(moved)return;const r=canvas.getBoundingClientRect();mouse.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mouse,camera);
 const hit=ray.intersectObjects(mirrorMeshes,true)[0];if(hit)rotateMirror(hit.object.userData.mirrorIndex);});
canvas.addEventListener('wheel',e=>{e.preventDefault();dist=Math.max(7,Math.min(17,dist+e.deltaY*.01));},{passive:false});
addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();rotateMirror(selected);}
 else if(e.key==='ArrowRight'||e.key==='ArrowDown')selected=(selected+1)%level.mirrors.length;
 else if(e.key==='ArrowLeft'||e.key==='ArrowUp')selected=(selected-1+level.mirrors.length)%level.mirrors.length;
 else if(e.key.toLowerCase()==='r')load(levelIndex);else if(e.key.toLowerCase()==='h')hint();highlight();});
function highlight(){mirrorMeshes.forEach((g,i)=>g.scale.setScalar(i===selected?1.12:1));}
function hint(){const i=level.mirrors.findIndex(m=>m.a!==m.sol);if(i<0){toast('Every mirror is already true.');return;}selected=i;highlight();toast('Hint: the pulsing mirror wants a turn.');tone(880,.16,'sine',.1);}
$('hintBtn').onclick=hint;$('resetBtn').onclick=()=>load(levelIndex);
$('soundBtn').onclick=e=>{sound=!sound;e.target.textContent=sound?'Sound on':'Sound off';};
$('startBtn').onclick=()=>{if(levelIndex===L.LEVELS.length-1&&done.has(levelIndex))load(0);else if(!playing&&done.has(levelIndex))load(levelIndex+1);else{playing=true;$('banner').classList.add('hidden');}};
setInterval(()=>{if(playing){seconds++;updateHud();}},1000);
function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(canvas);resize();
level=L.cloneLevel(0);dist=8.5+level.size*.72;build();highlight();
let t0=performance.now();
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-t0)/1000);t0=now;
 animMirrors.forEach(a=>{a.pane.rotation.y+=(a.target-a.pane.rotation.y)*Math.min(1,dt*10);});
 if(!reduced){board.rotation.y=Math.sin(now*.00012)*.035;targetMeshes.forEach((c,i)=>{c.rotation.y+=dt*.8;});}
 cam();renderer.render(scene,camera);}
requestAnimationFrame(frame);
