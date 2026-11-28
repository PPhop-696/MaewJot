// Cat renderer: fur colour, eye colours, ear style, brush strokes. Coordinates in 760x1000 space.
(function(){
const W=760,H=1000,CUT=214,LW=24,INK='#111';
const mir=d=>d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g,(m,x,y)=>(770-x)+','+y);
const DOME='M132,214 C126,128 232,100 385,100 C538,100 644,128 638,214';
const P={ // left-side ear parts: [stroke, fill]
  pointy:['M132,214 C126,140 140,78 163,52 Q182,30 206,46 L314,110',
          'M132,214 C126,140 140,78 163,52 Q182,30 206,46 L314,110 L314,170 L140,236 Z'],
  fold:  ['M362,100 C300,40 190,26 130,58 C82,84 76,170 104,200 C128,226 172,206 196,150',
          'M362,100 C300,40 190,26 130,58 C82,84 76,170 104,200 C128,226 172,206 196,150 L250,128 Z'],
  fluff: ['M132,214 L90,204 L122,178 L82,158 L124,138 L90,110 L136,100 L116,66 L160,62 Q180,26 208,46 L314,110',
          'M132,214 L90,204 L122,178 L82,158 L124,138 L90,110 L136,100 L116,66 L160,62 Q180,26 208,46 L314,110 L314,170 L140,236 Z']
};
const EARS=[
  {id:'orig',name:'ปกติ'},
  {id:'foldR',name:'พับขวา',l:'pointy',r:'fold'},
  {id:'foldL',name:'พับซ้าย',l:'fold',r:'pointy'},
  {id:'fluff',name:'ขนฟู',l:'fluff',r:'fluff'},
  {id:'fold2',name:'พับสองข้าง',l:'fold',r:'fold'}
];
const IMG={};
const ready=Promise.all(['line','fur','eyeL','eyeR','lie_line','lie_fur'].map(n=>new Promise(r=>{const i=new Image();i.onload=()=>{IMG[n]=i;r()};i.src=(window.CATKIT_BASE||'')+n+'.png';})));
const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return [c,c.getContext('2d')];};
function earParts(ear){const e=EARS.find(x=>x.id===ear)||EARS[0]; if(!e.l) return null;
  return [[P[e.l][0],P[e.l][1]],[mir(P[e.r][0]),mir(P[e.r][1])]];}
function furMask(ear){const [c,x]=mk(); x.drawImage(IMG.fur,0,0,W,H); const parts=earParts(ear);
  if(parts){ x.clearRect(0,0,W,CUT); x.fillStyle='#fff'; x.fill(new Path2D(DOME+' L638,240 L132,240 Z')); parts.forEach(p=>x.fill(new Path2D(p[1]))); }
  return c;}
function lines(ear){const [c,x]=mk(); x.drawImage(IMG.line,0,0,W,H); const parts=earParts(ear); if(!parts) return c;
  x.clearRect(0,0,W,CUT);
  const [v,vx]=mk(); vx.lineWidth=LW; vx.lineCap='round'; vx.lineJoin='round'; vx.strokeStyle=INK;
  vx.stroke(new Path2D(DOME));
  parts.forEach(p=>{ vx.globalCompositeOperation='destination-out'; vx.fill(new Path2D(p[1])); vx.globalCompositeOperation='source-over'; vx.stroke(new Path2D(p[0])); });
  x.drawImage(v,0,0); return c;}
