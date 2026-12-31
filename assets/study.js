// Visual reenactments. Grounded foot targets were solved offline for the G1 rig.
// Pointer input drives a damped balance model, not the research controller.
const T=window.THREE, V=T.Vector3, PI=Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const features=[
 ['ADP','A sudden impact knocks the G1 off balance. Watch how it steps back to recover.','Adversarial Dynamics Priors encourage physically plausible motion by learning from contact forces, momentum and center-of-mass motion.','Try a light tug, then a stronger one. The arrow follows your drag and disappears when you let go.'],
 ['PBF','The G1 climbs stairs using its own motion and joint measurements to estimate the ground beneath it.','Persistent Belief Filtering aligns successive terrain estimates as the robot moves. Each dot represents a height estimate in an 11 × 17 grid.','The confidence bar reflects agreement over time. Watch it dip as the robot reaches the first step.'],
 ['PhysBridge','The G1 interrupts a wave, turns quickly, then resumes waving in the opposite direction.','PhysBridge learns short transitions between skills from attempts in simulation. It can enter a target motion partway through a skill.','Watch the shift in weight as the arm comes down and the feet pivot.'],
 ['MSC','An industrial mobile robot follows a goal while two passive casters swivel into alignment.','The rear wheels steer by turning at different speeds. The front casters trail their pivots, so their orientation depends on the previous maneuver.','Drag to inspect the caster forks. Click the floor behind the AMR to watch the wheels swivel as it turns.']
];
const studies=[
 ['adp','Recovering balance','A disturbance shifts the body away from its stance. A short corrective step brings the feet back under the torso.','Drag left or right to apply force',3],
 ['pbf','Terrain belief','Dots trace the estimated terrain height. Confidence falls as the ground changes, then recovers as successive estimates agree.','Drag to orbit',6],
 ['physbridge','Wave, turn, wave','The arm lowers as weight shifts onto the support leg, linking a hand wave to a rapid turn.','Drag to orbit',7.3],
 ['msc','Caster-aware navigation','The front casters swivel freely. The two rear wheels drive and steer the platform by turning at different speeds.','Drag to orbit · Click the floor to navigate',10]
];
function solid(parent,geometry,color,x,y,z){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.59,metalness:.17}));
 m.position.set(x,y,z);parent.add(m);return m
}
function box(p,w,d,h,color,x,y,z){return solid(p,new T.BoxGeometry(w,d,h),color,x,y,z)}
function disc(p,r,h,color,x,y,z){
 const m=solid(p,new T.CylinderGeometry(r,r,h,32),color,x,y,z);m.rotation.x=PI/2;return m
}
function ring(p,r,color){
 const m=new T.Mesh(new T.RingGeometry(r*.83,r,48),new T.MeshBasicMaterial({color,side:T.DoubleSide}));
 p.add(m);return m
}
// Proportions reconstructed from the real platform in MSC Fig. 6.
// Body frame: rear axle origin, +X toward the two swivels, Z up.
function vehicle(scene,tex){
 const base=new T.Group(),rear=[],front=[];
 scene.add(base);
 const steel=0xaab3b6,bright=0xe2e6e4,dark=0x22272c,rubber=0x26282b,teal=0x079fa7;
 function part(p,g,c,x,y,z,metal=.18,rough=.5){
  const obj=solid(p,g,c,x,y,z);obj.material.metalness=metal;obj.material.roughness=rough;return obj
 }
 function cyl(p,x,y,z,r,len,c,horiz=false,count=32){
  const m=part(p,new T.CylinderGeometry(r,r,len,count),c,x,y,z,.43,.36);
  if(!horiz)m.rotation.x=PI/2;
  return m
 }
 function plate(p,x,y,z,w,h,d,c,b=.004){
  const shape=new T.Shape();shape.moveTo(-w/2,-h/2);
  shape.lineTo(w/2,-h/2);shape.lineTo(w/2,h/2);shape.lineTo(-w/2,h/2);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:d-2*b,bevelSegments:3,bevelThickness:b,bevelSize:b});
  return part(p,g,c,x,y,z-d/2+b,.24,.39)
 }
 function shadow(p,x,y,w,d){
  const sh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.92,depthWrite:false}));
  sh.position.set(x,y,.002);sh.renderOrder=2;p.add(sh)
 }
 shadow(base,.207,0,1.51,1.12);
 // Powder-coated deck over a dark side rail, with visible seams and fasteners.
 plate(base,.215,0,.302,.79,.606,.068,0x20242a);
 plate(base,.215,0,.347,.80,.62,.016,0x080d12);
 plate(base,.215,0,.39,.814,.64,.059,teal,.005);
 plate(base,.215,0,.42,.79,.62,.006,0x13a5ab,.001);
 plate(base,.22,0,.238,.586,.35,.115,0x272c31);
 plate(base,.195,0,.177,.41,.318,.02,0x10181d);
 for(const s of [-1,1]){
  plate(base,.24,s*.216,.229,.23,.13,.128,0x333b41);
  plate(base,.24,s*.285,.225,.205,.005,.088,dark,.001);
  for(let i=0;i<8;i++)box(base,.009,.004,.046,0x111418,.179+i*.017,s*.29,.229);
  for(const x of [-.149,.055,.37,.579]){
   cyl(base,x,s*.288,.424,.006,.004,steel,false,6);
   cyl(base,x,s*.323,.39,.005,.005,dark,true);
  }
  for(const y of [.13,.235,.277])cyl(base,.626,s*y,.389,.005,.006,dark,true).rotation.z=PI/2
 }
 // Safety switch, lidar aperture, power loom and front cross-member.
 plate(base,.566,0,.256,.082,.55,.084,dark);
 plate(base,.612,0,.257,.014,.153,.074,steel,.002);
 for(const [x,r,w,c] of [[.626,.032,.018,0xe7b335],[.642,.022,.021,0x6e1813],[.663,.031,.024,0xb41c13]])
  cyl(base,x,0,.253,r,w,c,true).rotation.z=PI/2;
 plate(base,.611,0,.318,.025,.248,.044,0x090e12);
 for(const s of [-1,1]){
  const cable=new T.CatmullRomCurve3([[.24,.205,.201],[.29,.206,.147],[.398,.192,.15],[.459,.173,.238]].map(([x,y,z])=>new V(x,s*y,z)));
  part(base,new T.TubeGeometry(cable,18,.006,6,false),s>0?0x15181c:0x70211b,0,0,0);
 }
 function wheel(p,x,y,r,w,drive){
  const hub=new T.Group();hub.position.set(x,y,r);p.add(hub);
  const profile=[[.66,-.48],[.85,-.5],[.95,-.46],[.992,-.36],[1,-.28],[1,.28],[.992,.36],[.95,.46],[.85,.5],[.66,.48],[.66,-.48]];
  part(hub,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(r*a,w*b)),48),drive?0x17191c:0x434546,0,0,0,.02,.84);
  cyl(hub,0,0,0,r*.705,w*.98,steel,true);
  for(const side of [-1,1]){
   const face=side*w/2;
   cyl(hub,0,face,0,r*.565,.004,drive?dark:0x747d80,true);
   cyl(hub,0,face+side*.004,0,r*.318,.01,bright,true);
   cyl(hub,0,face+side*.009,0,r*.17,.014,dark,true,6);
   for(let k=0;k<6;k++){
    const a=k*PI/3;
    cyl(hub,r*.436*Math.cos(a),face+side*.003,r*.436*Math.sin(a),r*.057,.007,bright,true,6)
   }
   const bead=part(hub,new T.TorusGeometry(r*.75,.0019,6,48),rubber,0,face,0);
   bead.rotation.x=PI/2;
  }
  shadow(p,x,y,r*2.7,w*2.6);
  shadow(p,x,y,r*1.15,w*1.72);
  return hub
 }
 for(const s of [-1,1]){
  rear.push(wheel(base,0,s*.266,.126,.083,true));
  cyl(base,0,s*.159,.126,.074,.136,dark,true);
  // Fixed mounting plate, race, offset pressed-steel yoke and through-axle.
  const pivot=new T.Group();pivot.position.set(.529,s*.231,0);base.add(pivot);
  plate(pivot,0,0,.239,.135,.119,.053,0x4a5257);
  plate(pivot,0,0,.206,.134,.128,.012,steel,.002);
  for(const x of [-.05,.05])for(const y of [-.046,.046])cyl(pivot,x,y,.195,.008,.012,bright,false,6);
  cyl(pivot,0,0,.191,.056,.016,0x515559);
  cyl(pivot,0,0,.181,.054,.008,bright);
  const fork=new T.Group();pivot.add(fork);
  cyl(fork,0,0,.171,.049,.012,steel);
  plate(fork,-.014,0,.161,.077,.086,.011,bright,.002);
  const outline=new T.Shape();
  outline.moveTo(-.052,.161);outline.lineTo(.028,.161);outline.lineTo(.018,.126);
  outline.lineTo(-.037,.053);outline.quadraticCurveTo(-.064,.023,-.086,.056);
  outline.lineTo(-.091,.086);outline.lineTo(-.06,.14);outline.closePath();
  const cheek=new T.ExtrudeGeometry(outline,{depth:.006,bevelThickness:.0016,bevelSize:.0015,bevelSegments:2});
  for(const side of [-1,1]){
   part(fork,cheek,bright,0,side*.037+.003,0,.52,.28).rotation.x=PI/2;
   cyl(fork,-.065,side*.043,.071,.017,.006,0x6e7173,true);
   cyl(fork,-.065,side*.051,.071,.011,.013,bright,true,6);
  }
  front.push({fork,tire:wheel(fork,-.065,0,.071,.052,false),s})
 }
 const goal=ring(scene,.145,0xffb847);
 const path=new T.Line(new T.BufferGeometry().setFromPoints([new V(),new V()]),new T.LineDashedMaterial({color:0xffce73,dashSize:.06,gapSize:.05}));
 path.frustumCulled=false;scene.add(path);
 function target(x,y){
  const k=Math.max(1,Math.abs(x)/1.14,Math.abs(y)/1.02);
  goal.position.set(x/k,y/k,.015);
 }
 function reset(){
  base.position.set(-.19,0,0);base.rotation.z=-.82;target(-.19,0);
  front.forEach(({fork,s})=>fork.rotation.z=s*.24+.28)
 }
 function integrate(dt){
  const dx=goal.position.x-base.position.x,dy=goal.position.y-base.position.y;
  const dist=Math.hypot(dx,dy),err=Math.atan2(dy,dx)-base.rotation.z;
  const w=dist<.018?0:clamp(4*Math.atan2(Math.sin(err),Math.cos(err)),-2.4,2.4);
  const v=dist<.018?0:Math.min(.72,dist*2.7)*Math.pow(Math.max(0,Math.cos(err)),5);
  base.rotation.z+=w*dt;
  base.position.x+=Math.cos(base.rotation.z)*v*dt;base.position.y+=Math.sin(base.rotation.z)*v*dt;
  rear.forEach(h=>h.rotation.y+=(v-w*h.position.y)*dt/.126);
  for(const {fork,tire,s} of front){
   const angle=fork.rotation.z,vx=v-w*.231*s,vy=w*.529;
   fork.rotation.z+=dt*((vy*Math.cos(angle)-vx*Math.sin(angle))/.065-w);
   tire.rotation.y+=dt*(vx*Math.cos(angle)+vy*Math.sin(angle))/.083;
  }
  const attr=path.geometry.attributes.position;
  attr.setXYZ(0,base.position.x,base.position.y,.012);attr.setXYZ(1,goal.position.x,goal.position.y,.012);
  attr.needsUpdate=true;path.computeLineDistances();goal.visible=path.visible=dist>.045;
 }
 function update(dt){const n=Math.max(1,Math.ceil(dt*100));for(let i=0;i<n;i++)integrate(dt/n)}
 reset();return {base,reset,update,target,arrived:()=>Math.hypot(base.position.x-goal.position.x,base.position.y-goal.position.y)<.018}
}
export async function start({study,body,links,tex,reduced}){
 const find=s=>study.querySelector(s),canvas=find('canvas'),video=find('video'),lab=find('.lab');
 try{
 const clips=await fetch('assets/motions.json?v=9').then(r=>r.json());
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,30);
 cam.up.set(0,0,1);
 const sky=find('.viewport');
 for(let i=0;i<42;i++){
  const dot=document.createElement('i');dot.className='spark';
  dot.style.cssText='left:'+(23+(i*37.78)%54)+'%;top:'+(4+(i*19.37)%51)+'%;opacity:'+(0.22+(i%6)*.11)+';filter:blur('+(i%4)*.57+'px);animation-delay:'+(-i*.77)+'s';
  sky.prepend(dot)
 }
 const robot=body.clone(),nodes=links.map(l=>robot.getObjectByName(l.node.name));
 nodes[0].position.set(0,0,0);scene.add(robot);
 scene.add(new T.HemisphereLight(0xe6efff,0x849aba,1.55));
 for(const [x,y,z,c,p] of [[3,-3,6,0xfff6e4,2.2],[-2,3,4,0xe3efff,3],[2,2,1,0x84bcff,1.1]]){
  const light=new T.DirectionalLight(c,p);light.position.set(x,y,z);scene.add(light)
 }
 const grid=document.createElement('canvas');grid.width=grid.height=128;
 const ctx=grid.getContext('2d');
 ctx.fillStyle='#171d27';ctx.fillRect(0,0,128,128);ctx.fillStyle='#202833';
 ctx.fillRect(0,0,64,64);ctx.fillRect(64,64,64,64);
 ctx.strokeStyle='#3d4752';ctx.strokeRect(0,0,128,128);
 const floorMap=new T.CanvasTexture(grid);floorMap.wrapS=floorMap.wrapT=T.RepeatWrapping;floorMap.repeat.set(30,30);floorMap.colorSpace=T.SRGBColorSpace;
 const floor=new T.Mesh(new T.PlaneGeometry(18,18),new T.MeshBasicMaterial({map:floorMap}));scene.add(floor);
 floor.renderOrder=-5;floor.material.transparent=true;
 floor.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>', '#include <fog_fragment>\n gl_FragColor.a *= 1.0 - smoothstep(5.2,7.3,vFogDepth);');
 };
 scene.fog=new T.Fog(0x090c12,5.18,8.2);
 const stairs=new T.Group(),car=new T.Group();scene.add(stairs,car);
 const amr=vehicle(car,tex);
 // A tight, vehicle-local shadow frustum limits the cost of the hardware view.
 const keyLight=scene.children.find(o=>o.isDirectionalLight);
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 keyLight.castShadow=true;
 keyLight.shadow.mapSize.set(512,512);
 Object.assign(keyLight.shadow.camera,{left:-1.05,right:1.05,top:1.05,bottom:-1.05,near:4,far:11});
 keyLight.shadow.camera.updateProjectionMatrix();
 keyLight.shadow.bias=-.00025;keyLight.shadow.normalBias=.002;
 scene.add(keyLight.target);
 amr.base.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}});
 const contact=new T.Mesh(new T.PlaneGeometry(2.2,2.2),new T.ShadowMaterial({opacity:.6,depthWrite:false}));
 contact.renderOrder=1;contact.position.set(.22,0,.001);amr.base.add(contact);contact.receiveShadow=true;
 for(let n=1;n<=3;n++){
  const start=.275*n-.116,end=n===3?2.7:start+.275;
  const tread=box(stairs,end-start,1.32,.105*n,0x394d62,(end+start)/2,0,.0525*n);
  tread.material.transparent=true;tread.material.opacity=.82;
  box(stairs,.016,1.32,.008,0xb7d4ee,start+.008,0,.105*n);
 }
 // Schematic 11 x 17 height field, 10 cm spacing. Replayable while scrubbing.
 // Sample in world coordinates so the previous estimate is motion-aligned.
 const dots=new T.InstancedMesh(new T.SphereGeometry(.018,8,6),new T.MeshBasicMaterial(),187);
 dots.frustumCulled=false;stairs.add(dots);
 const marker=new T.Matrix4(),color=new T.Color(),low=new T.Color(0x518cff),high=new T.Color(0xffce57);
 const meter=document.createElement('div');
 meter.className='confidence';meter.innerHTML='Confidence <span><i></i></span> <small>schematic</small>';
 find('.viewport').append(meter);
 function estimate(x,y,t){
  let h=0;
  for(let i=0;i<3;i++){
   const seen=clamp((t-.7-i*.77)/1.17,0,1);
   const edge=.159+.275*i+.064*(1-seen)*Math.cos(y*4+t*2);
   const slope=.033+.14*(1-seen);
   const blend=clamp(.5+(x-edge)/slope,0,1);
   h+=.105*seen*seen*(3-2*seen)*blend
  }
  return h
 }
 function mapTerrain(t){
  let delta=0;
  for(let i=0;i<187;i++){
   const dx=(i%17-8)*.1,x=robot.position.x+dx,y=robot.position.y+(Math.floor(i/17)-5)*.1;
   const z=estimate(x,y,t);
   if(dx>0)delta+=Math.abs(z-estimate(x,y,t-.43));
   dots.setMatrixAt(i,marker.makeTranslation(x,y,z+.035));
   dots.setColorAt(i,color.copy(low).lerp(high,clamp(z/.315,0,1)))
  }
  dots.instanceMatrix.needsUpdate=dots.instanceColor.needsUpdate=true;
  meter.querySelector('i').style.transform='scaleX('+(1/(1+delta*1.26))+')'
 }
 const shades=[0,1,2].map(i=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(i===2?1.22:.42,i===2?.92:.21),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
  scene.add(mesh);return mesh
 });
 const arrow=new T.ArrowHelper(new V(1,0,0),new V(),.65,0xff9039,.14,.15);
 arrow.remove(arrow.line);const shaft=disc(arrow,.022,1,0xff8830,0,0,0);shaft.rotation.x=0;shaft.material=new T.MeshBasicMaterial({color:0xff9539});
 scene.add(arrow);
 const axisQ=new T.Quaternion(),pt=new V(),buttons=[...study.querySelectorAll('.dots button')];
 let zoom=0;
 let id=-1,clock=0,active=false,paused=reduced.matches,previous=0,raf=0,orbit=0,drag=null;
 let force=0,angle=0,velocity=0,manual=false,stepTime=-1,strength=0,dir=1;
 // The same media is also linked in the bibliography. Only decode visible clips.
 const clipsInView=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)target.pause();
   else if(!reduced.matches)target.play().catch(()=>{});
  }
 });
 document.querySelectorAll('.paper-video').forEach(v=>clipsInView.observe(v));
 const pause=find('.motion'),hint=find('.instruction');
 function reset(){
  zoom=clock=orbit=force=angle=velocity=strength=0;stepTime=-1;dir=1;manual=false;drag=null;
  amr.reset();video.currentTime=0;
 }
 function playback(){
  pause.textContent=paused?'Motion on':'Motion off';
  if(active&&!paused&&!document.hidden){ video.play().catch(()=>{});wake() }else video.pause()
 }
 function select(n){
  if(id===n)return;
  id=n;renderer.shadowMap.enabled=n===3;const [key,title,desc,help]=studies[n];
  meter.hidden=n!==1;robot.visible=n!==3;stairs.visible=n===1;car.visible=n===3;
  const [label,short,method,action]=features[n];
  const paper=document.getElementById(key+'-paper');
  find('.experiment h3').textContent=paper.querySelector('h4').textContent;
  find('.experiment p').textContent=short;
  find('.insight .eyebrow').textContent='0'+(n+1)+'   /   '+label;
  find('.insight h3').textContent=title;
  find('.insight p').textContent=method;
  find('.method').textContent=action;
  hint.textContent=help;
  const detail=find('.detail');
  detail.href=['projects/humanoid-motor-primitives.html','https://seokju-lee.github.io/pbf/','https://us03316-1.github.io/physbridge/','projects/caster-aware-amr.html'][n];
  detail.textContent=n===0?'Related: Motor primitives →':'Project page →';
  if(!reduced.matches)for(const panel of study.querySelectorAll('aside')){
   panel.scrollTop=0;
   panel.animate([{opacity:.4,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:370,easing:'ease-out'})
  }
  canvas.setAttribute('aria-label',title+'. '+help);canvas.style.cursor=n===3?'crosshair':'grab';
  find('.experiment a').href='#'+key+'-paper';
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
  video.preload="metadata";video.src=n===2?'assets/videos/physbridge-turn.mp4':document.querySelector('#'+key+'-paper video').src;
  if(id!==3){keyLight.position.set(3,-3,6);keyLight.target.position.set(0,0,0)}
  paused=reduced.matches;reset();playback();wake()
 }
 function view(){
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
  const usable=canvas.clientWidth>900?.51:1;
  const height=Math.max([2.03,2.53,2.32,1.09+2.04*zoom][id],[2.16,2.2,1.92,1.46+2.58*zoom][id]/(aspect*usable));
  cam.top=height/2;cam.bottom=-cam.top;cam.right=cam.top*aspect;cam.left=-cam.right;cam.updateProjectionMatrix();
  const focus=new V([manual?0:-.225,.42,0,0][id],0,[.61,.75,.61,0][id]);
  if(id===2){
   const u=clamp((clock-2.78)/2,0,1);
   focus.x=-1.12*u*u*(3-2*u);focus.z=.705;
  }
  if(id===3){
   focus.copy(amr.base.position);
   focus.x+=.215*Math.cos(amr.base.rotation.z);focus.y+=.215*Math.sin(amr.base.rotation.z);
   focus.multiplyScalar(1-zoom);focus.z=.205*(1-zoom);
  }
  const az=[1.23,-2.04,1.08,-1.57][id]+orbit,el=[.23,.41,.18,.29+.68*zoom][id];

  cam.position.set(5*Math.cos(az)*Math.cos(el),5*Math.sin(az)*Math.cos(el),5*Math.sin(el)).add(focus);
  cam.lookAt(focus);cam.updateMatrixWorld();
 }
 function pose(dt){
  let input=0,key=id+1,t=clock,gain=1;
  if(id===0){
   if(manual){
    // Sagittal spring-damper under the current pointer load, with a capture-step threshold.
    velocity+=(force*8-42*angle-8*velocity)*dt;angle+=velocity*dt;
    if(stepTime<0&&Math.abs(angle+.135*velocity)>.094){
     const capture=angle+.135*velocity;
     dir=Math.sign(capture);strength=clamp(Math.abs(capture)*3.7,.32,1);stepTime=0
    }
    if(stepTime>=0){
     stepTime+=dt;
     if(stepTime<.22)strength=Math.max(strength,clamp(Math.abs(angle+.135*velocity)*4.4,0,1));
    }
    key=dir;t=Math.max(0,stepTime);gain=strength;input=force;
   }else{
    t=Math.max(0,clock-1.96);
    input=clock>1.8&&clock<2.21?Math.sin((clock-1.8)*PI/.41):0
   }
  }
  const seq=clips[key],phase=Math.min(seq.length-1.00001,t*(key===3?20:14)),j=Math.floor(phase),f=phase-j;
  const q=k=>seq[0][k]+gain*(seq[j][k]*(1-f)+seq[j+1][k]*f-seq[0][k]);
  const lean=id===0&&manual?angle:0;
  robot.position.set(q(0)-.64*Math.sin(lean),q(1),q(2)-.64*(1-Math.cos(lean)));
  robot.rotation.set(0,q(4)-lean,q(3),'ZYX');
  for(let i=1;i<nodes.length;i++){
   const {axis,rest}=links[i];
   nodes[i].quaternion.copy(rest).multiply(axisQ.setFromAxisAngle(axis,q(i+4)+([5,11].includes(i)?lean:0)))
  }
  robot.updateMatrixWorld(true);
  if(id===1)mapTerrain(clock);
  for(let i=0;i<2;i++){
   nodes[6+6*i].getWorldPosition(pt);
   const ground=id===1?.105*clamp(Math.floor((pt.x+.116)/.275),0,3):0;
   shades[i].position.set(pt.x+.03,pt.y,ground+.005);
   shades[i].material.opacity=clamp(1-6*(pt.z-ground-.035),0,1)
  }
  shades[2].visible=id!==1;shades[2].position.set(robot.position.x,0,.003);
  arrow.visible=Math.abs(input)>.02;
  if(arrow.visible){
   const length=.18+.38*Math.abs(input),sign=Math.sign(input);
   arrow.position.copy(robot.position);arrow.position.z+=.08;arrow.position.x+=sign*(length+.085);
   arrow.setDirection(pt.set(-sign,0,0));arrow.setLength(length,.135,.13);
   shaft.scale.y=length-.119;shaft.position.y=shaft.scale.y/2
  }
 }
 function wake(){if(active&&!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
 function draw(now){
  raf=0;if(!active||document.hidden||id<0)return;
  if(!paused&&now-previous<30){wake();return}
  const dt=paused?0:Math.min(.1,(now-previous)/1000);previous=now;
  if(!paused&&!manual&&id!==3)clock=video.readyState>=2&&!video.paused?video.currentTime:(clock+dt)%studies[id][4];
  if(id===3){
   amr.update(dt);
   keyLight.target.position.copy(amr.base.position);
   keyLight.position.set(3,-4,6).add(amr.base.position);
   zoom=clamp(zoom+dt*(amr.arrived()?-1.18:2.7),0,1)
  }
  view();
  if(id===3){
   arrow.visible=false;shades[0].visible=shades[1].visible=false;shades[2].visible=true;
   shades[2].visible=false
  }else{
   shades[0].visible=shades[1].visible=true;pose(dt)
  }
  renderer.render(scene,cam);
  if(!paused && !(id===3 && amr.arrived() && zoom===0) && !(manual&&(stepTime>1.2||stepTime<0)&&!force&&Math.abs(angle)+Math.abs(velocity)<.001))wake()
 }
 function scroll(){
  const box=study.getBoundingClientRect(),top=parseFloat(getComputedStyle(lab).top)||0;
  const distance=box.height-lab.offsetHeight;
  if(distance>2) select(clamp(Math.round((top-box.top)/distance*3),0,3));
  else if(id<0)select(0)
 }
 buttons.forEach((b,i)=>b.onclick=()=>{
  if(i===id){reset();wake();return}
  const distance=study.offsetHeight-lab.offsetHeight;
  if(distance>2)window.scrollBy({top:study.getBoundingClientRect().top-parseFloat(getComputedStyle(lab).top)+distance*i/3,behavior:'instant'});
  select(i)
 });
 find('.prev').onclick=()=>buttons[(id+3)%4].click();
 find('.next').onclick=()=>buttons[(id+1)%4].click();
 const visibility=new IntersectionObserver(([entry])=>{
  active=entry.isIntersecting;
  if(active){scroll();window.addEventListener('scroll',scroll,{passive:true})}
  else window.removeEventListener('scroll',scroll);
  playback()
 });
 visibility.observe(lab);
 new ResizeObserver(()=>{
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.35,1550/canvas.clientWidth));
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  if(active){scroll();wake()}
 }).observe(canvas);
 document.addEventListener('visibilitychange',playback);
 pause.onclick=()=>{paused=!paused;playback();wake()};
 video.onplay=()=>{if(active&&paused){paused=false;playback()}};
 video.onpause=()=>{if(active&&!document.hidden&&video.readyState>=2&&video.paused&&!paused){paused=true;pause.textContent='Motion on'}};
 video.onloadedmetadata=()=>{if(paused&&clock>0)video.currentTime=clock};
 video.onseeked=()=>{if(paused&&!manual&&video.seekable.length&&video.seekable.end(0)>0){clock=video.currentTime;wake()}};
 function resume(){paused=false;playback();wake()}
 function disturb(){
  if(!manual||stepTime>1.2){angle=velocity=strength=0;stepTime=-1}
  manual=true;resume()
 }
 canvas.onpointerdown=e=>{
  if(!e.isPrimary)return;
  if(id===0)disturb();
  canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,orbit}
 };
 canvas.onpointermove=e=>{
  if(!drag||!e.isPrimary)return;
  if(id===3&&Math.abs(e.clientX-drag.x)<6)return;
  const dx=(e.clientX-drag.x)/Math.min(canvas.clientWidth,660);
  if(id===0)force=clamp(dx*4,-1,1);else orbit=drag.orbit-dx*PI*2;
  wake()
 };
 canvas.onpointerup=e=>{
  if(id===3&&drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
   const bounds=canvas.getBoundingClientRect(),ray=new T.Raycaster();
   ray.setFromCamera({x:2*(e.clientX-bounds.left)/bounds.width-1,y:1-2*(e.clientY-bounds.top)/bounds.height},cam);
   if(ray.ray.intersectPlane(new T.Plane(new V(0,0,1),0),pt)){amr.target(pt.x,pt.y);resume()}

  }
  drag=null;force=0
 };
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null;force=0};
 canvas.onkeydown=e=>{
  const sign=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
  if(!sign)return;
  e.preventDefault();
  if(id===0){if(!e.repeat)disturb();force=sign*.85}
  else if(id===3){amr.target(sign*.91,-.56);resume()}
  else orbit+=sign*.18;
  wake()
 };
 canvas.onblur=canvas.onkeyup=()=>{force=0}
 }catch(e){study.hidden=true;throw e}
}
