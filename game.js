import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = (id) => document.getElementById(id);
const ui = {
  canvas: $('court'), start: $('start-screen'), end: $('end-screen'), play: $('play-button'), rematch: $('rematch-button'),
  scoreYou: $('score-you'), scoreCpu: $('score-cpu'), clock: $('game-clock'), shotClock: $('shot-clock'),
  feedback: $('feedback'), feedbackText: $('feedback-text'), combo: $('combo'), comboCount: $('combo-count'),
  move: $('move-callout'), moveName: $('move-name'), meter: $('shot-meter'), meterFill: $('meter-fill'),
  meterState: $('meter-state'), toast: $('toast'), joystick: $('joystick'), stick: $('joy-stick'),
  right: $('right-zone'), sound: $('sound-toggle'), instructions: $('instructions'), swipeTip: $('swipe-tip')
};
const clamp = THREE.MathUtils.clamp;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#101827');
scene.fog = new THREE.Fog('#101827', 23, 58);
const camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, .1, 100);
camera.position.set(0, 10.4, 15.4);
const renderer = new THREE.WebGLRenderer({ canvas: ui.canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

scene.add(new THREE.HemisphereLight(0xb9d8ff, 0x433322, 2.0));
const keyLight = new THREE.DirectionalLight(0xffedc8, 3.2);
keyLight.position.set(-5, 13, 7); keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024); keyLight.shadow.camera.left = -14; keyLight.shadow.camera.right = 14; keyLight.shadow.camera.top = 16; keyLight.shadow.camera.bottom = -16;
scene.add(keyLight);
const rimLight = new THREE.PointLight(0x54d9ff, 35, 25); rimLight.position.set(4, 7, -7); scene.add(rimLight);

const mat = (color, roughness = .72, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const floorMat = mat('#b06b3d', .88);
const court = new THREE.Mesh(new THREE.PlaneGeometry(13, 24), floorMat);
court.rotation.x = -Math.PI / 2; court.position.y = -.05; court.receiveShadow = true; scene.add(court);
function line(points, color = '#f4dfc3', opacity = .72, width = .035) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length * 3), width / 2, 6, false), new THREE.MeshBasicMaterial({ color, transparent: true, opacity }));
  scene.add(mesh); return mesh;
}
function courtLine(points, closed = false) {
  const coords = closed ? [...points, points[0]] : points;
  for (let i = 0; i < coords.length - 1; i++) line([coords[i], coords[i + 1]], '#f5e3cc', .7, .045);
}
courtLine([[-6.35,.025,-11.75],[6.35,.025,-11.75],[6.35,.025,11.75],[-6.35,.025,11.75],[-6.35,.025,-11.75]]);
courtLine([[-6.1,.03,-5.7],[6.1,.03,-5.7]]);
function arc(cx, cz, radius, start, end, color = '#f5e3cc') {
  const pts=[]; for(let i=0;i<=48;i++){const a=start+(end-start)*i/48;pts.push([cx+Math.cos(a)*radius,.035,cz+Math.sin(a)*radius]);}
  for(let i=0;i<pts.length-1;i++)line([pts[i],pts[i+1]],color,.74,.04);
}
arc(0,-8.7,1.8,0,Math.PI*2); arc(0,-8.7,5.9,0,Math.PI*2);
arc(0,5.7,1.8,0,Math.PI*2); arc(0,5.7,5.9,Math.PI,Math.PI*2);
courtLine([[-2.5,.03,-11.7],[-2.5,.03,-5.7],[2.5,.03,-5.7],[2.5,.03,-11.7]]);
// Backboard, rim, support and net
const steel=mat('#d6e0e8',.34,.62), orange=mat('#ff6a32',.38,.22), glass=new THREE.MeshStandardMaterial({color:'#d9f4ff',transparent:true,opacity:.22,roughness:.2,metalness:.18});
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.13,.18,4.2,12),steel); pole.position.set(0,2.1,-11.3); pole.castShadow=true; scene.add(pole);
const support=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,1.4),steel); support.position.set(0,3.8,-10.65); scene.add(support);
const board=new THREE.Mesh(new THREE.BoxGeometry(1.85,1.12,.09),glass); board.position.set(0,3.8,-9.95); board.castShadow=true; scene.add(board);
const boardFrame=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.85,1.12,.09)),new THREE.LineBasicMaterial({color:'#e6f4fa',transparent:true,opacity:.8})); boardFrame.position.copy(board.position); scene.add(boardFrame);
const rim=new THREE.Mesh(new THREE.TorusGeometry(.48,.045,10,40),orange); rim.rotation.x=Math.PI/2; rim.position.set(0,3.08,-10.55); rim.castShadow=true; scene.add(rim);
for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const top=new THREE.Vector3(Math.cos(a)*.45,3.04,-10.55+Math.sin(a)*.45);const low=new THREE.Vector3(Math.cos(a)*.27,2.48,-10.55+Math.sin(a)*.27);line([[top.x,top.y,top.z],[low.x,low.y,low.z]],'#dce5e8',.55,.018);}
// Dark arena walls and low-poly crowd silhouettes
const wallMat=mat('#101927',.95);
const backWall=new THREE.Mesh(new THREE.BoxGeometry(34,8,.5),wallMat); backWall.position.set(0,4,-13); scene.add(backWall);
const sideWallL=new THREE.Mesh(new THREE.BoxGeometry(.5,8,27),wallMat);sideWallL.position.set(-8,4,0);scene.add(sideWallL);
const sideWallR=sideWallL.clone();sideWallR.position.x=8;scene.add(sideWallR);
const crowdMats=['#263347','#38465b','#6d463c','#b05c3c','#d0a76e','#41546a'].map(c=>mat(c));
for(let row=0;row<3;row++)for(let i=0;i<29;i++){
  const x=-12.5+i*.89+(row%2)*.3,z=-12.15-row*.72,y=1.2+Math.random()*.38;
  const person=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.42,3,5),crowdMats[(i*7+row*3)%crowdMats.length]); person.position.set(x,y,z);person.rotation.z=(Math.random()-.5)*.24;scene.add(person);
}
for(let i=0;i<8;i++){const lamp=new THREE.PointLight(i%2?'#ff8b48':'#58cfff',24,13);lamp.position.set(-10+i*2.85,6.6,-7.8);scene.add(lamp);}

