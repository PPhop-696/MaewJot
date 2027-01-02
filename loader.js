/* running cat: loading screen until the data arrives; its colour is picked in the gear sheet (per device) */
(function(){
  const W=360,H=291,DUR=[80,80,80,80,40,40,40,40,40,80,80,40,40,40,40,80],TOTAL=DUR.reduce((a,b)=>a+b,0);
  const img=src=>{const i=new Image(); i.src=src; return i;}, base=img('catrun.webp'), mask=img('catrun-mask.webp');
  const COLORS=[['ดำ (ต้นแบบ)',''],['ส้ม','#F2B45A'],['ขาว','#FFFFFF'],['เทา','#9D9B99'],['น้ำตาล','#8A5A3B'],['ชมพู','#F7C1CC']];
  let color=''; try{ color=localStorage.getItem('mjLoadCat')||''; }catch(e){}
  let sheet=null, made=null;
  function strip(){ /* the sprite in the chosen colour, built once per colour */
    if(!base.complete||!base.naturalWidth) return null;
    if(!color) return base;
    if(!mask.complete||!mask.naturalWidth) return null;
    if(made===color) return sheet;
    const tint=document.createElement('canvas'); tint.width=base.naturalWidth; tint.height=base.naturalHeight;
    let c=tint.getContext('2d'); c.drawImage(mask,0,0); c.globalCompositeOperation='source-in'; c.fillStyle=color; c.fillRect(0,0,tint.width,tint.height);
    sheet=document.createElement('canvas'); sheet.width=tint.width; sheet.height=tint.height; c=sheet.getContext('2d'); c.drawImage(base,0,0); c.drawImage(tint,0,0); made=color; return sheet;
  }
  function mount(cv){ /* animates until the canvas leaves the page */
    cv.width=W; cv.height=H; const c=cv.getContext('2d'), still=matchMedia('(prefers-reduced-motion: reduce)').matches; let t0=null;
    requestAnimationFrame(function f(now){
      if(!cv.isConnected) return;
      if(t0===null) t0=now;
      let t=still?0:(now-t0)%TOTAL, i=0; while(t>=DUR[i]){ t-=DUR[i]; i++; }
      const s=strip(); if(s){ c.clearRect(0,0,W,H); c.drawImage(s,(i%4)*W,Math.floor(i/4)*H,W,H,0,0,W,H); }
      requestAnimationFrame(f);
    });
  }
  window.mjCat={COLORS,mount,get:()=>color,set:v=>{ color=v; try{ localStorage.setItem('mjLoadCat',v); }catch(e){} }};

  const d=document.createElement('div'); d.id='mjLoad'; d.setAttribute('role','status');
  d.style.cssText='position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#FEF6EC;color:#3a2a1e;transition:opacity .25s';
  d.innerHTML='<canvas style="width:min(76vw,320px);height:auto" aria-hidden="true"></canvas><b style="font-size:16px">กำลังตามหาน้อง ๆ…</b>';
  document.body.appendChild(d); mount(d.querySelector('canvas'));
  const start=Date.now();
  const timer=setInterval(()=>{
    const age=Date.now()-start, login=document.body.classList.contains('is-login');
    /* at least 1.2s so the cat doesn't just flash; give up after 8s so the app is never stuck behind it */
    if(login||(window.mjReady&&age>1200)||age>8000){ clearInterval(timer); d.style.opacity='0'; d.style.pointerEvents='none'; setTimeout(()=>d.remove(),300); }
  },100);
})();
