// Decorative star layer for the existing midnight sky.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const control = document.createElement('button');
  control.type='button';
  control.className='sky-control';
  const css = document.createElement('style');
  css.textContent = `
    body:before{z-index:0}
    body:after,.ambient{z-index:1}
    body>.topbar,body>main,body>.footer{position:relative;z-index:3}
    .sky-control{font:500 12px "DM Sans",sans-serif;border:1px solid #8acfff59;background:#10152cc9;border-radius:22px;padding:9px 13px;color:#c5f6ff;cursor:pointer;vertical-align:middle;margin-left:14px}
    .sky-control:before{content:'✦';margin-right:6px;color:#96ffe3}
    .sky-control[aria-pressed=false]:before{color:#adb4cb}
    .sky-control:hover{background:#29234c}
    html[data-sky=off] .ambient,html[data-sky=off] .hero-orbit{animation:none}
    html[data-sky=on] .ambient-one{animation:sky 19s ease-in-out infinite alternate}
    html[data-sky=on] .ambient-two{animation:haze 14s ease-in-out infinite alternate}
    html[data-sky=on] .orbit-a{animation:orbit 46s linear infinite}
    html[data-sky=on] .orbit-b{animation:orbit 32s linear infinite reverse}
    @media(max-width:380px){.sky-control{margin-left:6px;padding:8px;font-size:11px}}
  `;
  document.head.append(css);
  document.querySelector('.scroll-cue')?.after(control);
  let choice;
  try { choice=localStorage.getItem('sky-motion'); } catch {}
  let moving;
  function motion() {
    moving=choice==='on'||(choice!=='off'&&!reduced.matches);
    root.dataset.sky=moving?'on':'off';
    control.setAttribute('aria-pressed',String(moving));
    control.textContent=moving?'Live sky on':'Live sky off';
    control.title=moving?'Pause the stars and background':'Animate the stars and background';
  }
  motion();
  control.addEventListener('click',()=>{
    choice=moving?'off':'on';
    try { localStorage.setItem('sky-motion',choice); } catch {}
    motion();
    if(ctx) restart();
  });
  const sky = document.createElement('canvas');
  sky.setAttribute('aria-hidden', 'true');
  sky.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
  const ctx = sky.getContext('2d');
  if (!ctx) return;
  document.body.prepend(sky);

  const random = (a,b) => a + Math.random() * (b-a);
  const palette = ['#ccedff','#ffffff','#e2d4ff','#a2eeff'];
  let w,h,stars=[],frame,last=0,next=0,meteor=null;
  function resize() {
    w = sky.clientWidth;
    h = sky.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3600000 / Math.max(w*h,1)));
    sky.width = Math.round(w*ratio);
    sky.height = Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    stars = Array.from({length:Math.min(155,Math.max(44,Math.round(w*h/8500)))},(_,i)=>({
      x:random(0,w),y:random(0,h),size:random(.65,1.55),phase:random(0,6.283),
      speed:random(.85,2.35),color:palette[i%4],spark:i%10===0
    }));
    restart();
  }
  function shoot(t) {
    const dir = Math.random()<.5 ? -1 : 1;
    const distance = Math.min(w*random(.42,.68),740);
    const drop = Math.min(h*random(.2,.42),distance*.66);
    const start = random(.02,.24);
    meteor = {start:t, duration:random(920,1380), x:w*(dir===1?start:1-start),
      y:random(.06,.26)*h, dx:dir*distance,dy:drop,angle:Math.atan2(drop,dir*distance)};
    next = t + random(9000,23000);
  }
  function draw(t) {
    ctx.clearRect(0,0,w,h);
    for (const s of stars) {
      const pulse = (.5+.5*Math.sin(t*.001*s.speed+s.phase))**2;
      const r = s.size*(.7+.45*pulse);
      ctx.globalAlpha = .32+.68*pulse;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x,s.y,r,0,Math.PI*2);
      ctx.fill();
      if (s.spark && pulse>.24) {
        ctx.globalAlpha = (pulse-.24)*.82;
        ctx.save();
        ctx.translate(s.x,s.y);
        ctx.beginPath();
        for (let i=0;i<4;i++) {
          ctx.moveTo(0,0);
          ctx.lineTo(-1,0);
          ctx.lineTo(0,6*pulse);
          ctx.lineTo(1,0);
          ctx.rotate(Math.PI/2);
        }
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    if (t>=next && moving) shoot(t);
    if (!meteor) return;
    const m = meteor, p = (t-m.start)/m.duration;
    if (p>=1) {meteor=null;return;}
    ctx.save();
    ctx.translate(m.x+p*m.dx,m.y+p*m.dy);
    ctx.rotate(m.angle);
    ctx.globalAlpha = Math.min(1,p*5,(1-p)*3);
    const len = Math.min(220,w*.28)*Math.min(1,p*4);
    const tail = ctx.createLinearGradient(-len,0,0,0);
    tail.addColorStop(0,'#9578ff00');
    tail.addColorStop(.68,'#99cdff9a');
    tail.addColorStop(1,'#f2ffff');
    ctx.fillStyle=tail;
    ctx.shadowColor='#8fbdff';
    ctx.shadowBlur=7;
    ctx.beginPath();
    ctx.moveTo(-len,0);ctx.lineTo(0,-1.5);ctx.lineTo(0,1.5);ctx.fill();
    ctx.fillStyle='#fff';
    ctx.beginPath();ctx.arc(0,0,2.3,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  function tick(t) {
    if (t-last >= (meteor ? 15 : 40)) {draw(t);last=t;}
    frame=requestAnimationFrame(tick);
  }
  function restart() {
    cancelAnimationFrame(frame);
    meteor=null;
    if (document.hidden) return;
    last=performance.now();
    next=last+random(2000,5200);
    draw(last);
    if (moving) frame=requestAnimationFrame(tick);
  }
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',restart);
  const changeMotion = () => {motion();restart();};
  if (reduced.addEventListener) reduced.addEventListener('change', changeMotion);
  else reduced.addListener(changeMotion);
  resize();
})();