function makePlayer(topColor, shortsColor, skinColor, number) {
  const root=new THREE.Group(); scene.add(root);
  const body=new THREE.Group();body.position.y=.9;root.add(body);
  const jersey=mat(topColor,.62), shortsMat=mat(shortsColor,.7), skin=mat(skinColor,.78), shoe=mat('#10141b',.42), trim=mat('#f3f5ef',.55);
  const torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.43,.78,10),jersey);torso.position.y=.31;torso.castShadow=true;body.add(torso);
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.16,8),skin);neck.position.y=.77;body.add(neck);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.24,14,12),skin);head.position.y=1.02;head.scale.set(.9,1.14,.92);head.castShadow=true;body.add(head);
  const hair=new THREE.Mesh(new THREE.SphereGeometry(.245,12,8,0,Math.PI*2,0,Math.PI*.56),mat('#17151a'));hair.position.y=1.08;body.add(hair);
  const legs=[];for(let i=0;i<2;i++){
    const side=i===0?-1:1,hip=new THREE.Group();hip.position.set(side*.19,-.12,0);body.add(hip);
    const thigh=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.43,8),shortsMat);thigh.position.y=-.24;hip.add(thigh);
    const lower=new THREE.Group();lower.position.y=-.43;hip.add(lower);
    const shin=new THREE.Mesh(new THREE.CylinderGeometry(.105,.09,.43,8),skin);shin.position.y=-.22;lower.add(shin);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.19,.12,.34),shoe);foot.position.set(0,-.45,-.08);lower.add(foot);
    const stripe=new THREE.Mesh(new THREE.BoxGeometry(.205,.035,.35),trim);stripe.position.set(0,-.44,-.08);lower.add(stripe);legs.push({hip,lower});
  }
  const arms=[];for(let i=0;i<2;i++){
    const side=i===0?-1:1,arm=new THREE.Group();arm.position.set(side*.39,.56,0);body.add(arm);
    const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.37,4,7),jersey);upper.position.y=-.2;arm.add(upper);
    const elbow=new THREE.Group();elbow.position.y=-.39;arm.add(elbow);
    const fore=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.35,4,7),skin);fore.position.y=-.18;elbow.add(fore);
    const hand=new THREE.Mesh(new THREE.SphereGeometry(.105,8,8),skin);hand.position.y=-.38;elbow.add(hand);arms.push({arm,elbow});
  }
  const jerseyNum=new THREE.Mesh(new THREE.PlaneGeometry(.24,.3),new THREE.MeshBasicMaterial({color:'#ffffff'}));jerseyNum.position.set(0,.35,-.345);body.add(jerseyNum);
  root.userData={body,torso,legs,arms,phase:Math.random()*6};return root;
}
const player=makePlayer('#dafd45','#19212c','#9c674b',7);player.position.set(-1.3,0,6.8);
const defender=makePlayer('#1f2938','#ef7042','#d49b71',3);defender.position.set(1.1,0,1.6);defender.rotation.y=Math.PI;
const ballMat=mat('#e87932',.5), ball=new THREE.Mesh(new THREE.SphereGeometry(.24,20,16),ballMat);ball.castShadow=true;scene.add(ball);
for(let i=0;i<3;i++){const t=i*Math.PI/3;const groove=line([[.01,.23*Math.cos(t),-.23*Math.sin(t)],[.01,-.23*Math.cos(t),.23*Math.sin(t)]],'#39251e',.85,.018);ball.add(groove);}