function tint(src,col){const [c,x]=mk(); x.drawImage(src,0,0,W,H); x.globalCompositeOperation='source-in'; x.fillStyle=col; x.fillRect(0,0,W,H); return c;}
function render(cv,cat){ // cat: {fur, eyeL, eyeR, ear, strokes:[{c,w,erase,p:[[x,y]]}]}
  const x=cv.getContext('2d'); cv.width=W; cv.height=H; x.clearRect(0,0,W,H);
  const fm=furMask(cat.ear); x.drawImage(tint(fm,cat.fur),0,0);
  if(cat.strokes&&cat.strokes.length){ const [b,bc]=mk(); bc.lineCap='round'; bc.lineJoin='round';
    cat.strokes.forEach(s=>{ bc.globalCompositeOperation=s.erase?'destination-out':'source-over'; bc.strokeStyle=s.c; bc.lineWidth=s.w; bc.beginPath(); s.p.forEach((q,i)=>i?bc.lineTo(q[0],q[1]):bc.moveTo(q[0],q[1])); if(s.p.length===1) bc.lineTo(s.p[0][0]+.1,s.p[0][1]); bc.stroke(); });
    bc.globalCompositeOperation='destination-in'; bc.drawImage(fm,0,0); x.drawImage(b,0,0); }
  x.drawImage(tint(IMG.eyeL,cat.eyeL),0,0); x.drawImage(tint(IMG.eyeR,cat.eyeR),0,0);
  x.drawImage(lines(cat.ear),0,0);
}
const CROP=[40,28,686,920]; // x,y,w,h of the cat inside the 760x1000 canvas
function sprite(cat){const [c]=mk(); render(c,cat); const o=document.createElement('canvas'); o.width=CROP[2]/2; o.height=CROP[3]/2; o.getContext('2d').drawImage(c,CROP[0],CROP[1],CROP[2],CROP[3],0,0,o.width,o.height); return o.toDataURL();}
function head(cat){const [c]=mk(); render(c,cat); const o=document.createElement('canvas'); o.width=180; o.height=110; o.getContext('2d').drawImage(c,70,20,620,380,0,0,180,110); return o.toDataURL();}
function lie(cat){const w=756,h=488,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
  const t=document.createElement('canvas');t.width=w;t.height=h;const tx=t.getContext('2d');tx.drawImage(IMG.lie_fur,0,0);tx.globalCompositeOperation='source-in';tx.fillStyle=cat.fur;tx.fillRect(0,0,w,h);
  x.drawImage(t,0,0);
  if(cat.strokes&&cat.strokes.length){ // carry painted patterns over: head part -> lying head, body part -> lying back
    const HD=[60,710,40,560, 72,570,50,425], BD=[60,700,560,930, 500,708,215,432];
    const map=(q,M)=>[M[4]+(q[0]-M[0])/(M[1]-M[0])*(M[5]-M[4]), M[6]+(q[1]-M[2])/(M[3]-M[2])*(M[7]-M[6])];
    const b=document.createElement('canvas');b.width=w;b.height=h;const bc=b.getContext('2d');bc.lineCap='round';bc.lineJoin='round';
    cat.strokes.forEach(st=>{ bc.globalCompositeOperation=st.erase?'destination-out':'source-over'; bc.strokeStyle=st.c;
      let seg=[],reg=null; const flush=()=>{ if(!seg.length) return; const M=reg==='h'?HD:BD; bc.lineWidth=st.w*(reg==='h'?.77:.5); bc.beginPath();
        seg.forEach((q,i)=>{const m=map(q,M); i?bc.lineTo(m[0],m[1]):bc.moveTo(m[0],m[1]);}); if(seg.length===1){const m=map(seg[0],M); bc.lineTo(m[0]+.1,m[1]);} bc.stroke(); seg=[]; };
      st.p.forEach(q=>{const r=q[1]<560?'h':'b'; if(r!==reg){flush(); reg=r;} seg.push(q);}); flush(); });
    bc.globalCompositeOperation='destination-in'; bc.drawImage(IMG.lie_fur,0,0); x.drawImage(b,0,0); }
  x.drawImage(IMG.lie_line,0,0);
  const o=document.createElement('canvas');o.width=w/2;o.height=h/2;o.getContext('2d').drawImage(c,0,0,o.width,o.height);return o.toDataURL();}
function face(cat,size,zoom){size=size||160; zoom=zoom||1; const [c]=mk(); render(c,cat); const o=document.createElement('canvas'); o.width=o.height=size; const x=o.getContext('2d');
  // zoom 1: whole head with ears; >1 crops in around the face (centre ~385,330)
  const sw=690/zoom, sh=600/zoom, sx=385-sw/2, sy=zoom>1?40:14, k=size/sw; x.drawImage(c,sx,sy,sw,sh,0,(size-sh*k)/2+size*.04,size,sh*k); return o.toDataURL();}
window.CatKit={W,H,EARS,ready,render,sprite,head,lie,face,CROP};
})();
