/* Cat condo on the pets page + cat look editor in the pet form. Needs catkit.js (window.CatKit). */
(function(){
const K=window.CatKit, B='condo/';
const FUR=['#FBF6F2','#F3DDB4','#F2A54A','#C98A4B','#8A5E4A','#4A3328','#2E2928','#8E888A','#B8B8C0','#7E8496','#F7C1C8','#C9A0E8','#9AD0C8','#FFE58A'];
const EYE=['#FADD7C','#F2B640','#9AD77A','#7FC8C0','#A9D0F5','#6E9BE0','#D99A5B','#FFFFFF'];
const BR=['#2E2928','#FBF6F2','#F2A54A','#8A5E4A','#8E888A','#F59AB0','#E8524F','#F3DDB4'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=s=>{let h=0;for(const c of String(s)) h=(h*31+c.charCodeAt(0))|0;return Math.abs(h);};
function defLook(p){const f=[FUR[2],FUR[0],FUR[6],FUR[1],FUR[7],FUR[4],FUR[8]][hash(p&&p.id)%7]; return {fur:f,eyeL:'#FADD7C',eyeR:'#FADD7C',ear:'orig',strokes:[]};}
/* Firestore can't store arrays inside arrays, so brush strokes are saved as a JSON string; older records may still hold arrays */
const parseStrokes=v=>{ if(Array.isArray(v)) return v; if(typeof v==='string'&&v){ try{ const a=JSON.parse(v); return Array.isArray(a)?a:[]; }catch(e){} } return []; };
function lookOf(p){const l=p&&p.look; if(!(l&&l.fur)) return defLook(p); const o=Object.assign(defLook(p),l); o.strokes=parseStrokes(l.strokes); return o;}
const isCat=p=>!!p; // every pet gets a seat in the condo (drawn as a cat), whatever its species

/* ---------- sprites (cached) ---------- */
let ok=false; const C={};
K.ready.then(()=>{ok=true; if(window.PD&&PD.render) PD.render(); else if(dockPets) dock(dockPets);});
function spr(p){const l=lookOf(p), k=JSON.stringify(l); if(!C[k]) C[k]={s:K.sprite(l),l:K.lie(l)}; return C[k];}

/* ---------- condo ---------- */
const PIECE={top:[800,366],band:[800,365],base:[800,518]};
const CW=140, S_BASE=[['base',316,314,CW],['base',690,420,Math.round(CW*1.65),'lie']], S_BAND=[['band',541,284,CW],['band',120,164,CW]], S_TOP=[['top',294,274,CW]];
const seed=Math.random();
function condoHTML(pets){
  const cats=pets.filter(isCat); if(!cats.length||!ok) return '';
  const order=cats.map(p=>p).sort((a,b)=>hash(a.id+seed)-hash(b.id+seed)); // new random seating every visit
  const n=order.length, bands=Math.max(0,Math.ceil((n-3)/2));
  const slots=[...S_BASE]; for(let b=0;b<bands;b++) S_BAND.forEach(s=>slots.push([...s,b])); slots.push(...S_TOP);
  const pieces=[['top','top.webp',-1]]; for(let b=bands-1;b>=0;b--) pieces.push(['band',b===0?'bandS.webp':'band'+(b%4||'')+'.webp',b]); pieces.push(['base',bands?'base.webp':'baseN.webp',-1]);
  const at={}; order.forEach((p,i)=>{let s=slots[i]; if(!s) return; if(s[0]==='band'&&s[4]%2) s=[s[0],751-s[1],s[2],s[3],s[4]]; const key=s[0]+(s[0]==='band'?s[4]:''); (at[key]=at[key]||[]).push([s,p]);});
  return '<div class="cdo" aria-label="คอนโดแมว">'+pieces.map(([k,src,b])=>{const [pw,ph]=PIECE[k], key=k+(k==='band'?b:'');
    return '<div class="cdo-p"><img class="cdo-bg" alt="" src="'+B+src+'">'+(at[key]||[]).map(([s,p])=>{const im=spr(p);
      return '<button type="button" class="cdo-cat" data-cdo="'+esc(p.id)+'" style="left:'+(s[1]/pw*100)+'%;top:'+(s[2]/ph*100)+'%;width:'+(s[3]/pw*100)+'%" aria-label="'+esc(p.name)+'"><img alt="" src="'+(s[4]==='lie'?im.l:im.s)+'"><span class="cdo-tag">'+esc(p.name)+'</span></button>';}).join('')+'</div>';}).join('')+'</div>';
}
document.addEventListener('click',e=>{const c=e.target.closest('.cdo-cat'); if(!c) return; e.stopPropagation(); const on=!c.classList.contains('on'); document.querySelectorAll('.cdo-cat.on').forEach(x=>x.classList.remove('on')); if(on) c.classList.add('on');},true);

/* ---------- look editor (inside the pet form) ---------- */
let ed=null, tab='fur', eyeSide='both', tool='brush', bcol=BR[0], bsize=30, cur=null, root=null;
function editorHTML(p,show){
  ed=JSON.parse(JSON.stringify(lookOf(p))); tab='fur'; eyeSide='both'; tool='brush';
  return '<div class="lk" id="lk"'+(show?'':' hidden')+'><div class="flabel">หน้าตาในคอนโดแมว</div><div class="lk-box"><div class="lk-stage" id="lkStage"><canvas id="lkCv" aria-label="ตัวอย่างหน้าตาแมว"></canvas></div>'+
   '<div class="lk-tabs" role="tablist">'+[['fur','สีขน'],['eye','สีตา'],['ear','หู'],['draw','วาดลาย']].map(t=>'<button type="button" data-lkt="'+t[0]+'" aria-selected="'+(t[0]===tab)+'">'+t[1]+'</button>').join('')+'</div><div class="lk-panel" id="lkPanel"></div></div></div>';
}
const draw=()=>{const c=document.getElementById('lkCv'); if(c&&ok) K.render(c,ed);};
function sw(list,isOn,pick,custom){return '<div class="lk-sw">'+list.map(c=>'<button type="button" data-lkc="'+c+'" style="background:'+c+'" aria-label="สี '+c+'" aria-pressed="'+isOn(c)+'"></button>').join('')+'<input type="color" data-lkcustom value="'+custom+'" aria-label="เลือกสีเอง"></div>';}
let pick=null;
function panel(){const p=document.getElementById('lkPanel'); if(!p) return; let h='';
  document.querySelectorAll('[data-lkt]').forEach(b=>b.setAttribute('aria-selected',b.dataset.lkt===tab));
  if(tab==='fur'){ pick=c=>{ed.fur=c;}; h=sw(FUR,c=>ed.fur===c,null,ed.fur); }
  if(tab==='eye'){ const c0=eyeSide==='R'?ed.eyeR:ed.eyeL; pick=c=>{ if(eyeSide!=='R') ed.eyeL=c; if(eyeSide!=='L') ed.eyeR=c; };
    h='<div class="lk-tools">'+[['both','ทั้งสองข้าง'],['L','ตาซ้าย'],['R','ตาขวา']].map(s=>'<button type="button" data-lkside="'+s[0]+'" aria-pressed="'+(eyeSide===s[0])+'">'+s[1]+'</button>').join('')+'</div>'+sw(EYE,c=>c0===c,null,c0); }
  if(tab==='ear'){ h='<div class="lk-ears">'+(ok?K.EARS.map(e=>'<button type="button" data-lkear="'+e.id+'" aria-pressed="'+(ed.ear===e.id)+'"><img alt="" src="'+K.head(Object.assign({},ed,{ear:e.id}))+'">'+e.name+'</button>').join(''):'')+'</div>'; }
  if(tab==='draw'){ pick=c=>{bcol=c; tool='brush';};
    h='<div class="lk-tools"><button type="button" data-lktool="brush" aria-pressed="'+(tool==='brush')+'">🖌️ พู่กัน</button><button type="button" data-lktool="erase" aria-pressed="'+(tool==='erase')+'">🧽 ยางลบ</button><button type="button" data-lkdo="undo">↶ ย้อน</button><button type="button" data-lkdo="clear">ล้างลาย</button></div>'+
      sw(BR,c=>bcol===c&&tool==='brush',null,bcol)+'<div class="lk-size">ขนาดพู่กัน <input type="range" id="lkSize" min="8" max="120" value="'+bsize+'" aria-label="ขนาดพู่กัน"></div><p class="lk-hint">ลากนิ้วบนรูปแมวด้านบนเพื่อวาดลาย ลายติดเฉพาะบนตัวแมว</p>'; }
  p.innerHTML=h;
}
function mount(){
  root=document.getElementById('lk'); if(!root) return;
  const go=()=>{draw(); panel();}; ok?go():K.ready.then(go);
  root.addEventListener('click',e=>{
    const t=e.target.closest('button'); if(!t||!root.contains(t)) return;
    if(t.dataset.lkt){tab=t.dataset.lkt; panel();}
    else if(t.dataset.lkc){pick&&pick(t.dataset.lkc); draw(); panel();}
    else if(t.dataset.lkside){eyeSide=t.dataset.lkside; panel();}
    else if(t.dataset.lkear){ed.ear=t.dataset.lkear; draw(); panel();}
    else if(t.dataset.lktool){tool=t.dataset.lktool; panel();}
    else if(t.dataset.lkdo==='undo'){ed.strokes.pop(); draw();}
    else if(t.dataset.lkdo==='clear'){ed.strokes=[]; draw();}
  });
  root.addEventListener('input',e=>{ if(e.target.matches('[data-lkcustom]')){pick&&pick(e.target.value); draw();} if(e.target.id==='lkSize') bsize=+e.target.value; });
  root.addEventListener('change',e=>{ if(e.target.matches('[data-lkcustom]')) panel(); });
  const st=document.getElementById('lkStage'), cv=document.getElementById('lkCv');
  const pt=e=>{const r=cv.getBoundingClientRect(); return [Math.round((e.clientX-r.left)/r.width*K.W),Math.round((e.clientY-r.top)/r.height*K.H)];};
  st.addEventListener('pointerdown',e=>{ if(!ok) return; if(tab!=='draw'){tab='draw'; panel();} e.preventDefault(); try{st.setPointerCapture(e.pointerId);}catch(_){} cur={c:bcol,w:bsize,erase:tool==='erase',p:[pt(e)]}; ed.strokes.push(cur); draw(); });
  st.addEventListener('pointermove',e=>{ if(!cur) return; const q=pt(e), l=cur.p[cur.p.length-1]; if(Math.abs(q[0]-l[0])+Math.abs(q[1]-l[1])<4) return; cur.p.push(q); draw(); });
  ['pointerup','pointercancel'].forEach(t=>st.addEventListener(t,()=>{cur=null;}));
}
function getLook(){ if(!ed) return null; const l=JSON.parse(JSON.stringify(ed)); l.strokes=JSON.stringify(l.strokes||[]); return l; }

let dockPets=null;
function dock(pets){ dockPets=pets; const d=document.getElementById('cdoDock'); if(!d) return; const h=pets&&pets.length?condoHTML(pets):''; d.innerHTML=h; d.hidden=!h; }
const F={}; function face(p){const l=lookOf(p),k=JSON.stringify(l); return F[k]||(F[k]=K.face(l,96));}
window.Condo={face,lookOf,dock,condoHTML,editorHTML,mount,getLook,isCat,ready:()=>ok};
})();