const input={x:0,y:0,run:false},keys={},speedValues={super:.25,slow:.5,normal:1};
let speed=.5,running=false,over=false,scoreYou=0,scoreCpu=0,ballOwner='player',ballFlight=null,shot=null;
let time=0,possession=24,possessionSwitch=0,dribbleClock=0,dribbleSide=1,combo=0,comboTimer=0,playerStun=0,defenseStun=0;
let toastTimer=0,feedbackTimer=0,moveTimer=0,audioOn=false,audioCtx=null,lastFrame=0;
const sound=(freq=440,duration=.12,type='sine')=>{if(!audioOn)return;try{audioCtx??=new AudioContext();const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(.055,audioCtx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start();osc.stop(audioCtx.currentTime+duration);}catch{}}
function feedback(text,color='#d8ff3e'){ui.feedbackText.textContent=text;ui.feedback.style.color=color;ui.feedback.classList.add('show');feedbackTimer=1.5;}
function showToast(text){ui.toast.textContent=text;ui.toast.classList.add('show');toastTimer=1.7;}
function moveCallout(text){ui.moveName.textContent=text;ui.move.classList.add('show');moveTimer=1.05;}
function finishRun(){over=true;running=false;ui.end.classList.remove('hidden');$('end-title').textContent=scoreYou>scoreCpu?'COURT IS YOURS.':'BACK TO THE LAB.';$('end-copy').textContent=scoreYou>scoreCpu?'The crowd remembers. Run it back.':'The next run is yours. Study the rhythm.';}
function resetPositions(){player.position.set(-1.3,0,6.8);defender.position.set(1.1,0,1.6);ballFlight=null;ballOwner='player';shot=null;ui.meter.classList.remove('active');ui.meterFill.style.width='0%';}
function changePossession(){ballFlight=null;shot=null;ui.meter.classList.remove('active');ballOwner='cpu';possession=24;possessionSwitch=1.25;resetPositions();ballOwner='cpu';possessionSwitch=1.25;}
function beginGame(){scoreYou=scoreCpu=0;ui.scoreYou.textContent=ui.scoreCpu.textContent='00';over=false;running=true;possession=24;possessionSwitch=0;combo=0;ui.combo.classList.remove('active');ui.start.classList.add('hidden');ui.end.classList.add('hidden');resetPositions();ballOwner='player';ui.instructions.classList.add('hidden');ui.swipeTip.classList.add('hidden');}
function scorePlayer(){scoreYou+=2;ui.scoreYou.textContent=String(scoreYou).padStart(2,'0');feedback(shot?.grade==='GREEN'?'GREEN · PURE':'BUCKET · +2');sound(660,.25,'triangle');if(scoreYou>=11){finishRun();return;}resetPositions();changePossession();}
function missPlayer(){feedback(shot?.grade==='LATE'?'LATE RELEASE · BRICK':'OFF THE RIM','#ffc078');sound(180,.18,'triangle');resetPositions();changePossession();}
function launchShot(){if(!shot||shot.released||ballOwner!=='player'||over)return;shot.released=true;ui.meter.classList.remove('active');const charge=shot.charge;
  const ideal=1.16,delta=Math.abs(charge-ideal),nearHoop=player.position.z<-2.2,distPenalty=Math.max(0,Math.abs(player.position.z+8.7)-3.4)*.045;
  const defended=Math.max(0,1.8-Math.hypot(player.position.x-defender.position.x,player.position.z-defender.position.z))*.16;
  const accuracy=clamp(1-delta/1.05-distPenalty-defended,.04,.96),green=delta<.105;
  shot.grade=green?'GREEN':charge<ideal-.18?'EARLY':charge>ideal+.2?'LATE':'GOOD';
  ui.meterState.textContent=shot.grade;ui.meterFill.style.width=`${clamp(charge/2.2*100,0,100)}%`;
  const made=green||Math.random()<accuracy*(nearHoop?1:.78);const missX=made?0:(Math.random()-.5)*2.1;
  player.userData.arms.forEach(a=>{a.arm.rotation.x=-1.85;a.elbow.rotation.x=-.25});
  ballOwner='flight';ballFlight={start:ball.position.clone(),time:0,duration:1.04,target:new THREE.Vector3(missX,3.08,-10.55),make:made};
  if(green){feedback('GREEN RELEASE');sound(880,.12,'sine');}else sound(520,.08,'sine');
  shot=null;
}
function startShot(){if(!running||over||ballOwner!=='player'||shot)return;shot={charge:0,released:false,grade:''};ui.meter.classList.add('active');ui.meterState.textContent='HOLD';ui.meterFill.style.width='0%';}
function performMove(dx,dy){if(!running||ballOwner!=='player'||shot)return;const horizontal=Math.abs(dx)>=Math.abs(dy);dribbleSide*=-1;combo=Math.min(combo+1,9);comboTimer=3.1;ui.comboCount.textContent=String(combo);ui.combo.classList.add('active');defenseStun=horizontal?1.1:.7;playerStun=0;const name=horizontal?(dx<0?'CROSSOVER':'BEHIND THE BACK'):(dy<0?'STEP-BACK':'HESI');moveCallout(name);feedback(combo>=3?`ANKLE BREAK · ×${combo}`:name);sound(260+combo*38,.13,'square');}
function updatePlayerMotion(dt){const d=player.userData;let ix=input.x,iy=input.y;
  if(keys.a||keys.arrowleft)ix-=1;if(keys.d||keys.arrowright)ix+=1;if(keys.w||keys.arrowup)iy-=1;if(keys.s||keys.arrowdown)iy+=1;
  const mag=Math.hypot(ix,iy);if(mag>1){ix/=mag;iy/=mag;}const moving=mag>.08&&!shot&&ballOwner==='player',sprint=input.run||mag>.87,velocity=sprint?5.4:3.15;
  if(moving&&playerStun<=0){player.position.x=clamp(player.position.x+ix*velocity*dt,-5.7,5.7);player.position.z=clamp(player.position.z+iy*velocity*dt,-8.5,8.7);}
  player.rotation.y=THREE.MathUtils.damp(player.rotation.y,THREE.MathUtils.clamp(-ix*.34,-.42,.42),8,dt);
  d.phase+=dt*(moving?(sprint?13:8):2.2);const stride=moving?Math.min(1,mag):0;
  d.legs.forEach((leg,i)=>{const ph=d.phase+(i?Math.PI:0);leg.hip.rotation.x=Math.sin(ph)*stride*.72;leg.lower.rotation.x=Math.max(0,Math.sin(ph-1))*.82*stride;});
  d.body.position.y=.9+(moving?Math.abs(Math.sin(d.phase))*stride*.07:Math.sin(time*2.4)*.025);d.torso.rotation.z=THREE.MathUtils.damp(d.torso.rotation.z,-ix*.15,8,dt);d.torso.rotation.x=THREE.MathUtils.damp(d.torso.rotation.x,moving?-.08:0,5,dt);
  d.arms.forEach((arm,i)=>{const side=i===0?-1:1;arm.arm.rotation.x=THREE.MathUtils.damp(arm.arm.rotation.x,shot?-.2:moving?Math.sin(d.phase+(i?Math.PI:0))*.5:Math.sin(dribbleClock*5+i)*.16,7,dt);arm.arm.rotation.z=THREE.MathUtils.damp(arm.arm.rotation.z,side*.1,7,dt);arm.elbow.rotation.x=THREE.MathUtils.damp(arm.elbow.rotation.x,0,6,dt);});
  if(playerStun>0)playerStun-=dt;if(shot&&!shot.released){shot.charge+=dt;ui.meterFill.style.width=`${clamp(shot.charge/2.2*100,0,100)}%`;ui.meterState.textContent=shot.charge<.78?'BUILD':'FEEL THE BEAT';}
}
function updateDefender(dt){const d=defender.userData;d.phase+=dt*6.2;let tx,tz;
  if(ballOwner==='cpu'||ballOwner==='cpu-flight'){tx=clamp(player.position.x*.56,-3.3,3.3);tz=Math.max(-8.1,defender.position.z-1.7);}
  else{const wobble=defenseStun>0?Math.sin(time*15)*.22:Math.sin(time*2.1)*.12;tx=clamp(player.position.x*.55+wobble,-2.55,2.55);tz=clamp(player.position.z-2.6,-4.8,Math.min(1.7,player.position.z-1.7));}
  if(defenseStun>0){defenseStun-=dt;tx+=Math.sin(time*13)*.45;}
  const pace=ballOwner==='cpu'?2.7:defenseStun>0?1.4:2.1;defender.position.x=THREE.MathUtils.damp(defender.position.x,tx,pace,dt);defender.position.z=THREE.MathUtils.damp(defender.position.z,tz,pace,dt);defender.position.x=clamp(defender.position.x,-5.6,5.6);
  defender.rotation.y=THREE.MathUtils.damp(defender.rotation.y,ballOwner==='cpu'?0:Math.PI,4,dt);const move=Math.abs(tx-defender.position.x)+Math.abs(tz-defender.position.z);
  d.legs.forEach((leg,i)=>{leg.hip.rotation.x=Math.sin(d.phase+(i?Math.PI:0))*.24*clamp(move,0,1);leg.lower.rotation.x=Math.max(0,Math.sin(d.phase+(i?Math.PI:0)-1))*.28*clamp(move,0,1);});
  d.body.position.y=.9+Math.abs(Math.sin(time*7))*.018;d.arms.forEach((a,i)=>{a.arm.rotation.x=THREE.MathUtils.damp(a.arm.rotation.x,ballOwner==='cpu'?-1.4:(i?-.15:-.35),5,dt);a.arm.rotation.z=(i?1:-1)*.12;});
}
function updateBall(dt){dribbleClock+=dt*(combo?1.35:1);
  if(ballOwner==='player'&&!ballFlight){const bounce=Math.abs(Math.sin(dribbleClock*5.2));ball.position.set(player.position.x+dribbleSide*(.32+Math.sin(dribbleClock*2.1)*.07),.2+bounce*.54,player.position.z+.15);ball.rotation.set(dribbleClock*1.1,0,dribbleClock*2.4);}
  else if(ballOwner==='cpu'&&!ballFlight){const bounce=Math.abs(Math.sin(dribbleClock*4.6));ball.position.set(defender.position.x-.34,.2+bounce*.48,defender.position.z+.18);ball.rotation.z=dribbleClock*2.2;}
  if(!ballFlight)return;ballFlight.time+=dt;const p=clamp(ballFlight.time/ballFlight.duration,0,1),flight=ballFlight;
  ball.position.set(THREE.MathUtils.lerp(flight.start.x,flight.target.x,p),THREE.MathUtils.lerp(flight.start.y,flight.target.y,p)+Math.sin(p*Math.PI)*3.2,THREE.MathUtils.lerp(flight.start.z,flight.target.z,p));ball.rotation.x+=dt*8;ball.rotation.z+=dt*10;
  if(p<1)return;ballFlight=null;
  if(ballOwner==='flight'){if(flight.make)scorePlayer();else missPlayer();}
  else if(ballOwner==='cpu-flight'){
    if(flight.make){scoreCpu+=2;ui.scoreCpu.textContent=String(scoreCpu).padStart(2,'0');feedback('CPU · BUCKET','#ff8061');sound(310,.22,'triangle');if(scoreCpu>=11){finishRun();return;}}
    else feedback('CPU · BRICK','#ffc078');resetPositions();ballOwner='player';possession=24;
  }
}
function launchCpuShot(){if(ballOwner!=='cpu'||ballFlight)return;ballOwner='cpu-flight';const made=Math.random()<.38;ballFlight={start:ball.position.clone(),time:0,duration:1.55,target:new THREE.Vector3(made?0:(Math.random()-.5)*1.5,3.08,-10.55),make:made};defender.userData.arms.forEach(a=>{a.arm.rotation.x=-1.8;});}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<650?47:43;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
function setJoystick(event){const rect=ui.joystick.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,dx=event.clientX-cx,dy=event.clientY-cy,r=rect.width*.36,len=Math.hypot(dx,dy),scale=len>r?r/len:1;input.x=dx*scale/r;input.y=dy*scale/r;input.run=Math.hypot(input.x,input.y)>.87;ui.stick.style.transform=`translate(${input.x*31}px,${input.y*31}px)`;}
let joyPointer=null;
ui.joystick.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;ui.joystick.setPointerCapture(joyPointer);setJoystick(e);});
ui.joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)setJoystick(e);});
function releaseJoystick(){joyPointer=null;input.x=input.y=0;input.run=false;ui.stick.style.transform='translate(0,0)';}
ui.joystick.addEventListener('pointerup',releaseJoystick);ui.joystick.addEventListener('pointercancel',releaseJoystick);
let gesture=null;
ui.right.addEventListener('pointerdown',e=>{if(!running||over)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,shot:false,moved:false};ui.right.setPointerCapture(e.pointerId);});
ui.right.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture.lastX=e.clientX;gesture.lastY=e.clientY;if(Math.hypot(dx,dy)>18)gesture.moved=true;if(!gesture.shot&&dy>30&&Math.abs(dy)>Math.abs(dx)*.8){gesture.shot=true;startShot();}});
function finishGesture(e){if(!gesture||gesture.id!==e.pointerId)return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y,g=gesture;gesture=null;if(g.shot){if(shot)launchShot();return;}if(Math.hypot(dx,dy)>38)performMove(dx,dy);}
ui.right.addEventListener('pointerup',finishGesture);ui.right.addEventListener('pointercancel',finishGesture);
window.addEventListener('keydown',e=>{const key=e.key.toLowerCase();keys[key]=true;if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();if(key===' '&&!e.repeat)startShot();if(key==='r'&&!e.repeat)beginGame();});
window.addEventListener('keyup',e=>{const key=e.key.toLowerCase();keys[key]=false;if(key===' '&&shot)launchShot();});
ui.play.addEventListener('click',beginGame);ui.rematch.addEventListener('click',beginGame);
ui.sound.addEventListener('click',()=>{audioOn=!audioOn;ui.sound.classList.toggle('active',audioOn);if(audioOn)sound(660,.1);});
document.querySelectorAll('[data-speed]').forEach(button=>button.addEventListener('click',()=>{speed=speedValues[button.dataset.speed];document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('active',b===button));}));
function animate(){requestAnimationFrame(animate);const realDt=Math.min(clock.getDelta(),.05),dt=running?realDt*speed:realDt*.35;time+=dt;
  if(running&&!over){if(ballOwner==='cpu'&&possessionSwitch>0){possessionSwitch-=dt;if(possessionSwitch<=0)launchCpuShot();}
    if(ballOwner==='player'){possession-=dt;if(possession<=0){possession=0;showToast('SHOT CLOCK · CHECK BALL');changePossession();}}
    ui.clock.textContent=Math.max(0,possession).toFixed(1);ui.shotClock.textContent=String(Math.ceil(Math.max(0,possession))).padStart(2,'0');
    updatePlayerMotion(dt);updateDefender(dt);updateBall(dt);
    if(toastTimer>0&&(toastTimer-=dt)<=0)ui.toast.classList.remove('show');if(moveTimer>0&&(moveTimer-=dt)<=0)ui.move.classList.remove('show');if(feedbackTimer>0&&(feedbackTimer-=dt)<=0)ui.feedback.classList.remove('show');if(comboTimer>0&&(comboTimer-=dt)<=0){combo=0;ui.combo.classList.remove('active');}
  }else{updateBall(dt);updatePlayerMotion(0);updateDefender(0);}
  const desired=new THREE.Vector3(player.position.x*.22,10.4,15.4+player.position.z*.13);camera.position.lerp(desired,.035);camera.lookAt(player.position.x*.16,1.05,-2.1);renderer.render(scene,camera);
}
const clock=new THREE.Clock();animate();
