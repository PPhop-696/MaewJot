/* วัคซีน: หน้าเลือกน้อง + สมุดตราประทับ + แบบสมุด (โหลดหลังสคริปต์หลัก) */
(function(){
"use strict";
const P=window.PD; if(!P) return;
const {S,ui,esc,pet,home,petsIn,sortHomes,homeChips,top,todayISO,daysUntil,fmtD,addMonthsISO,isDone,initial,sexHTML,emptyStart,val}=P;
if(ui.vView==null) ui.vView='st';
if(ui.vaxAnim==null) ui.vaxAnim=true;
if(!ui.vScroll) ui.vScroll={};

const PAR='ถ่ายพยาธิ/หยอดเห็บ', VAC='ฉีดวัคซีน';
const VX_PAR=[['parasite','ยาหยดหลังป้องกันปรสิตภายนอกและภายใน','(ทุกเดือน)',1],['deworm','ยาถ่ายพยาธิในทางเดินอาหาร','(ทุก 3-6 เดือน)',3]];
const VX_CAT=[['fvrcp','วัคซีนป้องกันโรคไข้หัด-หวัดแมว (โรคติดเชื้อคลามัยเดีย)','Feline Panleukopenia, Rhinotracheitis and Calicivirus (Chlamydia psittaci)',12],['felv','วัคซีนป้องกันโรคลิวคีเมีย','Feline Leukemia Virus',12],['combo','วัคซีนรวมป้องกันโรคไข้หัด-หวัดแมว โรคติดเชื้อคลามัยเดียและโรคลิวคีเมีย','Feline Panleukopenia, Rhinotracheitis, Calicivirus, Chlamydia psittaci and Leukemia',12],['rabies','วัคซีนป้องกันโรคพิษสุนัขบ้า','Rabies',12],['fip','วัคซีนป้องกันโรคเยื่อบุช่องท้องอักเสบ','Feline Infectious Peritonitis',12],['fiv','วัคซีนป้องกันโรคภูมิคุ้มกันบกพร่องในแมว','Feline Immunodeficiency Virus',12],['other','วัคซีนอื่น ๆ','Other',12]];
const VX_DOG=[['dhppil','วัคซีนรวม 5 โรค','DHPPiL',12],['parvo','ลำไส้อักเสบ พาร์โว','Parvovirus',12],['corona','ลำไส้อักเสบ โคโรนา','Coronavirus',12],['kennel','หวัดสุนัข','Kennel Cough',12],['rabies','พิษสุนัขบ้า','Rabies',12],['other','วัคซีนอื่น ๆ','Other',12]];
const VX_OTH=[['rabies','พิษสุนัขบ้า','Rabies',12],['other','วัคซีนอื่น ๆ','Other',12]];
const vxList=p=>p&&p.species==='แมว'?VX_CAT:p&&p.species==='สุนัข'?VX_DOG:VX_OTH;
const isParG=g=>g==='parasite'||g==='deworm';

function vgOf(e,p,depth){
  if(e.vgroup) return e.vgroup;
  /* a follow-up appointment made by "repeat" may lack a group: take it from the record that created it */
  if((depth||0)<20){ const prev=S.events.find(x=>x.nextId===e.id); if(prev) return vgOf(prev,p,(depth||0)+1); }
  const t=(String(e.title||'')+' '+String(e.note||'')).toLowerCase();
  if(e.type===PAR) return (/พยาธิ|deworm|drontal|milbemax|caniquantel/.test(t)&&!/เห็บ|หมัด|revolution|bravecto|broadline|nexgard|frontline|simparica|advocate/.test(t))?'deworm':'parasite';
  if(/พิษสุนัขบ้า|rabies|bayovac|rabisin|nobivac r/.test(t)) return 'rabies';
  if(/fip|primucell/.test(t)) return 'fip';
  if(/fiv|fel-o-vax/.test(t)) return 'fiv';
  if(/รวม|combo|felocell|dhpp|vanguard|nobivac/.test(t)) return p&&p.species==='สุนัข'?'dhppil':'combo';
  if(/ลิวคีเมีย|felv|leuko/.test(t)) return 'felv';
  if(/หวัดสุนัข|kennel/.test(t)) return 'kennel';
  return 'other';
}
function recs(p,g){
  const ty=isParG(g)?PAR:VAC;
  return S.events.filter(e=>e.petId===p.id&&e.type===ty&&vgOf(e,p)===g).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(a.createdAt||0)-(b.createdAt||0));
}
function info(p,gd){
  const g=gd[0], rs=recs(p,g), today=todayISO();
  const done=rs.filter(isDone), lastDone=done[done.length-1];
  const pend=rs.filter(e=>!isDone(e));
  let next=null;
  const after=pend.filter(e=>!lastDone||e.date>=lastDone.date);
  if(after.length) next={date:after[0].date,ev:after[0]};
  else if(lastDone&&(+lastDone.repeat||0)>0&&!(lastDone.nextId&&S.events.some(x=>x.id===lastDone.nextId))) next={date:addMonthsISO(lastDone.doneAt||lastDone.date,lastDone.repeat),virtual:true};
  const missed=pend.filter(e=>(!next||e!==next.ev)&&e.date<today);
  const d=next?daysUntil(next.date):null;
  const state=next&&d<0?'late':next&&d<=14?'soon':done.length?'ok':'none';
  const start=lastDone?(lastDone.doneAt||lastDone.date):(next&&next.ev&&next.ev.createdAt?new Date(next.ev.createdAt).toISOString().slice(0,10):today);
  return {g,gd,rs,done,lastDone,next,missed,d,state,start};
}
function prog(i){
  if(!i.next) return 0; if(i.d<=0) return 1;
  const a=new Date(i.start).getTime(), b=new Date(i.next.date).getTime(), n=Date.now();
  return Math.max(.06,Math.min(1,(n-a)/Math.max(1,b-a)));
}
const colOf=i=>i.d<0?'#C62E3F':'hsl('+Math.round(120-120*prog(i))+' 62% 40%)';
function petStatus(p){
  const all=VX_PAR.concat(vxList(p)).map(gd=>info(p,gd));
  const late=all.filter(i=>i.state==='late'), soon=all.filter(i=>i.state==='soon');
  const anyDone=all.some(i=>i.done.length);
  const nexts=all.filter(i=>i.next).sort((a,b)=>a.d-b.d);
  if(late.length){const w=late.sort((a,b)=>a.d-b.d)[0];return {state:'late',n:late.length,days:-w.d,text:w.gd[1]+' เลยกำหนด '+(-w.d)+' วัน'};}
  if(soon.length){const w=soon.sort((a,b)=>a.d-b.d)[0];return {state:'soon',days:w.d,text:w.gd[1]+(w.d===0?' วันนี้':' · '+fmtD(w.next.date,{day:'numeric',month:'short'}))};}
  if(anyDone){const w=nexts[0];return {state:'done',text:w?'ถัดไป '+w.gd[1]+' อีก '+w.d+' วัน':'ครบทุกเข็มแล้ว'};}
  return {state:'none',text:'ยังไม่มีบันทึก · แตะเพื่อเริ่ม'};
}

/* ---------- styles ---------- */
const css=`
.vgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:30px 18px;padding:14px 8px 6px}
.vxc{overflow:visible!important;position:relative;isolation:isolate}
.vxc .ph{position:relative;overflow:hidden;border-radius:16px 16px 0 0}
.vxc .body{background:var(--surface);border-radius:0 0 16px 16px}
.vxc .vxn{font-size:11.5px;line-height:1.3;margin-top:2px;display:block}
.vxc{--a:255,190,20;--b:255,210,70;--e:#FFE58A}
.vxc.vx-soon{--a:255,150,30;--b:255,185,90;--e:#FFD08A;--sp:2s}
.vxc.vx-late{--a:230,50,55;--b:245,110,110;--e:#FFB3BA;--sp:1.4s;animation:vxnudge 4s ease-in-out infinite}
.vxc.vx-done,.vxc.vx-soon,.vxc.vx-late{box-shadow:0 3px 0 var(--ink),0 0 0 2px var(--e),0 0 12px 3px rgba(var(--a),.55)}
.vxc.vx-done::before,.vxc.vx-soon::before,.vxc.vx-late::before{content:"";position:absolute;inset:-14px;border-radius:30px;background:radial-gradient(closest-side,rgba(var(--a),.6),rgba(var(--b),.35) 60%,transparent);filter:blur(9px);z-index:-1;animation:vxaura var(--sp,2.4s) ease-in-out infinite}
.vxc.vx-done::after,.vxc.vx-soon::after,.vxc.vx-late::after{content:"";position:absolute;inset:-5px;border-radius:22px;border:2px solid rgba(var(--a),.5);z-index:-1;animation:vxringo var(--sp,2.4s) ease-out infinite}
@keyframes vxaura{50%{inset:-19px;opacity:.7}}
@keyframes vxringo{0%{opacity:.6;transform:scale(1)}100%{opacity:0;transform:scale(1.07)}}
@keyframes vxnudge{0%,88%,100%{transform:rotate(0)}90%{transform:rotate(-2.5deg)}92%{transform:rotate(2.5deg)}94%{transform:rotate(-1.5deg)}96%{transform:rotate(1deg)}}
.vxc .shine{position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.7) 50%,transparent 65%);background-size:250% 100%;animation:vxshine 3.5s ease-in-out infinite;z-index:1;pointer-events:none}
@keyframes vxshine{0%,45%{background-position:130% 0}75%,100%{background-position:-30% 0}}
.vxc .vstamp{position:absolute;right:3%;bottom:3%;width:40%;aspect-ratio:1;background:url(stamp/done.webp) center/contain no-repeat;color:#067000;display:grid;place-items:center;text-align:center;font-family:var(--f-display);font-weight:700;font-size:clamp(11px,3.6vw,15px);line-height:1.05;z-index:2;text-shadow:0 0 2px #fff,0 0 2px #fff,0 0 4px #fff;transform:rotate(-14deg)}
.vxc .vstamp .vs-t{display:flex;flex-direction:column;align-items:center;font-size:.84em;line-height:1}.vxc .vstamp .vs-t b{font-size:1.5em;line-height:.9;margin-top:1px}
.vxc .vstamp.anim{animation:vxstamp .7s cubic-bezier(.2,1.4,.4,1) both}
@keyframes vxstamp{0%{transform:rotate(-14deg) scale(1.9);opacity:0}60%{transform:rotate(-14deg) scale(.9);opacity:1}100%{transform:rotate(-14deg) scale(1);opacity:1}}
.vxc .spk{position:absolute;color:#F2C94C;animation:vxtw 2s ease-in-out infinite;z-index:3;font-size:14px;pointer-events:none}
@keyframes vxtw{0%,100%{opacity:.15;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
.vxc .corner{position:absolute;right:-12px;top:-16px;width:54px;height:54px;border-radius:50%;border:2.5px solid var(--ink);box-shadow:0 3px 0 var(--ink);display:grid;place-items:center;z-index:5;font-size:28px;line-height:1}
.vxc .corner .wave{position:absolute;inset:-4px;border-radius:50%;border:3px solid currentColor;animation:vxwv 2.2s ease-out infinite}
@keyframes vxwv{0%,58%{opacity:0;transform:scale(1)}62%{opacity:.8}100%{opacity:0;transform:scale(1.5)}}
.vxc.vx-late .corner .wave{animation:vxwv2 1.2s ease-out infinite}
@keyframes vxwv2{0%{opacity:.8;transform:scale(1)}100%{opacity:0;transform:scale(1.45)}}
.vxc .bell{display:inline-block;transform-origin:50% 15%;animation:vxbell 2.2s ease-in-out infinite}
@keyframes vxbell{0%,60%,100%{transform:rotate(0)}64%{transform:rotate(22deg)}68%{transform:rotate(-20deg)}72%{transform:rotate(16deg)}76%{transform:rotate(-12deg)}80%{transform:rotate(6deg)}}
.vxc .syr{display:inline-block;animation:vxhop 1.1s ease-in-out infinite}
@keyframes vxhop{0%,100%{transform:translateY(0) rotate(-20deg)}50%{transform:translateY(-6px) rotate(-35deg)}}
.vxc .ringw{position:absolute;inset:7%;border-radius:50%;z-index:1;pointer-events:none}.vxc .ringw svg{width:100%;height:100%;transform:rotate(-90deg)}
.vxc .days{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);background:#fff;border:2px solid var(--ink);border-radius:999px;padding:0 10px;font-size:13px;font-weight:700;z-index:2;white-space:nowrap;box-shadow:0 2px 0 var(--ink)}
.vxtool{display:flex;gap:8px;margin:0 0 2px}
.vxtool button{flex:1;border:2px solid var(--ink);border-radius:12px;background:#fff;font-weight:600;padding:8px 6px;box-shadow:0 2px 0 var(--ink);color:var(--ink)}
.vxtool button[aria-pressed="true"]{background:#FFE58A}
.vxtool .dl{background:#C6EFB8}
.vxt{border:2px solid var(--ink);border-radius:16px;background:#fff;box-shadow:0 3px 0 var(--ink);overflow:hidden}
.vxt h3{margin:0;padding:9px;text-align:center;font-size:15px;background:#FFF6D6;border-bottom:2px solid var(--ink)}
.vxt h3 small{display:block;font-weight:500;font-size:11px;color:#7A6620}
.vr{padding:10px 12px 10px;border-bottom:1.5px dashed #D9CFC0}.vr:last-child{border-bottom:0}
.vtip-btn{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:#FFF3C4;border:2px solid var(--ink);border-radius:18px;padding:12px 14px;margin:0 0 14px;box-shadow:0 3px 0 var(--ink);cursor:pointer;font:inherit;color:var(--ink)}
.vtip-btn:active{transform:translateY(2px);box-shadow:0 1px 0 var(--ink)}
.vtip-ic{font-size:26px;line-height:1}
.vtip-t{flex:1;min-width:0}.vtip-t b{display:block;font-size:16px}.vtip-t small{display:block;color:var(--muted);font-size:12.5px}
.vtip-go{font-size:26px;font-weight:700;color:#C9A227}
.vtip h4{margin:6px 0 10px;font-size:16px;background:#F6E7A8;border-radius:999px;padding:6px 14px;display:inline-block}
.vtip-care{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:8px}
.vtip-care li{display:flex;gap:10px;background:#FFFBEA;border:1.5px solid #EDE1B4;border-radius:14px;padding:10px 12px}
.vtip-care li>span{font-size:22px;line-height:1.2}
.vtip-care b{display:block;font-size:14.5px}.vtip-care p{margin:2px 0 0;font-size:13.5px;line-height:1.5;color:#4A423C}
.vtip-tb{width:100%;border-collapse:collapse;font-size:12.5px;line-height:1.45;margin-bottom:8px}
.vtip-tb th{background:#F6E7A8;padding:7px 6px;text-align:left;font-size:13px;border:1px solid #E5D59A;color:var(--ink);font-weight:700}
.vtip-tb td{border:1px solid #EDE1B4;padding:7px 6px;vertical-align:top;color:#3A332E}
.vtip-tb td:first-child{width:30%;background:#FFFBEA}
.vtip-tb td b{display:block;font-size:13px;color:var(--ink)}.vtip-tb td small{display:block;color:var(--muted);font-size:11px;margin-top:2px}
.vtip-note{font-size:12px;color:var(--muted);margin:6px 0 0}
.vrh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:13.5px;font-weight:700}
.vrh em{font-style:normal;font-weight:400;font-size:10.5px;color:var(--muted);margin-left:4px}
.vrh em.en{display:block;margin:1px 0 0;line-height:1.3}
.vrh .vs-st{font-size:11px;font-weight:600;white-space:nowrap}
.vsw{position:relative}
.vss{display:flex;gap:8px;margin-top:8px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;padding:4px 2px 6px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 100%);mask-image:linear-gradient(90deg,transparent 0,#000 16px,#000 100%)}
.vss::-webkit-scrollbar{display:none}
.vss.drag{scroll-snap-type:none;cursor:grabbing;user-select:none}
@media (pointer:fine){.vss{cursor:grab}}
.vs{flex:0 0 calc((100% - 24px)/4);aspect-ratio:1;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.1;position:relative;font-size:9px;scroll-snap-align:end;background:transparent;padding:0;font-family:inherit;color:inherit;overflow:hidden}
.vs .k{font-size:10px;font-weight:700}
.vs .d{font-size:8.5px;margin-top:1px}
.vs .br{font-size:9.5px;font-weight:700;margin:2px 0 1px;max-width:86%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vs img{width:72%;height:26%;object-fit:cover;border-radius:4px;margin:2px 0 1px;border:1px solid currentColor}
.vs.ok .br,.vs.bad .br{font-size:12px;margin:0 0 1px;line-height:1.05;white-space:normal;text-overflow:clip;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere;max-width:84%}.vs.ok .k,.vs.bad .k{font-size:9px;font-weight:600}
.vs.ok{border:2.5px solid #2E8B57;color:#2E8B57;background:rgba(46,139,87,.07)}
.vs.bad{border:2.5px solid #C62E3F;color:#C62E3F;background:rgba(198,46,63,.07)}
.vs.ok:nth-child(3n+1){transform:rotate(-8deg)}.vs.ok:nth-child(3n+2),.vs.bad:nth-child(3n+2){transform:rotate(6deg)}.vs.ok:nth-child(3n),.vs.bad:nth-child(3n){transform:rotate(-4deg)}
.vs.bad::after{content:"";position:absolute;left:12%;right:12%;top:50%;height:2px;background:#C62E3F;transform:rotate(-30deg);opacity:.5}
.vs.nx{border:2px dashed var(--ink)}.vs.nx{border-radius:50%!important}.vs.nx .lbl b img{width:44px!important;height:44px!important;border:0!important;border-radius:0!important;object-fit:contain!important;margin:0 0 1px!important}
.vs.nx .lbl{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;line-height:1}
.vs.nx .lbl b{font-size:17px}.vs.nx .lbl span{font-size:9px;margin-top:2px;color:#5d534b}
.vs .ink{position:absolute;left:0;right:0;bottom:0;opacity:.3}
.vs .ink::before{content:"";position:absolute;left:-50%;width:200%;height:14px;top:-7px;border-radius:40%;background:inherit;animation:vxwave 3s linear infinite}
@keyframes vxwave{to{transform:translateX(25%)}}
.vs.add{border:2px dashed #CFC4B3;color:var(--muted);font-size:20px}
.vs.add small{font-size:10px}
.varr{position:absolute;top:50%;transform:translateY(-50%);width:28px;height:28px;border-radius:50%;border:2px solid var(--ink);background:#fff;box-shadow:0 2px 0 var(--ink);font-size:15px;line-height:1;display:none;place-items:center;z-index:3;padding:0;color:var(--ink)}
.varr.l{left:-8px}.varr.r{right:-8px}
@media (pointer:fine){.varr{display:grid}.varr[hidden]{display:none}}
.vlg{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;color:var(--muted)}.vlg i{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:4px;vertical-align:-1px}
#vxBook{background:#fff;border:2px solid var(--ink);border-radius:12px;padding:12px;color:var(--ink)}
#vxBook h4{margin:6px 0 6px;text-align:center;font-size:14px;font-family:var(--f-display)}
#vxBook .pet{text-align:center;font-size:12px;margin-bottom:6px;color:var(--muted)}
#vxBook table{width:100%;border-collapse:collapse;font-size:10.5px;margin-bottom:10px;margin-top:0}
#vxBook th{background:#FFF6D6;border:1px solid #BFB3A0;padding:5px 3px;font-weight:700;line-height:1.2;color:var(--ink);font-size:10.5px;text-align:center}
#vxBook th small{display:block;font-weight:400;font-size:9px;color:var(--muted)}
#vxBook td small.st{display:block;font-size:9px;color:var(--muted)}
#vxBook td{border:1px solid #D9CFC0;padding:5px 3px;text-align:center;line-height:1.25}
#vxBook td.dz{text-align:left;font-weight:600;width:28%}
#vxBook td.dz small{display:block;font-weight:400;font-size:9px;color:var(--muted)}
#vxBook td img{width:64px;border-radius:3px;display:block;margin:0 auto 2px}
#vxBook .ft{text-align:right;font-size:9px;color:var(--muted)}
.vxbk-wrap{overflow-x:auto}
#vxBook{min-width:560px}
.vxf{display:flex;flex-direction:column;gap:12px}
@media (prefers-reduced-motion:reduce){.vxc,.vxc *,.vxc::before,.vxc::after,.vs .ink::before{animation:none!important}}
`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

/* ---------- picker ---------- */
function ringSVG(p){const R=46,C=2*Math.PI*R;return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="'+R+'" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="6"/><circle cx="50" cy="50" r="'+R+'" fill="none" stroke="hsl(30 70% 45%)" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+(C*p).toFixed(1)+' '+C.toFixed(1)+'"/></svg>';}
function petCard(p,anim){
  const s=petStatus(p), img=P.petPic?P.petPic(p):(p.photo?'<img alt="" src="'+esc(p.photo)+'">':esc(initial(p.name)));
  let ov='',corner='',col='var(--muted)';
  if(s.state==='late'){col='#C62E3F';ov='<span class="days" style="color:#C62E3F;border-color:#C62E3F;box-shadow:0 2px 0 #C62E3F">เลย '+s.days+' วัน</span>';corner='<div class="corner" style="background:#FFD0D6;color:#E24B4A"><span class="wave"></span><span class="syr">💉</span></div>';}
  else if(s.state==='soon'){col='#B35A00';ov='<span class="ringw">'+ringSVG(Math.max(.1,1-s.days/14))+'</span><span class="days" style="color:#B35A00">'+(s.days===0?'วันนี้':'อีก '+s.days+' วัน')+'</span>';corner='<div class="corner" style="background:#FFE58A;color:#F0A040"><span class="wave"></span><span class="bell">🔔</span></div>';}
  else if(s.state==='done'){col='#2E8B57';ov='<span class="shine"></span><span class="vstamp'+(anim?' anim':'')+'"><span class="vs-t">ครบแล้ว<b>✓</b></span></span><span class="spk" style="left:12%;top:14%">✦</span><span class="spk" style="left:70%;top:18%;animation-delay:.7s">✦</span>';}
  return '<button class="petcard vxc vx-'+s.state+'" data-hpet="'+esc(p.id)+'"><div class="ph">'+img+ov+'</div><div class="body"><span class="nm">'+esc(p.name)+sexHTML(p)+'</span><span class="vxn" style="color:'+col+'">'+esc(s.text)+'</span></div>'+corner+'</button>';
}
/* ---------- tips sheet (เรียบเรียงใหม่ ไม่ได้คัดลอกข้อความจากสมุด) ---------- */
const TIPS_CARE=[['⏱️','รอดูอาการที่คลินิก','อยู่สังเกตอาการที่สถานพยาบาลสัตว์อย่างน้อย 30 นาที ถึง 1 ชั่วโมงหลังฉีด'],
 ['⚠️','สังเกตอาการแพ้วัคซีน','หน้าบวม ผื่นแดง น้ำลายไหล อาเจียน ท้องเสีย หายใจลำบาก รายที่รุนแรงอาจช็อกหรือหมดสติ ถ้าพบให้พาไปหาสัตวแพทย์ทันที'],
 ['🌡️','2–3 วันแรกหลังฉีด','อาจมีไข้ ซึม หรือกินอาหารน้อยลงได้ ให้เจ้าของคอยสังเกตอาการอย่างใกล้ชิด'],
 ['🛁','งดอาบน้ำ 1 สัปดาห์','และปฏิบัติตามคำแนะนำของสัตวแพทย์']];
const TIPS_DZ=[['โรคไข้หัดแมว','ลำไส้อักเสบติดต่อในแมว · เชื้อไวรัส','สัมผัสอุจจาระหรือปัสสาวะของแมวป่วย เป็นได้ทุกช่วงอายุ','ซึม ไข้สูง อาเจียน ท้องเสีย อาจมีเลือดปน รุนแรงในลูกแมวที่ยังไม่เคยฉีดวัคซีน แม่แมวที่ป่วยอาจแท้ง'],
 ['โรคไข้หวัดแมว','herpesvirus, calicivirus และแบคทีเรีย Chlamydophila felis','ทางการหายใจ หรือสัมผัสน้ำมูก ขี้ตาของแมวป่วย','ซึม มีไข้ จาม น้ำมูก ขี้ตา ตาอักเสบ มีแผลที่กระจกตา ในปากและลิ้น'],
 ['โรคติดเชื้อไวรัสลิวคีเมีย','เชื้อ FeLV','สารคัดหลั่งของแมวป่วย เช่น น้ำลาย ปัสสาวะ และจากแม่แมวสู่ลูก','บางตัวไม่แสดงอาการ บางตัวภูมิคุ้มกันถูกกดจนป่วย และมีภาวะโลหิตจาง'],
 ['โรคพิษสุนัขบ้า','เชื้อ Rabies virus · ติดต่อสู่คนได้','น้ำลายของสัตว์ป่วย ผ่านการกัดหรือบาดแผล สัตว์เลี้ยงลูกด้วยนมติดได้ทุกชนิด','ช่วงแรกคล้ายป่วยทั่วไป ต่อมาพฤติกรรมเปลี่ยน ดุร้าย ขากรรไกรแข็ง กินน้ำและอาหารไม่ได้'],
 ['โรคภูมิคุ้มกันบกพร่องในแมว','เอดส์แมว · เชื้อ FIV','ส่วนมากผ่านน้ำลายที่เข้าบาดแผลจากการกัดหรือต่อสู้กัน','ภูมิคุ้มกันถูกทำลาย ร่างกายอ่อนแอ ติดเชื้อแทรกซ้อนง่าย'],
 ['โรคเยื่อบุช่องท้องอักเสบ','เชื้อ FIP','สิ่งคัดหลั่งของแมวป่วย โดยเฉพาะอุจจาระ','แบบเปียก: มีของเหลวในช่องอกหรือช่องท้อง หายใจลำบาก ท้องกางขยาย · แบบแห้ง: เกิดก้อนอักเสบที่อวัยวะภายใน']];
function tipsHTML(){
  return '<div class="vtip"><h4>🐱 การดูแลแมวหลังได้รับวัคซีน</h4><ul class="vtip-care">'+TIPS_CARE.map(c=>'<li><span>'+c[0]+'</span><div><b>'+esc(c[1])+'</b><p>'+esc(c[2])+'</p></div></li>').join('')+'</ul>'+
   '<h4>➕ โรคติดเชื้อสำคัญที่เป็นอันตรายต่อแมว</h4><table class="vtip-tb"><thead><tr><th>โรค</th><th>ติดต่อทาง</th><th>อาการที่พบ</th></tr></thead><tbody>'+
   TIPS_DZ.map(d=>'<tr><td><b>'+esc(d[0])+'</b><small>'+esc(d[1])+'</small></td><td>'+esc(d[2])+'</td><td>'+esc(d[3])+'</td></tr>').join('')+'</tbody></table>'+
   '<p class="vtip-note">ข้อมูลทั่วไปเพื่อการดูแลเบื้องต้น ถ้าน้องมีอาการผิดปกติ ปรึกษาสัตวแพทย์</p></div>';
}
function viewVax(){
  if(ui.hPet&&pet(ui.hPet)) return viewPet(pet(ui.hPet),true);
  top('วัคซีน');
  if(!S.pets.length) return emptyStart();
  const list=petsIn(ui.hHome); let h='<button class="vtip-btn" data-act="vxTips"><span class="vtip-ic">📋</span><span class="vtip-t"><b>ข้อควรรู้หลังได้รับวัคซีน</b><small>การดูแลหลังฉีด และโรคติดเชื้อสำคัญในแมว</small></span><span class="vtip-go">›</span></button>'+homeChips(ui.hHome,'hHome',false,false);
  if(!list.length) return h+'<div class="empty"><p>ยังไม่มีสัตว์เลี้ยงในบ้านนี้</p></div>';
  const anim=ui.vaxAnim; ui.vaxAnim=false;
  return h+'<div class="vgrid">'+list.map(p=>petCard(p,anim)).join('')+'</div>';
}

/* ---------- stamps ---------- */
function brandHTML(e){ const ph=e.photos&&e.photos[0]; return ph?'<img alt="" src="'+esc(ph)+'">':'<span class="br">'+esc(e.title||'–')+'</span>'; }
function rowHTML(p,gd){
  const i=info(p,gd), par=isParG(gd[0]); let n=0, out='';
  i.rs.forEach(e=>{
    if(isDone(e)){ n++; out+='<button class="vs ok" data-act="editEvent" data-id="'+esc(e.id)+'">'+brandHTML(e)+'<span class="k">'+(par?'ทำแล้ว':'เข็ม '+n)+'</span><span class="d">'+esc(fmtD(e.doneAt&&e.doneAt<e.date?e.doneAt:e.date,{day:'numeric',month:'short',year:'2-digit'}))+'</span></button>'; }
    else if(i.missed.includes(e)){ out+='<button class="vs bad" data-act="editEvent" data-id="'+esc(e.id)+'">'+brandHTML(e)+'<span class="k">'+(par?'ไม่ได้ทำ':'ไม่ได้ฉีด')+'</span><span class="d">'+esc(fmtD(e.date,{day:'numeric',month:'short',year:'2-digit'}))+'</span></button>'; }
  });
  if(i.next){
    const col=colOf(i), pr=i.d<0?1:prog(i), big=i.d===0?((i.next.ev&&i.next.ev.emoji)||(gd[0]==='deworm'?'🪱':par?'🛡️':'💉')):Math.abs(i.d), unit=i.d<0?'เลยมาแล้ว':i.d===0?'วันนี้!':'วัน';
    const bc=i.d<0?'border-style:solid;border-color:#C62E3F':i.d<=14?'border-color:'+col:'';
    out+='<button class="vs nx" style="'+bc+'" '+(i.next.ev?'data-act="editEvent" data-id="'+esc(i.next.ev.id)+'"':'data-act="vxAdd" data-pet="'+esc(p.id)+'" data-vg="'+gd[0]+'" data-date="'+i.next.date+'"')+' aria-label="นัดถัดไป '+esc(fmtD(i.next.date))+'"><div class="ink" style="height:'+Math.max(6,pr*100).toFixed(0)+'%;background:'+col+'"></div><div class="lbl"><b style="color:'+col+'">'+big+'</b><span>'+unit+'</span></div></button>';
  }
  out+='<button class="vs add" data-act="vxAdd" data-pet="'+esc(p.id)+'" data-vg="'+gd[0]+'">+<small>บันทึก</small></button>';
  const stt=i.state==='late'?['เลยกำหนด '+(-i.d)+' วัน','#C62E3F']:i.next?[(i.d===0?'ถึงวันนัด':'อีก '+i.d+' วัน')+' · '+fmtD(i.next.date,{day:'numeric',month:'short',year:'2-digit'}),colOf(i)]:i.done.length?['ครบแล้ว','#2E8B57']:['ยังไม่มีบันทึก','var(--muted)'];
  const key=p.id+':'+gd[0];
  return '<div class="vr"><div class="vrh"><span>'+esc(gd[1])+'<em'+(par?'':' class="en"')+'>'+esc(gd[2])+'</em></span><span class="vs-st" style="color:'+stt[1]+'">'+esc(stt[0])+'</span></div><div class="vsw"><button class="varr l" data-act="vxL" data-k="'+esc(key)+'" aria-label="ครั้งก่อน">‹</button><div class="vss" data-k="'+esc(key)+'">'+out+'</div><button class="varr r" data-act="vxR" data-k="'+esc(key)+'" aria-label="ครั้งถัดไป">›</button></div></div>';
}
function viewPet(p,back){
  top('วัคซีน · '+p.name,{back:back});
  let h='<div class="vxtool"><button data-act="vxView" data-v="st" aria-pressed="'+(ui.vView!=='bk')+'">💉 วัคซีน</button><button data-act="vxView" data-v="bk" aria-pressed="'+(ui.vView==='bk')+'">📖 แบบสมุด</button>'+'<button class="dl" data-act="vxDl" data-pet="'+esc(p.id)+'">⬇️ ดาวน์โหลด</button>'+'</div>';
  if(ui.vView==='bk') return h+'<div class="vxbk-wrap">'+bookHTML(p)+'</div>';
  h+='<div class="vlg"><span><i style="background:#2E8B57"></i>ฉีดแล้ว / ทำแล้ว</span><span><i style="background:#C62E3F"></i>ไม่ได้ฉีด / เลยกำหนด</span><span><i style="background:linear-gradient(90deg,#97C459,#F0997B)"></i>นัดถัดไป</span></div>';
  h+='<div class="vxt"><h3>ยาหยดหลังป้องกันปรสิตภายนอกและภายใน &amp; ยาถ่ายพยาธิในทางเดินอาหาร<small>Parasite Prevention</small></h3>'+VX_PAR.map(g=>rowHTML(p,g)).join('')+'</div>';
  h+='<div class="vxt"><h3>ตารางบันทึกวัคซีนรวม 💉<small>Vaccination Record</small></h3>'+vxList(p).map(g=>rowHTML(p,g)).join('')+'</div>';
  return h;
}

/* ---------- book ---------- */
function nextOf(e){ if(e.nextId){const n=S.events.find(x=>x.id===e.nextId); if(n) return n.date;} return (+e.repeat||0)>0?addMonthsISO(e.doneAt||e.date,e.repeat):''; }
const fd=s=>s?fmtD(s,{day:'numeric',month:'short',year:'numeric'}):'–';
function bookHTML(p){
  const vet=e=>esc(e.vet||'');
  let h='<div id="vxBook"><h4>สมุดบันทึกสุขภาพ · '+esc(p.name)+'</h4><div class="pet">'+esc([p.species,p.breed,p.birthday?'เกิด '+fd(p.birthday):'',p.phone?'โทร '+p.phone:''].filter(Boolean).join(' · '))+'</div>';
  const T=todayISO(), stOf=e=>isDone(e)?'✓ ทำแล้ว':e.date<T?'✗ ไม่ได้ทำ':'นัดไว้';
  const pr=recs(p,'parasite');
  h+='<h4>การป้องกันปรสิตภายนอกและภายใน แบบรายเดือน</h4><table><thead><tr><th>วันที่ป้องกัน</th><th>ชื่อยา</th><th>ขนาด</th><th>สถานะ</th><th>ครั้งต่อไป</th></tr></thead><tbody>'+(pr.length?pr.map(e=>'<tr><td>'+fd(e.date)+'</td><td>'+esc(e.title||'')+'</td><td>'+esc(e.dose||'')+'</td><td>'+stOf(e)+'</td><td>'+(isDone(e)?fd(nextOf(e)):'–')+'</td></tr>').join(''):'<tr><td colspan="5">&nbsp;</td></tr>')+'</tbody></table>';
  const dw=recs(p,'deworm');
  h+='<h4>การถ่ายพยาธิในทางเดินอาหาร</h4><table><thead><tr><th>วันที่ถ่ายพยาธิ<small>Date</small></th><th>ชื่อยา<small>Medicine</small></th><th>ขนาดที่ได้รับ<small>Dose</small></th><th>สถานะ<small>Status</small></th><th>ครั้งต่อไป<small>Next</small></th></tr></thead><tbody>'+(dw.length?dw.map(e=>'<tr><td>'+fd(e.date)+'</td><td>'+esc(e.title||'')+'</td><td>'+esc(e.dose||'')+'</td><td>'+stOf(e)+'</td><td>'+(isDone(e)?fd(nextOf(e)):'–')+'</td></tr>').join(''):'<tr><td colspan="5">&nbsp;</td></tr>')+'</tbody></table>';
  h+='<h4>ตารางบันทึกการทำวัคซีน'+(p.species?'สำหรับ'+esc(p.species):'')+'<br><small style="font-weight:500">(Vaccination Record)</small></h4><table><thead><tr><th>วัคซีนป้องกันโรค<small>Vaccination Against</small></th><th>วันที่ฉีด<small>Date</small></th><th>นัดครั้งต่อไป<small>Next</small></th><th>คลินิก, สัตวแพทย์ / เลขใบอนุญาต<small>Clinic &amp; Veterinarian</small></th><th>ชื่อวัคซีน / Lot<small>Name / Lot No.</small></th></tr></thead><tbody>';
  vxList(p).forEach(g=>{
    const rs=recs(p,g[0]);
    const dz='<td class="dz"'+(rs.length>1?' rowspan="'+rs.length+'"':'')+'>'+esc(g[1])+'<small>'+esc(g[2])+'</small></td>';
    if(!rs.length){h+='<tr>'+dz+'<td></td><td></td><td></td><td></td></tr>';return;}
    rs.forEach((e,k)=>{const ph=e.photos&&e.photos[0]; h+='<tr>'+(k?'':dz)+'<td>'+fd(e.date)+(isDone(e)?'':'<small class="st">'+(e.date<T?'ไม่ได้ฉีด':'นัดไว้')+'</small>')+'</td><td>'+(isDone(e)?fd(nextOf(e)):'–')+'</td><td>'+vet(e)+'</td><td>'+(ph?'<img alt="" src="'+esc(ph)+'">':'')+esc([e.title,e.lot].filter(Boolean).join(' · '))+'</td></tr>';});
  });
  h+='</tbody></table><div class="ft">จากสมุดสัตว์เลี้ยงประจำบ้าน · '+fd(todayISO())+'</div></div>';
  return h;
}
function loadH2C(){return window.html2canvas?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
function loadPDF(){return window.jspdf?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
/* A4 portrait, 10 mm margins; long books continue on more pages, cut between table rows */
async function makePDF(el){
  await loadPDF();
  const box=document.createElement('div'); box.style.cssText='position:absolute;left:-9999px;top:0;width:640px';
  const k=el.cloneNode(true); k.style.cssText='width:640px;min-width:0;border:0;padding:0'; k.querySelectorAll('td.dz').forEach(t=>t.style.verticalAlign='top'); box.appendChild(k); el.parentNode.appendChild(box);
  let c, cuts;
  try{
    const top=k.getBoundingClientRect().top;
    cuts=[...k.querySelectorAll('tr,table,.ft')].map(n=>n.getBoundingClientRect().bottom-top);
    c=await window.html2canvas(k,{scale:2.5,backgroundColor:'#ffffff'});
    cuts=cuts.map(y=>Math.round(y*c.width/640)+2).sort((a,b)=>a-b);
  }finally{ box.remove(); }
  const W=190,H=277,M=10, doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});
  let ppm=c.width/W; if(c.height/ppm>H&&c.height/ppm<H*1.12) ppm=c.height/H; // barely over one page: shrink a little
  const ph=Math.floor(H*ppm);
  for(let y=0,n=0;y<c.height-2;n++){
    let end=c.height;
    if(end-y>ph+1){ const fit=cuts.filter(b=>b>y+ph*.4&&b<=y+ph); end=fit.length?fit[fit.length-1]:y+ph; }
    const h=Math.min(end,c.height)-y, part=document.createElement('canvas'); part.width=c.width; part.height=h;
    const g=part.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,part.width,h); g.drawImage(c,0,y,c.width,h,0,0,c.width,h);
    if(n) doc.addPage();
    doc.addImage(part.toDataURL('image/jpeg',.92),'JPEG',M+(W-c.width/ppm)/2,M,c.width/ppm,h/ppm);
    y+=h;
  }
  return doc.output('blob');
}
async function shareFile(file,blob,name){
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file]}); return; }catch(err){ if(err&&err.name==='AbortError') return; }
  }
  const u=URL.createObjectURL(blob), a=document.createElement('a'); a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000);
}
async function download(pid){
  const el=document.getElementById('vxBook'); if(!el) return;
  const p=pet(pid); P.toast('กำลังสร้างรูป…');
  try{ await loadH2C(); try{await document.fonts.ready;}catch(e){}
    const c=await window.html2canvas(el,{scale:2,backgroundColor:'#ffffff'}); const url=c.toDataURL('image/png');
    const base='สมุดวัคซีน-'+(p?p.name:'pet').replace(/[\\/:*?"<>|]/g,'');
    // both files are made before the tap: iOS only allows share() straight from a tap
    const png=await new Promise(r=>c.toBlob(r,'image/png'));
    let pdf=null; try{ pdf=await makePDF(el); }catch(e){}
    const mk=(b,ext,type)=>b&&window.File?new File([b],base+ext,{type}):null;
    const img=mk(png,'.png','image/png'), doc=mk(pdf,'.pdf','application/pdf');
    const bs='flex:1;border:0;border-radius:999px;padding:12px 6px;font-family:inherit;font-size:15px;font-weight:700;color:#2B2320';
    document.getElementById('fullRoot').innerHTML='<div class="cardfull" data-act="closeFull" role="dialog" aria-label="รูปสมุดวัคซีน" style="overflow:auto"><button type="button" data-act="closeFull" style="position:absolute;left:14px;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;border:0;border-radius:999px;padding:10px 18px;background:#fff;color:#2B2320;font-family:inherit;font-size:15px;font-weight:700">‹ กลับ</button><img class="photoview" alt="สมุดวัคซีน '+esc(p?p.name:'')+'" src="'+url+'" style="max-height:68vh;object-fit:contain;background:#fff"><div class="fullhint" style="padding:0 14px"><div style="display:flex;gap:10px;max-width:420px;margin:0 auto 10px"><button type="button" class="vxshare" style="'+bs+';background:#FFE08A">🖼️ บันทึกรูป</button><button type="button" class="vxpdf" style="'+bs+';background:#C9F0B8">📄 บันทึก PDF (A4)</button></div>แตะที่ว่างเพื่อปิด</div></div>';
    const q=s=>document.querySelector('#fullRoot '+s);
    q('.vxshare').onclick=e=>{ e.stopPropagation(); shareFile(img,png,base+'.png'); };
    q('.vxpdf').onclick=e=>{ e.stopPropagation(); if(pdf) shareFile(doc,pdf,base+'.pdf'); else P.toast('สร้าง PDF ไม่สำเร็จ เช็กเน็ตแล้วกดดาวน์โหลดใหม่'); };
  }catch(e){ P.toast('สร้างรูปไม่สำเร็จ ลองใหม่อีกครั้ง'); }
}

/* ---------- form hook ---------- */
function vgOptions(type,pid,sel){ const L=type===PAR?VX_PAR:vxList(pet(pid)); const NM={parasite:'ยาหยดหลังป้องกันปรสิตภายนอก'}; return L.map(g=>'<option value="'+g[0]+'"'+(g[0]===sel?' selected':'')+'>'+esc(NM[g[0]]||g[1])+'</option>').join(''); }
function formHook(e,pid,pre){
  pre=pre||{};
  const rep=document.getElementById('f_rep'); if(!rep) return;
  const anchor=rep.closest('.two'); const hint=anchor&&anchor.nextElementSibling; if(!hint) return;
  const p0=pet(e?e.petId:(pid||val('f_pet')));
  const vg0=pre.vgroup||(e?vgOf(e,p0):'');
  hint.insertAdjacentHTML('afterend','<div class="vxf" id="vxf"><label>ขนาดที่ได้รับ<input id="f_dose" maxlength="40" value="'+esc(e&&e.dose||'')+'" placeholder="เช่น 1 เม็ด, 1 หลอด, 1 ml"></label><p class="hint" style="margin:-4px 0 0">ใส่ชื่อยี่ห้อในช่อง "เรื่อง" · รูปแรกที่แนบจะใช้เป็นรูปฉลากบนตราประทับ</p></div>');
  const tyEl=document.getElementById('f_type'), tyWrap=tyEl&&(tyEl.closest('label')||tyEl);
  if(tyWrap) tyWrap.insertAdjacentHTML('afterend','<div id="vxg" style="margin-top:8px"><select id="f_vg" aria-label="กลุ่ม"></select></div>');
  const sync=()=>{ const ty=val('f_type'), box=document.getElementById('vxf'); const on=ty===PAR||ty===VAC; box.hidden=!on; const g=document.getElementById('vxg'); if(g) g.hidden=!on;
    const sel=document.getElementById('f_vg'), cur=sel.value||vg0; sel.innerHTML=vgOptions(ty,val('f_pet'),cur);
    if(!sel.value&&sel.options.length) sel.selectedIndex=0;
    const tl=document.getElementById('f_title'); if(tl&&on) tl.placeholder=ty===PAR?'ชื่อยา เช่น Revolution Plus':'ชื่อวัคซีน เช่น Felocell 4'; };
  sync();
  const form=document.getElementById('sheetForm'); form.addEventListener('change',ev=>{ if(ev.target.id==='f_type'||ev.target.id==='f_pet') sync(); });
}
function formVals(){ const box=document.getElementById('vxf'); if(!box||box.hidden||!document.getElementById('f_vg')) return {}; return {vgroup:val('f_vg'),dose:val('f_dose')}; }

/* ---------- scrolling ---------- */
let drag=null;
addEventListener('pointermove',ev=>{ if(!drag) return; const dx=ev.clientX-drag.x; if(Math.abs(dx)>4){drag.moved=true;drag.el.classList.add('drag');} drag.el.scrollLeft=drag.sl-dx; });
addEventListener('pointerup',()=>{ if(!drag) return; drag.el.classList.remove('drag'); const m=drag.moved; const el=drag.el; drag=null; if(m){ el.dataset.justDragged='1'; setTimeout(()=>{delete el.dataset.justDragged;},50);} });
function after(){
  document.querySelectorAll('.vss').forEach(el=>{
    const k=el.dataset.k, saved=ui.vScroll[k];
    el.scrollLeft=saved==null?el.scrollWidth:saved;
    const w=el.parentElement, L=w.querySelector('.varr.l'), R=w.querySelector('.varr.r');
    const upd=()=>{ if(L) L.hidden=el.scrollLeft<=2; if(R) R.hidden=el.scrollLeft+el.clientWidth>=el.scrollWidth-2; };
    upd();
    el.addEventListener('scroll',()=>{ ui.vScroll[k]=(el.scrollLeft+el.clientWidth>=el.scrollWidth-2)?null:el.scrollLeft; upd(); },{passive:true});
    el.addEventListener('wheel',ev=>{ if(el.scrollWidth<=el.clientWidth) return; if(Math.abs(ev.deltaY)>Math.abs(ev.deltaX)){ const b=el.scrollLeft; el.scrollLeft+=ev.deltaY; if(el.scrollLeft!==b) ev.preventDefault(); } },{passive:false});
    el.addEventListener('pointerdown',ev=>{ if(ev.pointerType!=='mouse') return; drag={el,x:ev.clientX,sl:el.scrollLeft,moved:false}; });
    el.addEventListener('click',ev=>{ if(el.dataset.justDragged){ ev.preventDefault(); ev.stopPropagation(); } },true);
  });
}

/* ---------- clicks ---------- */
document.addEventListener('click',ev=>{
  const t=ev.target.closest('[data-tab="hist"],[data-act="back"],[data-hpet]');
  if(t){ ui.vaxAnim=true; if(t.dataset.hpet||t.dataset.tab) ui.vView='st'; }
},true);
document.addEventListener('click',ev=>{
  const t=ev.target.closest('[data-act^="vx"]'); if(!t) return;
  const a=t.dataset.act;
  if(a==='vxTips'){ P.openSheet('ข้อควรรู้หลังได้รับวัคซีน',tipsHTML(),null,{focus:false}); }
  else if(a==='vxView'){ ui.vView=t.dataset.v; P.render(); }
  else if(a==='vxL'||a==='vxR'){ const el=document.querySelector('.vss[data-k="'+CSS.escape(t.dataset.k)+'"]'); if(el){ const s=el.querySelector('.vs'); el.scrollBy({left:(a==='vxL'?-1:1)*((s?s.offsetWidth:70)+8),behavior:'smooth'}); } }
  else if(a==='vxAdd'){ const g=t.dataset.vg, par=isParG(g), date=t.dataset.date||todayISO(), gd=(par?VX_PAR:vxList(pet(t.dataset.pet))).find(x=>x[0]===g);
    P.formEvent(null,t.dataset.pet,date,{type:par?PAR:VAC,vgroup:g,repeat:gd?gd[3]:12,done:date<=todayISO()}); }
  else if(a==='vxDl'){ if(!document.getElementById('vxBook')){ ui.vView='bk'; P.render(); setTimeout(()=>download(t.dataset.pet),120); } else download(t.dataset.pet); }
});

function urgentCount(){ let n=0; S.pets.forEach(p=>{ VX_PAR.concat(vxList(p)).forEach(gd=>{ const i=info(p,gd); if(i.next&&i.d<=0) n++; }); }); return n; }
window.VX={book:p=>viewPet(p,true),viewVax,after,formHook,formVals,urgentCount,vxList};
P.render();
})();
