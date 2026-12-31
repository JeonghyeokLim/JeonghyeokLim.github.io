// Unitree G1 (29 DoF), from MuJoCo Menagerie. See G1-LICENSE.txt.
// The cyclic joint samples are offline IK solutions, not captured experimental data.
(async () => {
  const panel = document.querySelector('.motion');
  const canvas = panel.querySelector('canvas');
  const story = document.querySelector('.story');
  const hint = panel.querySelector('.hint');
  if (!window.THREE || !window.DecompressionStream) return;
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const [geometry, trajectory] = await Promise.all(['g1.bin','poses.json'].map(s=>fetch('assets/'+s)));
  if (!geometry.ok || !trajectory.ok) return;
  const rig = await new Response(geometry.body.pipeThrough(new DecompressionStream('gzip'))).json();
  const poses = await trajectory.json();
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera();
  camera.up.set(0,0,1);
  const body = new T.Group();
  scene.add(body);
  const alloy = new T.MeshStandardMaterial({color:0xc2cbda, metalness:.32, roughness:.4});
  const carbon = new T.MeshStandardMaterial({color:0x202635, metalness:.2, roughness:.38});
  const visor = new T.MeshStandardMaterial({color:0x141a26, roughness:.19, metalness:.18});
  const links=[];
  for (const link of rig) {
    const node = new T.Group();
    node.position.fromArray(link.pos);
    (links[link.parent]?.node || body).add(node);
    links.push({ node, rest:new T.Quaternion().fromArray(link.q), axis:link.axis && new T.Vector3(...link.axis) });
    for (const [black,vertices,indices] of link.parts) {
      const mesh=new T.BufferGeometry();
      mesh.setAttribute('position',new T.Float32BufferAttribute(vertices.map(v=>v/20000),3));
      mesh.setIndex(indices);
      mesh.computeVertexNormals();
      node.add(new T.Mesh(mesh,black?(link.name==='torso_link'?visor:carbon):alloy));
    }
  }
  scene.add(new T.HemisphereLight(0xf4f8ff,0xb1bdd3,1.22));
  function sun(x,y,z,color,intensity) {
    const light=new T.DirectionalLight(color,intensity);
    light.position.set(x,y,z);
    scene.add(light);
  }
  sun(2,-4,5,0xfff7ed,2.4);
  sun(-3,2,2,0xffffff,3.5);
  sun(2,1,0,0x74aeff,1.3);
  const sheet = new T.Group();
  scene.add(sheet);
  const box = new T.BoxGeometry(.037,.73,1.37);
  const pane = new T.MeshPhysicalMaterial({color:0x559bff,transparent:true,opacity:.18,roughness:.24,depthWrite:false});
  sheet.add(new T.Mesh(box,pane));
  sheet.add(new T.LineSegments(new T.EdgesGeometry(box),new T.LineBasicMaterial({color:0x5090e6,transparent:true,opacity:.8})));
  const ticks=[];
  for(let k=0;k<33;k++) {
    const z=k*.04-.64;
    ticks.push(.019,.366,z,.019,.366-(k%4===0?.082:.032),z);
  }
  const marks=new T.BufferGeometry();
  marks.setAttribute('position',new T.Float32BufferAttribute(ticks,3));
  sheet.add(new T.LineSegments(marks,new T.LineBasicMaterial({color:0x3775d2})));
  const grid=new T.GridHelper(8,40,0x7493b8,0x7493b8);
  grid.rotation.x=Math.PI/2;
  grid.material.transparent=true;
  grid.material.opacity=.23;
  scene.add(grid);
  // Soft contact shadows follow the actual ankle frames.
  const texture=document.createElement('canvas');
  texture.width=texture.height=128;
  const c=texture.getContext('2d');
  const radial=c.createRadialGradient(64,64,0,64,64,64);
  radial.addColorStop(0,'rgba(10,22,49,.65)');
  radial.addColorStop(1,'rgba(10,22,49,0)');
  c.fillStyle=radial;
  c.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(texture);
  function shadow(w,h) {
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));
    scene.add(mesh);
    return mesh;
  }
  const feet=[shadow(.38,.18),shadow(.38,.18)];
  const shade=shadow(1.16,.84), base=shadow(.16,1.03);
  shade.material.opacity=.4;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const turn=new T.Quaternion();
  const temp=new T.Vector3();
  const center=new T.Vector3();
  const measure=()=>clamp((68-story.getBoundingClientRect().top)/Math.max(1,story.offsetHeight-panel.offsetHeight));
  let progress=measure(), target=progress, running=false, raf=0, last=0;
  function draw(p) {
    const distance=p*1.44;
    const phase=((.04+3*clamp(p))%1)*(poses.length-1);
    const i=Math.min(poses.length-2,Math.floor(phase)), f=phase-i;
    const sample=k=>poses[i][k]*(1-f)+poses[i+1][k]*f;
    body.position.set(distance,sample(0),sample(1));
    body.rotation.y=sample(2);
    links[0].node.position.set(0,0,0);
    links.forEach(({node,rest,axis},j)=>{
      if(axis) node.quaternion.copy(rest).multiply(turn.setFromAxisAngle(axis,sample(j+2)));
    });
    feet.forEach((mesh,j)=>{
      links[6+j*6].node.getWorldPosition(temp);
      mesh.position.set(temp.x+.035,temp.y,.003);
      mesh.material.opacity=clamp(1-(temp.z-.03545)*10);
    });
    shade.position.set(distance,0,.001);
    sheet.position.set(distance+.52017,0,.687);
    base.position.set(sheet.position.x,0,.002);
    // Dolly with the wall, retaining world-space foot contact and a stationary floor.
    const angle=.47-.33*Math.sin(p*Math.PI);
    center.set(distance+.235-.25*p,0,.65);
    camera.position.set(center.x+4*Math.sin(angle),-4*Math.cos(angle),1.47);
    camera.lookAt(center);
    renderer.render(scene,camera);
  }
  function tick(now) {
    raf=0;
    const dt=Math.max(0,Math.min(.06,(now-last)/1000));
    last=now;
    const delta=target-progress;
    progress+=Math.sign(delta)*Math.min(Math.abs(delta)*(1-Math.exp(-dt*13)),dt*.39);
    if(Math.abs(target-progress)<.00008) progress=target;
    draw(progress);
    if(progress!==target) raf=requestAnimationFrame(tick);
  }
  function update() {
    target=measure();
    if (!running || reduced.matches || document.hidden) {
      cancelAnimationFrame(raf);
      raf=0;
      progress=target;
      return;
    }
    if(!raf) {last=performance.now();raf=requestAnimationFrame(tick)}
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    const half=Math.max(.79,.79*h/w);
    Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half,near:.1,far:12});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
    hint.hidden=reduced.matches;
    update();
    draw(reduced.matches?0:progress);
    panel.querySelector('img').hidden=true;
  }
  resize();
  new ResizeObserver(resize).observe(panel.querySelector('.stage'));
  new IntersectionObserver(([entry])=>{running=entry.isIntersecting;update()}).observe(panel);
  addEventListener('scroll',update,{passive:true});
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',resize);
  canvas.addEventListener('webglcontextlost',()=>{panel.querySelector('img').hidden=false;canvas.hidden=true});
})().catch(error=>console.warn('Using the static G1 view.',error));
