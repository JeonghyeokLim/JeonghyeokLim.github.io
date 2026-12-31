// Procedural side view. Feet follow a stance/swing path; knees use two-link IK.
(() => {
  const panel = document.querySelector('.motion');
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const play = panel.querySelector('button');
  const seek = panel.querySelector('input');
  const readout = panel.querySelector('output');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  let phase = .06, playing = !reduced.matches, visible = false, frame, last;
  function line(a,b,w,color) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function dot(p,r,color) {
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(...p,r,0,tau);
    ctx.fill();
  }
  function draw() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const ink = dark ? '#e1efff' : '#102744';
    const accent = dark ? '#65cdff' : '#1462da';
    const shell = dark ? '#253c60' : '#f5fbff';
    const far = dark ? '#7299cb' : '#6686a9';
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,480,336);
    ctx.lineCap='round';
    ctx.globalAlpha=.12;
    for(let x=20;x<480;x+=20) for(let y=22;y<302;y+=20) dot([x,y],.85,ink);
    line([0,302],[480,302],1,ink);
    for(let i=0;i<=24;i++){
      const x=i*20-((phase*160)%20);
      line([x,305],[x-5,311],1,ink);
    }
    function pose(x,t,opacity) {
      ctx.globalAlpha=opacity;
      const y=166+4*Math.cos(tau*(2*t-.1));
      const hip=[x,y], shoulder=[x+8,y-78];
      function joint(p,r,c) {
        dot(p,r,c); dot(p,r*.65,shell); dot(p,r*.38,accent);
      }
      function limb(a,b,w,c) {
        line(a,b,w,c); line(a,b,w*.65,shell);
        line(a,b,w*.22,c);
      }
      function leg(u,c) {
        const swing=Math.max(0,(u-.6)/.4);
        const lift=Math.sin(Math.PI*swing);
        const ankle=[x+48-160*u+160*(3*swing**2-2*swing**3),290-30*lift*lift];
        const dx=ankle[0]-x,dy=ankle[1]-y;
        const h=Math.sqrt(Math.max(0,69**2/(dx*dx+dy*dy)-.25));
        const knee=[x+dx*.5+h*dy,y+dy*.5-h*dx];
        limb(hip,knee,24,c); limb(knee,ankle,17,c);
        joint(knee,12,c);
        ctx.save();
        ctx.translate(...ankle); ctx.rotate(.48*lift*lift*(1-swing));
        line([-8,6],[22,6],12,c);
        line([5,4],[18,4],3,accent);
        ctx.restore();
        joint(ankle,8,c);
      }
      function arm(sign,c) {
        const angle=sign*.60*Math.cos(tau*(t-.06))-.1;
        const elbow=[shoulder[0]+49*Math.sin(angle),shoulder[1]+49*Math.cos(angle)];
        const hand=[elbow[0]+47*Math.sin(angle+.74),elbow[1]+47*Math.cos(angle+.74)];
        limb(shoulder,elbow,17,c); limb(elbow,hand,14,c);
        joint(elbow,9,c); dot(hand,10,c);
      }
      arm(1,far); leg((t+.5)%1,far);
      line(hip,shoulder,30,ink);
      line([x+3,y-34],shoulder,42,accent);
      line([x+7,y-66],[x+11,y-101],16,ink);
      line([x+11,y-110],[x+18,y-110],33,ink);
      line([x+19,y-111],[x+32,y-111],7,accent);
      line([x+21,y-111],[x+31,y-111],2,shell);
      joint([x+7,y-109],7,ink);
      leg(t,ink); joint(hip,16,ink);
      arm(-1,ink); joint(shoulder,15,ink);
    }
    for(let i=3;i>=0;i--) pose(326-71*i,(phase+1-i*.14)%1,[1,.22,.12,.055][i]);
    ctx.globalAlpha=1;
    seek.value=Math.round(phase*1000);
    readout.value=Math.round(phase*100)+'%';
  }
  function tick(now) {
    phase=(phase+Math.min(now-last,65)/1800)%1;
    last=now;
    draw();
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    play.textContent=playing?'Pause':'Play';
    draw();
    if(visible && playing && !document.hidden) {
      last=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  play.onclick=()=>{ playing=!playing; sync(); };
  seek.oninput=()=>{ playing=false; phase=Number(seek.value)/1000; sync(); };
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()});
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  panel.hidden=false;
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(panel);
  sync();
})();
