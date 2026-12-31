// Unitree G1 (29 DoF), from MuJoCo Menagerie. See G1-LICENSE.txt.
// The cyclic joint samples are offline IK solutions, not captured experimental data.
(async () => {
  const panel = document.querySelector('.traveller');
  const canvas = panel.querySelector('canvas');
  const story = document.querySelector('.story');
  const frame = story.querySelector('.sequence');
  const cover = story.querySelector('.cover');
  const profile = story.querySelector('.biography');
  const about = document.querySelector('.site-nav a[href="#about"]');
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      document.querySelectorAll('.site-nav a.active').forEach(a=>a.classList.remove('active'));
    }
    about?.classList.toggle('active',entry.isIntersecting);
  }, {rootMargin:'-35% -40% -55% -40%'}).observe(profile);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.max(0, Math.min(1,x));
  let rigDraw, rigResize, width, span, lead, trail, header, raf=0;
  function position() {
    raf=0;
    if (reduced.matches) return;
    // Both the HTML edge and the hands move in the same screen-space coordinate system.
    const y = Math.max(0,header-story.getBoundingClientRect().top);
    const progress = clamp((y-lead)/span);
    const dx = width * progress;
    const lift = Math.min(y,lead);
    const shift = 'translate3d('+dx+'px,'+(-lift)+'px,0)';
    cover.style.transform=shift;
    panel.style.transform=shift;
    const dy = Math.min(trail,Math.max(0,y-lead-span));
    profile.style.transform='translate3d('+(dx-width)+'px,'+(-dy)+'px,0)';
    cover.inert = progress>.58;
    profile.inert = progress<.58;
    if (rigDraw && progress<1 && !canvas.hidden) rigDraw(dx);
  }
  function layout() {
    story.classList.toggle('pinned',!reduced.matches);
    if(reduced.matches) {
      story.style.height='';
      story.style.setProperty('--destination',cover.offsetHeight+'px');
      for(const el of [cover,panel,profile]) {el.style.transform='';el.inert=false}
      return;
    }
    header = parseFloat(getComputedStyle(frame).top);
    width=frame.clientWidth;
    // Let tall content scroll to its last line before moving the whole page sideways.
    lead=Math.max(0,cover.offsetHeight-frame.clientHeight);
    trail=Math.max(0,profile.offsetHeight-frame.clientHeight);
    span=Math.round(Math.max(0.93*frame.clientHeight,.84*width));
    story.style.height=(frame.clientHeight+lead+span+trail)+'px';
    story.style.setProperty('--destination',(lead+span)+'px');
    rigResize?.();
    position();
  }
  function request() { if(!raf) raf=requestAnimationFrame(position) }
  addEventListener('scroll',request,{passive:true});
  addEventListener('resize',layout);
  reduced.addEventListener('change',layout);
  const observer = new ResizeObserver(layout);
  [cover,profile,frame].forEach(el=>observer.observe(el));
  layout();
  if (location.hash==='#about') document.getElementById('about').scrollIntoView({behavior:'instant'});
  if (!window.THREE || !window.DecompressionStream) throw Error('3D unavailable');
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
    node.name=link.name;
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
  const shade=shadow(1.16,.84);
  shade.material.opacity=.4;
  const turn=new T.Quaternion();
  const temp=new T.Vector3();
  let scale, previous=-1;
  rigDraw = dx => {
    if(dx===previous) return;
    previous=dx;
    // Each full stride advances 0.48 m. In stance the sole stays planted on screen.
    const phase=((.04+dx/(.48*scale))%1)*(poses.length-1);
    const i=Math.min(poses.length-2,Math.floor(phase)), f=phase-i;
    const sample=k=>poses[i][k]*(1-f)+poses[i+1][k]*f;
    body.position.set(0,sample(0),sample(1));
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
    shade.position.set(0,0,.001);
    renderer.render(scene,camera);
  };
  rigResize=()=>{
    const w=panel.clientWidth,h=panel.clientHeight;
    if (!w || !h) return;
    previous=-1;
    scale=w/1.03;
    // Orthographic profile: the mesh's contact plane is the rightmost canvas pixel.
    camera.position.set(0,-4,1.01);
    camera.lookAt(0,0,.61);
    Object.assign(camera,{left:.50165-w/scale,right:.50165,top:h/(2*scale),bottom:-h/(2*scale),near:.1,far:12});
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  };
  canvas.addEventListener('webglcontextlost',()=>{canvas.hidden=true;panel.classList.remove('ready')});
  layout();
  panel.classList.add('ready');
  const study=document.querySelector('.study');
  if (!study) return;
  // Defer the demos and trajectories until the bibliography approaches the viewport.
  const near = new IntersectionObserver(entries=>{
    if (!entries[0].isIntersecting) return;
    near.disconnect();
    import('./study.js?v=7').then(m=>m.start({study,body,links,tex,reduced})).catch(e=>{study.hidden=true;console.warn(e)});
  },{rootMargin:'600px'});
  near.observe(study);
  study.hidden=false;
  if(location.hash.match(/^#(papers|projects|contact|[a-z]+-paper)$/)) document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'});
})().catch(error=>console.warn('Using the static G1 silhouette.',error));
