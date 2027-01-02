/* 1.2: "+" fan, three short record forms, no stats tab, spending on the calendar page */
(function(){
const M=window.mjx; if(!M) return;
const {S,ui,I,TABS,EXP_TYPES,EV_CAT,pet,petsIn,sortHomes,esc,val,todayISO,fmtD,baht,save,remove,removeUndo,openSheet,closeSheet,toast,weightsOf,evMeta,isDone,linkedExp,spawnNext,remindSheet,countable,firstPet}=M;
const $=id=>document.getElementById(id);
const sum=a=>a.reduce((s,x)=>s+(+x.amount||0),0);
const picked=n=>[...document.querySelectorAll('input[name="'+n+'"]:checked')].map(x=>x.value);
const chips=(name,items,sel,multi)=>'<div class="mjc">'+items.map(([v,t])=>'<label><input type="'+(multi?'checkbox':'radio')+'" name="'+name+'" value="'+esc(v)+'"'+(sel.includes(v)?' checked':'')+'><span>'+esc(t)+'</span></label>').join('')+'</div>';
const lab=(t,small)=>'<div class="flabel mjl">'+t+(small?' <small>'+small+'</small>':'')+'</div>';
const allPets=()=>petsIn();
const needPet=()=>{ if(allPets().length) return false; toast('เพิ่มสัตว์เลี้ยงก่อน'); return true; };

/* ---------- split shared costs per cat ---------- */
const idsOf=x=>x.petId?[x.petId]:(x.shared?(x.petIds&&x.petIds.length?x.petIds:petsIn().filter(p=>!x.homeId||p.homeId===x.homeId).map(p=>p.id)):[]);
function shareOf(x,pid){
  const ids=idsOf(x), i=ids.indexOf(pid); if(i<0) return 0;
  const c=Math.round((+x.amount||0)*100), base=Math.floor(c/ids.length);
  return (base+(i<c-base*ids.length?1:0))/100;
}
window.mjPetExp=pid=>S.expenses.filter(x=>idsOf(x).includes(pid)).map(x=>x.petId?x:Object.assign({},x,{amount:shareOf(x,pid)}));

/* ---------- expense ---------- */
const CATS=['ทรายแมว','อาหารเม็ด','อาหารเปียก','ขนมแมวเลีย','ของใช้','ของเล่น','ยา/อาหารเสริม','อื่นๆ'];
const SPLIT=CATS.slice(0,6), OLD={'ขนม':'ขนมแมวเลีย','ของใช้/ของเล่น':'ของใช้','อาหาร':'อาหารเม็ด'};
function formExpense(x,pid,pre){
  if(needPet()) return;
  pre=pre||{};
  const legacy=pre.legacy;
  const cur=x?(OLD[x.category]||x.category):(pre.category||CATS[0]);
  const cat=CATS.includes(cur)?cur:'อื่นๆ', other=CATS.includes(cur)?'':cur;
  const all=petsIn();
  const defSel=c=>SPLIT.includes(c)?all.map(p=>p.id):[(pet(pid||ui.petId)||all[0]).id];
  const sel=x?idsOf(x):(pid?[pid]:defSel(cat));
  const names=s=>chips('who',all.map(p=>[p.id,p.name]),s,true);
  openSheet(x?'แก้ไขค่าใช้จ่าย':'ค่าใช้จ่าย',
    lab('รายการ')+chips('cat',CATS.map(c=>[c,c==='อื่นๆ'?'อื่น ๆ':c]),[cat])+
    '<label id="w_other"'+(cat==='อื่นๆ'?'':' hidden')+'>พิมพ์ชื่อรายการ<input id="f_other" maxlength="40" value="'+esc(other)+'" placeholder="เช่น ค่าฝากเลี้ยง, น้ำพุแมว"></label>'+
    lab('น้องตัวไหน','(เลือกได้หลายตัว)')+'<div id="w_who">'+names(sel)+'</div>'+
    '<label>จำนวนเงิน (บาท)<input id="f_amt" class="mjbig" type="number" inputmode="decimal" min="0" step="0.01" value="'+esc(x?x.amount:'')+'"></label><p class="hint mjsplit" id="splitHint"></p>'+
    '<label>วันที่<input id="f_date" type="date" value="'+esc(x?x.date:(pre.date||todayISO()))+'"></label>'+
    '<label>หมายเหตุ (ถ้ามี)<input id="f_note" maxlength="80" value="'+esc(x?x.note||'':'')+'" placeholder="เช่น ยี่ห้อ ร้านที่ซื้อ"></label>',
    async()=>{
      const a=Math.round((+val('f_amt')||0)*100)/100, who=picked('who'), c=picked('cat')[0];
      if(!(a>0)){toast('ใส่จำนวนเงิน');return;}
      if(!who.length){toast('เลือกว่าน้องตัวไหน');return;}
      const one=who.length===1;
      const rec=Object.assign({},x||{},{petId:one?who[0]:'',petIds:one?[]:who,shared:!one,homeId:(pet(who[0])||{}).homeId||'',amount:a,date:val('f_date')||todayISO(),category:c==='อื่นๆ'?(val('f_other')||'อื่นๆ'):c,note:val('f_note')});
      if(legacy){ delete rec.eventId; }
      await save('expenses',rec); if(legacy) await remove('events',legacy.id);
      closeSheet(); M.render(); toast('บันทึกแล้ว');
    },{del:x?async()=>{closeSheet(); await removeUndo([['expenses',x],['events',legacy]],'ลบค่าใช้จ่ายแล้ว');}:null,focus:false});
  const form=$('sheetForm');
  form.closest('.sheet').classList.add('mjtall');
  const hint=()=>{ const n=picked('who').length, a=+val('f_amt'); $('splitHint').textContent=n>1&&a>0?'หาร '+n+' ตัว: ตัวละประมาณ '+baht(a/n):''; };
  let touched=!!(x||pid);
  form.addEventListener('change',ev=>{ const t=ev.target;
    if(t.name==='cat'){ $('w_other').hidden=t.value!=='อื่นๆ'; if(!touched) $('w_who').innerHTML=names(defSel(t.value)); }
    if(t.name==='who') touched=true;
    hint(); });
  form.addEventListener('input',hint); hint();
}

/* ---------- health / appointment ---------- */
const PAR='ถ่ายพยาธิ/หยอดเห็บ';
const TOPICS=[['vac','วัคซีน','ฉีดวัคซีน','',12],['deworm','ถ่ายพยาธิ',PAR,'deworm',3],['parasite','หยดเห็บหมัด',PAR,'parasite',1],['vet','หาหมอ','นัดหมอ','',0],['med','ให้ยา','ให้ยา','',0],['bath','อาบน้ำ/ตัดขน','อาบน้ำ/ตัดขน','',0],['other','อื่น ๆ','เตือนความจำ','',0]];
function topicOf(e){
  if(e.type===PAR) return M.isDeworm(e)?'deworm':'parasite';
  const t=TOPICS.find(t=>t[2]===e.type); return t?t[0]:'other';
}
function formHealth(e,pid,date,pre){
  if(needPet()) return;
  const linked=linkedExp(e);
  const top0=e?topicOf(e):(pre.type===PAR?(pre.vgroup==='parasite'?'parasite':'deworm'):((TOPICS.find(t=>t[2]===pre.type)||[])[0]||(pre.type==='บันทึก'?'other':'vac')));
  const T=k=>TOPICS.find(t=>t[0]===k);
  const sharedOld=!!(e&&e.shared&&!e.petId);
  const who=e?e.petId:(pid||ui.petId||(sharedOld?'':firstPet()));
  const d0=e?e.date:(date||todayISO());
  const done0=e?isDone(e):(pre.done!==undefined?!!pre.done:d0<=todayISO());
  const rep0=e?(+e.repeat||0):(pre.repeat!==undefined?+pre.repeat:T(top0)[4]);
  const reps=[[0,'ไม่ตั้ง'],[1,'1 เดือน'],[3,'3 เดือน'],[6,'6 เดือน'],[12,'1 ปี']];
  const autoTitle=e&&(e.title===e.type||e.title===T(top0)[1]);
  const vg0=pre.vgroup||(e&&e.vgroup)||'';
  openSheet(e?'แก้ไขสุขภาพ / นัด':'สุขภาพ / นัด',
    lab('เรื่อง')+chips('topic',TOPICS.map(t=>[t[0],t[1]]),[top0])+
    lab('น้องตัวไหน')+chips('who',allPets().map(p=>[p.id,p.name]),[who])+
    '<label id="w_vg">ชนิดวัคซีน<select id="f_vg"></select></label>'+
    '<label><span id="titleLab"></span><input id="f_title" maxlength="60" value="'+esc(e&&!autoTitle?e.title:'')+'"></label>'+
    '<label>วันที่<input id="f_date" type="date" value="'+esc(d0)+'"></label>'+
    lab('สถานะ')+chips('st',[['1','ทำแล้ว'],['0','นัดไว้']],[done0?'1':'0'])+
    lab('ครั้งถัดไป')+chips('rep',reps.map(r=>[String(r[0]),r[1]]),[String(rep0)])+
    '<label>ค่าใช้จ่าย (บาท) ถ้ามี<input id="f_amt" type="number" inputmode="decimal" min="0" step="0.01" value="'+esc(linked?linked.amount:'')+'"></label>'+
    '<details class="mjmore"'+(e&&(e.time||e.note||e.dose)?' open':'')+'><summary>เพิ่มเติม: เวลา ขนาดยา หมายเหตุ</summary><label>เวลา<input id="f_time" type="time" value="'+esc(e?e.time:'')+'"></label><label>ขนาดที่ได้รับ<input id="f_dose" maxlength="40" value="'+esc(e&&e.dose||'')+'"></label><label>หมายเหตุ<textarea id="f_note" maxlength="200">'+esc(e?e.note:'')+'</textarea></label></details>',
    async()=>{
      const t=T(picked('topic')[0]), p=picked('who')[0]||'', date=val('f_date');
      if(!date){toast('เลือกวันที่');return;}
      if(!p&&!sharedOld){toast('เลือกว่าน้องตัวไหน');return;}
      const amount=Math.round((+val('f_amt')||0)*100)/100, done=picked('st')[0]==='1', wasDone=!!e&&isDone(e);
      const sh=!p, homeId=sh?e.homeId:pet(p).homeId, type=t[2];
      const rec=Object.assign({},e||{},{title:val('f_title')||t[1],petId:p,homeId,shared:sh,type,date,time:val('f_time'),note:val('f_note'),dose:val('f_dose'),vgroup:t[0]==='vac'?val('f_vg'):t[3],repeat:+picked('rep')[0]||0,done,doneAt:done?((e&&e.doneAt)||(date<todayISO()?date:todayISO())):''});
      const id=await save('events',rec);
      const nx=(done&&!wasDone&&rec.repeat&&!rec.nextId)?await spawnNext(Object.assign({id},rec)):null;
      if(amount>0) await save('expenses',Object.assign({},linked||{},{id:linked?linked.id:'ev_'+id,eventId:id,petId:p,homeId,shared:sh,date,amount,category:EV_CAT[type]||'อื่นๆ',note:rec.title}));
      else if(linked) await remove('expenses',linked.id);
      closeSheet(); M.render();
      if(!e&&!done) remindSheet(Object.assign({id},rec),'บันทึกนัดแล้ว');
      else toast('บันทึกแล้ว'+(nx?' · นัดครั้งถัดไป '+fmtD(nx.nd):''));
    },{del:e?async()=>{closeSheet(); await removeUndo([['events',e],['expenses',linked]],'ลบแล้ว');}:null,focus:false});
  const form=$('sheetForm'); let stTouched=!!e||pre.done!==undefined, repTouched=!!e||pre.repeat!==undefined;
  function sync(){
    const k=picked('topic')[0], p=pet(picked('who')[0]), v=$('f_vg'), cur=v.value||vg0;
    $('w_vg').hidden=k!=='vac';
    v.innerHTML=window.VX.vxList(p).map(g=>'<option value="'+g[0]+'"'+(g[0]===cur?' selected':'')+'>'+esc(g[1])+'</option>').join('');
    $('titleLab').textContent=k==='other'?'พิมพ์เรื่อง':k==='vac'||k==='deworm'||k==='parasite'||k==='med'?'ชื่อยา / วัคซีน (ถ้ามี)':'รายละเอียด (ถ้ามี)';
  }
  form.addEventListener('change',ev=>{ const t=ev.target;
    if(t.name==='st') stTouched=true;
    if(t.name==='rep') repTouched=true;
    if(t.name==='topic'&&!repTouched){ const r=form.querySelector('input[name="rep"][value="'+T(t.value)[4]+'"]'); if(r) r.checked=true; }
    if(t.id==='f_date'&&!stTouched&&t.value) form.querySelector('input[name="st"][value="'+(t.value<=todayISO()?'1':'0')+'"]').checked=true;
    if(t.name==='topic'||t.name==='who') sync(); });
  sync();
}
function formEvent(e,pid,date,pre){
  pre=pre||{};
  if(e&&EXP_TYPES.includes(e.type)&&isDone(e)){ const x=linkedExp(e); if(x) return formExpense(x,null,{legacy:e}); }
  if(!e&&EXP_TYPES.includes(pre.type)) return formExpense(null,pid,{date,homeId:pre.homeId});
  formHealth(e,pid,date,pre);
}

/* ---------- weight ---------- */
function formWeight(pid,w,date){
  if(needPet()) return;
  const sel=(w&&w.petId)||pid||ui.petId||firstPet();
  openSheet(w?'แก้ไขน้ำหนัก':'น้ำหนัก',
    lab('น้องตัวไหน')+chips('who',allPets().map(p=>[p.id,p.name]),[sel])+
    '<label>น้ำหนัก (กก.)<input id="f_kg" class="mjbig" type="number" inputmode="decimal" step="0.01" min="0" value="'+esc(w?w.kg:'')+'"></label><p class="hint mjsplit" id="kgHint"></p>'+
    '<label>วันที่ชั่ง<input id="f_date" type="date" value="'+esc(w?w.date:(date||todayISO()))+'"></label>',
    async()=>{
      const k=+val('f_kg'), p=picked('who')[0]; if(!(k>0)){toast('ใส่น้ำหนักเป็นตัวเลข');return;}
      await save('weights',Object.assign({},w||{},{petId:p,date:val('f_date')||todayISO(),kg:Math.round(k*100)/100})); closeSheet(); M.render(); toast('บันทึกแล้ว');
    },{del:w?async()=>{closeSheet(); await removeUndo([['weights',w]],'ลบน้ำหนักแล้ว');}:null,focus:false});
  const hint=()=>{ const ws=weightsOf(picked('who')[0]).filter(x=>!w||x.id!==w.id), l=ws[ws.length-1], k=+val('f_kg'); let t=l?'ครั้งก่อน '+(+l.kg).toFixed(2)+' กก.':'';
    if(l&&k>0){ const d=Math.round((k-l.kg)*100)/100; t+=d?' · '+(d>0?'เพิ่มขึ้น ':'ลดลง ')+Math.abs(d).toFixed(2):' · เท่าเดิม'; } $('kgHint').textContent=t; };
  $('sheetForm').addEventListener('change',hint); $('sheetForm').addEventListener('input',hint); hint();
}

/* ---------- "+" button and fan ---------- */
const fan=document.createElement('div'); fan.id='mjFan';
fan.innerHTML='<div class="dim"></div><div class="ttl"><span>จะบันทึกอะไร</span></div>'+
 [['h','สุขภาพ / นัด','#35801F','💉','#B48CF2'],['x','ค่าใช้จ่าย','#A86A0C','💸','#FFD54A'],['w','บันทึกน้ำหนัก','#22648C','⚖️','#7FD3F7']].map(a=>'<button type="button" class="it '+a[0]+'" data-fan="'+a[0]+'" tabindex="-1"><span class="tsw"><i class="str"></i><svg class="fl" viewBox="-45 -28 90 40" style="fill:'+a[4]+'" aria-hidden="true"><path d="M-22 -16C-42 -26 -44 -6 -40 6C-30 2 -24 -6 -22 -16ZM22 -16C42 -26 44 -6 40 6C30 2 24 -6 22 -16Z"/></svg><b style="background:'+a[2]+'">'+a[3]+'</b><span>'+a[1]+'</span></span></button>').join('')
 +'<svg class="rod" viewBox="0 0 360 40" aria-hidden="true"><path d="M4 12Q180 2 356 32" fill="none" stroke="#2b1d12" stroke-width="5" stroke-linecap="round"/></svg>';
document.body.appendChild(fan);
let fanDate='';
function setFan(v,date){
  if(v&&needPet()) return;
  fanDate=date||''; document.body.classList.toggle('fanon',v);
  fan.querySelectorAll('.it').forEach(b=>b.tabIndex=v?0:-1);
  const p=$('mjPlus'); if(p) p.setAttribute('aria-expanded',v);
}
document.addEventListener('click',ev=>{
  const t=ev.target;
  const pick=t.closest('[data-act="addPick"]');
  if(pick){ ev.stopPropagation(); closeSheet(); setFan(true,pick.dataset.date); return; }
  if(t.closest('#mjPlus')){ ev.stopPropagation(); setFan(!document.body.classList.contains('fanon')); return; }
  const b=t.closest('[data-fan]');
  if(b){ ev.stopPropagation(); const d=fanDate||(ui.tab==='cal'?ui.calSel:'')||todayISO(), k=b.dataset.fan; setFan(false);
    if(k==='h') formHealth(null,null,d,{}); else if(k==='x') formExpense(null,null,{date:d>todayISO()?todayISO():d}); else formWeight(null,null,d>todayISO()?todayISO():d); return; }
  if(document.body.classList.contains('fanon')){ setFan(false); if(t.closest('#mjFan')) ev.stopPropagation(); }
},true);
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') setFan(false); });

/* ---------- tabs, calendar totals ---------- */
const si=TABS.findIndex(t=>t[0]==='sum'); if(si>=0) TABS.splice(si,1);
const tabs0=M.renderTabs;
M.renderTabs=function(){ tabs0(); const box=$('tabs'); box.children[1].insertAdjacentHTML('afterend','<div class="mjpw"><button type="button" id="mjPlus" aria-label="บันทึก" aria-expanded="false">'+'<svg class="yn" viewBox="-20 -20 40 40" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M12 15C22 20 24 12 30 17" stroke="#C9566B" stroke-width="2.6"/><circle r="19" fill="#F28C9C" stroke="var(--ink)" stroke-width="2.4"/><g stroke="#C9566B" stroke-width="2"><path d="M-15 -9C-4 -10 8 -2 13 12"/><path d="M-18 -1C-8 0 1 7 4 18"/><path d="M-8 -16C4 -14 15 -5 18 4"/><path d="M-16 9C-7 -2 2 -12 12 -14"/><path d="M-10 15C-3 6 7 -3 17 -7"/></g><path d="M-11 -10C-7 -14 -2 -15 2 -14" stroke="#FFD3DA" stroke-width="2.4"/></svg><span class="bd" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M2 6H10M6 2V10" stroke="var(--ink)" stroke-width="2.4" stroke-linecap="round"/></svg></span>'+I.plus+'</button></div>'); };
const cal0=M.viewCal;
M.viewCal=function(){
  const html=cal0(), m=ui.calY+'-'+String(ui.calM+1).padStart(2,'0');
  const inM=x=>String(x.date).slice(0,7)===m&&countable(x);
  ui.mMonth=m; ui.mHome='all';
  const rows=allPets().map(p=>[p,sum(window.mjPetExp(p.id).filter(inM))]).filter(r=>r[1]>0);
  const card='<div class="card mjsum"><div class="r t"><span>ใช้ไปเดือนนี้</span><span class="num">'+baht(sum(S.expenses.filter(inM)))+'</span></div>'+rows.map(r=>'<button type="button" class="r" data-mpet="'+esc(r[0].id)+'"><span>'+esc(r[0].name)+' ›</span><span class="num">'+baht(r[1])+'</span></button>').join('')+'</div>';
  const mark='<div class="section-label">รายการที่ต้องทำ</div>';
  return html.replace(mark,()=>card+mark);
};
const render0=M.render0;
M.setRender(function(){ if((ui.tab==='weight'&&!ui.wPet)||(ui.tab==='money'&&!ui.mPet)) ui.tab='pets'; render0(); });

/* ---------- no photo attachments on records ---------- */
M.miniThumbs=()=>'';
const alb0=M.albumItems;
M.albumItems=p=>alb0(p).filter(x=>x.kind!=='event'&&x.kind!=='expense');
M.formEvent=formEvent; M.formExpense=formExpense; M.formWeight=formWeight;

const css=document.createElement('style');
css.textContent=`
.mjc{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 10px}
.mjc label{display:inline-flex;position:relative;margin:0;cursor:pointer}
.mjc input{position:absolute;opacity:0;width:1px;height:1px;margin:0}
.mjc span{border:1.5px solid var(--ink);border-radius:999px;padding:7px 14px;background:#fff;font-size:14px;font-weight:600;color:var(--ink);line-height:1.2}
.mjc input:checked+span{background:#FFE58A;box-shadow:0 2px 0 var(--ink)}
.mjc input:focus-visible+span{outline:2px solid var(--ink);outline-offset:2px}
.mjl{margin:8px 0 6px}.mjl small{font-weight:400;color:var(--muted)}
.mjbig{font-size:22px!important;font-weight:700}
.mjsplit{margin:-4px 0 6px}.mjsplit:empty{display:none}#splitHint.mjsplit{display:block;min-height:20px}.sheet.mjtall{height:92%}
.mjmore summary{cursor:pointer;color:var(--muted);padding:6px 0;font-size:13.5px}
.mjpw{display:flex;justify-content:center;align-items:center}
#mjPlus{width:52px;height:52px;border-radius:50%;background:#FFE58A;border:2px solid var(--ink);box-shadow:0 2px 0 var(--ink);color:var(--ink);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
#mjPlus svg{width:28px;height:28px;transition:transform .25s}
#mjPlus{position:relative}
#mjPlus .yn{position:absolute;left:-4px;top:-4px;width:56px;height:56px;overflow:visible;transition:transform .35s,opacity .25s}
#mjPlus .bd{position:absolute;right:-8px;top:-6px;z-index:1;width:22px;height:22px;box-sizing:border-box;border-radius:50%;background:#FFE58A;border:2px solid var(--ink);display:flex;align-items:center;justify-content:center;transition:opacity .2s}
#mjPlus .bd svg{width:12px;height:12px}
#mjPlus>svg:not(.yn){opacity:0}
body.fanon #mjPlus .yn{transform:rotate(180deg);opacity:0}
body.fanon #mjPlus .bd{opacity:0}
body.fanon #mjPlus>svg:not(.yn){opacity:1;transform:rotate(45deg)}
body.fanon .tabbar{z-index:32}
#mjFan .dim{position:fixed;inset:0;z-index:30;background:rgba(43,33,27,.72);opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
#mjFan .ttl{position:fixed;left:0;right:0;bottom:calc(450px + env(safe-area-inset-bottom,0px));z-index:31;text-align:center;opacity:0;visibility:hidden;transform:translateY(16px);transition:.25s}
#mjFan .ttl span{display:inline-block;background:#FFE58A;border:2.5px solid #26211E;color:#26211E;border-radius:999px;padding:6px 24px;font-size:18px;font-weight:700}
#mjFan .it{position:fixed;left:50%;bottom:calc(30px + env(safe-area-inset-bottom,0px));z-index:31;width:104px;margin-left:-52px;padding:0;border:0;background:none;color:#fff;font:600 13px/1.3 inherit;font-family:inherit;text-align:center;opacity:0;visibility:hidden;transform:scale(.3);transition:transform .35s cubic-bezier(.3,1.6,.5,1),opacity .2s,visibility .2s;cursor:pointer}
#mjFan .it b{display:flex;width:66px;height:66px;border-radius:50%;border:2.5px solid #FFFCF5;margin:0 auto 5px;align-items:center;justify-content:center;font-size:30px;font-weight:400}
body.fanon #mjFan .dim,body.fanon #mjFan .ttl,body.fanon #mjFan .it{opacity:1;visibility:visible}
body.fanon #mjFan .ttl{transform:none;transition-delay:.12s}
body.fanon #mjFan .h{transform:translate(-108px,-166px)}
body.fanon #mjFan .x{transform:translate(0,-212px);transition-delay:.05s}
body.fanon #mjFan .w{transform:translate(108px,-166px);transition-delay:.1s}
#mjFan .tsw{display:block;position:relative;transform-origin:50% calc(-1 * var(--str));animation:mjSway 2.6s ease-in-out infinite}
#mjFan .h{--str:129px}#mjFan .x{--str:90px}#mjFan .w{--str:122px}#mjFan .x .tsw{animation-delay:-.9s}#mjFan .w .tsw{animation-delay:-1.7s}
#mjFan .str{position:absolute;left:50%;bottom:100%;width:2px;margin-left:-1px;height:var(--str);background:#2b1d12}
#mjFan .fl{position:absolute;left:50%;top:13px;width:90px;height:40px;margin-left:-45px;stroke:#2b1d12;stroke-width:1.5}
#mjFan .it{overflow:visible}
#mjFan .it b{position:relative}
#mjFan .rod{position:fixed;left:50%;bottom:calc(390px + env(safe-area-inset-bottom,0px));width:360px;height:40px;margin-left:-180px;z-index:31;overflow:visible;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .25s,visibility .25s}
body.fanon #mjFan .rod{opacity:1;visibility:visible}
@keyframes mjSway{0%,100%{rotate:-1.8deg}50%{rotate:1.8deg}}
@media (prefers-reduced-motion:reduce){#mjFan .tsw{animation:none}#mjFan *,#mjPlus *,#mjPlus svg{transition:none!important}}
.mjsum .r{display:flex;justify-content:space-between;width:100%;padding:6px 0;border:0;background:none;font:inherit;color:var(--ink);cursor:pointer}
.mjsum .r.t{font-weight:700;font-size:16px;cursor:default}
`;
document.head.appendChild(css);
M.render();
})();

/* tap the bottom bar: paw burst + meow */
(function(){
  /* sounds are decoded once into memory (Web Audio) so fast tapping stays smooth; <audio> is only the fallback */
  const NAMES=['meow','meow2','meow3','meow4','meow5'], bufs=[], els=[];
  let ac=null, src=null, last=-1;
  try{ const AC=window.AudioContext||window.webkitAudioContext; ac=new AC();
    NAMES.forEach((n,i)=>fetch(n+'.mp3').then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).then(b=>{ bufs[i]=b; }).catch(()=>{})); }catch(err){ ac=null; }
  const sound=i=>{
    if(ac&&bufs[i]){ if(ac.state!=='running') ac.resume().catch(()=>{});
      if(src){ try{ src.stop(); }catch(err){} }
      src=ac.createBufferSource(); src.buffer=bufs[i]; src.connect(ac.destination); src.start(); return; }
    els.forEach(a=>a&&a.pause()); const a=els[i]||(els[i]=new Audio(NAMES[i]+'.mp3')); a.currentTime=0; const r=a.play(); if(r) r.catch(()=>{}); };
  const randomMeow=()=>{ let i; do{ i=Math.floor(Math.random()*NAMES.length); }while(i===last); return last=i; };
  const paw='<svg viewBox="-12 -12 24 24" width="28" height="28" fill="#D85A30" aria-hidden="true"><ellipse cy="4" rx="7" ry="6"/><circle cx="-8.5" cy="-3" r="3"/><circle cx="-3.5" cy="-8" r="3"/><circle cx="3.5" cy="-8" r="3"/><circle cx="8.5" cy="-3" r="3"/></svg>';
  /* paw settings, per device */
  const HP='M-26 18C-38 2 -34 -20 -22 -22C-22 -35 -6 -38 -1 -28C4 -39 21 -35 22 -22C35 -20 38 2 26 18';
  const PADS='<path d="M-13 9C-15 -3 -6 -8 0 -8C6 -8 15 -3 13 9C11 17 5 11 0 11C-5 11 -11 17 -13 9Z"/><ellipse cx="-23" cy="-8" rx="5" ry="6.5" transform="rotate(-25 -23 -8)"/><ellipse cx="-10" cy="-21" rx="5.5" ry="7" transform="rotate(-8 -10 -21)"/><ellipse cx="10" cy="-21" rx="5.5" ry="7" transform="rotate(8 10 -21)"/><ellipse cx="23" cy="-8" rx="5" ry="6.5" transform="rotate(25 23 -8)"/>';
  /* skin: base, line, pad, arm = [[colour, dash, offset]], patch = marks on the head */
  const solid=(name,base,pad)=>({name,base,pad,arm:[],patch:''});
  const COLORS=[solid('ขาว','#FFFFFF','#F58CA0'),solid('ส้ม','#E9C384','#F7E3AE'),solid('เทา','#B9B7B4','#F2C3CA'),
    solid('ดำ','#4A423E','#F29CAA'),solid('น้ำตาล','#A9744F','#F1C9B4'),solid('ชมพู','#F7C1CC','#FFF0F2')];
  const tabby=c=>'<path fill="none" stroke="'+c+'" stroke-width="5" stroke-linecap="round" d="M-38 -2Q-28 0 -22 6M-36 14Q-27 14 -22 18M38 -2Q28 0 22 6M36 14Q27 14 22 18M-6 -36L-4 -28M6 -36L4 -28"/>';
  const PATS=[
    {name:'ส้มสลิด',base:'#F2B45A',line:'#A8651F',pad:'#F8C3B4',arm:[['#C9782B','9 22',0]],patch:tabby('#C9782B')},
    {name:'เทาสลิด',base:'#B9B7B4',line:'#5F5B59',pad:'#F2C3CA',arm:[['#6E6A68','9 22',0]],patch:tabby('#6E6A68')},
    {name:'สามสี',base:'#FFFDF8',line:'#8A7564',pad:'#F6B8C1',arm:[['#E9963F','26 70',0],['#4A423E','22 74',-48]],patch:'<path d="M-45 -45H-4C2 -26 -12 -16 -10 -8C-20 2 -30 -4 -45 4Z" fill="#E9963F"/><path d="M45 -45H8C4 -24 20 -20 18 -8C28 4 36 -4 45 0Z" fill="#4A423E"/>'},
    {name:'ลายวัว',base:'#FFFDF8',line:'#8A7564',pad:'#F6B8C1',arm:[['#4A423E','24 46',-14]],patch:'<path d="M-45 -45H-2C8 -24 -8 -14 -20 -14C-30 -12 -30 4 -45 2ZM45 6C28 4 18 18 28 28C34 36 42 30 45 32Z" fill="#4A423E"/>'},
    {name:'ถุงเท้าขาว',base:'#4A423E',head:'#FFFDF8',line:'#2A2320',pad:'#F29CAA',arm:[],patch:''},
    {name:'วิเชียรมาศ',base:'#F3E3C8',head:'#8A6450',line:'#5A3F33',pad:'#5A3F33',arm:[],patch:''}];
  const SOUNDS=['🎲 สุ่ม','เหมียวเดิม','เหมียวใส','แมวน้อย','เหมียวยาว','เหมียวอ้อน','🔇 ปิดเสียง']; /* 0 random, 1-5 one sound, 6 off */
  let cfg={paw:'ขาว',snd:0};
  try{ const c=JSON.parse(localStorage.getItem('mjPawCfg')); if(c&&typeof c.paw==='string') cfg={paw:c.paw,snd:c.snd|0}; }catch(err){}
  const save=()=>{ try{ localStorage.setItem('mjPawCfg',JSON.stringify(cfg)); }catch(err){} };
  const skinOf=k=>/^#[0-9a-f]{6}$/i.test(k)?solid(k,k,'#F7E3AE'):(COLORS.concat(PATS).find(x=>x.name===k)||COLORS[0]);
  let uid=0;
  /* one drawing for both the animation and the settings previews; d is the arm curve */
  const pawArt=(k,d)=>{ const sk=skinOf(k), id='mjk'+(uid++), arm=(c,w,x)=>'<path class="a" d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"'+(x||' stroke-linecap="round"')+'/>';
    return '<defs><clipPath id="'+id+'"><path d="'+HP+'"/></clipPath></defs>'+arm('#231a14',50)
      +'<g class="hd"><path d="'+HP+'" fill="'+(sk.head||sk.base)+'" stroke="#231a14" stroke-width="7" stroke-linejoin="round"/></g>'
      +arm(sk.base,42)+sk.arm.map(a=>arm(a[0],40,' stroke-dasharray="'+a[1]+'" stroke-dashoffset="'+a[2]+'"')).join('')
      +'<g class="hd"><path d="'+HP+'" fill="'+(sk.head||sk.base)+'"/><g clip-path="url(#'+id+')">'+sk.patch+'</g><g fill="'+sk.pad+'">'+PADS+'</g></g>'; };
  const preview=k=>'<svg viewBox="-50 -46 100 115">'+pawArt(k,'M0 130Q-5 66 0 0')+'</svg>';
  function play(){
    if(cfg.snd===6) return;
    try{ sound(cfg.snd>=1&&cfg.snd<=5?cfg.snd-1:randomMeow()); }catch(err){}
  }
  /* settings sheet */
  const css=document.createElement('style');
  css.textContent='#mjSet{position:fixed;inset:0;z-index:60;background:rgba(40,28,18,.45);display:flex;align-items:flex-end;justify-content:center}'
   +'#mjSet .pn{width:100%;max-width:420px;max-height:92vh;overflow:auto;box-sizing:border-box;background:#fff;border:2px solid var(--ink);border-bottom:0;border-radius:28px 28px 0 0;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px));color:var(--ink)}'
   +'#mjSet button{font-family:inherit;color:var(--ink);cursor:pointer}#mjSet .gr{width:44px;height:5px;border-radius:9px;background:#d8cdbf;margin:0 auto 10px}#mjSet .tt{text-align:center;font-weight:700;font-size:16px;margin-bottom:10px}'
   +'#mjSet .stage{height:140px;background:#F1E8D8;border-radius:18px;display:flex;justify-content:center;align-items:flex-end;overflow:hidden}#mjSet .stage svg{width:115px;height:132px;transform-origin:50% 100%;animation:mjBat 2.4s ease-in-out infinite}'
   +'@keyframes mjBat{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(14deg)}}@media (prefers-reduced-motion:reduce){#mjSet .stage svg{animation:none}}'
   +'#mjSet h4{margin:14px 0 8px;font-size:14px}#mjSet .cols{display:flex;justify-content:space-between}#mjSet .sw{width:36px;height:36px;border-radius:50%;border:2px solid var(--ink);padding:0;box-sizing:border-box}'
   +'#mjSet label.sw{display:flex;align-items:center;justify-content:center;background:conic-gradient(#ffb3ba,#ffdfba,#ffffba,#baffc9,#bae1ff,#e0bbff,#ffb3ba);font-weight:700;cursor:pointer;position:relative}#mjSet label input{position:absolute;inset:0;opacity:0;width:100%;height:100%}'
   +'#mjSet .pats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#mjSet .pt{border:2px solid #d8cdbf;background:#FBF6EC;border-radius:14px;padding:5px 2px;font-size:12px}#mjSet .pt svg{display:block;width:100%;height:60px}'
   +'#mjSet .sw.on{box-shadow:0 0 0 2px #fff,0 0 0 5px #E46F3A}#mjSet .pt.on{border-color:#E46F3A;box-shadow:0 0 0 2px #E46F3A;background:#FFF3C4}'
   +'#mjSet .snd{display:flex;flex-wrap:wrap;gap:6px}#mjSet .ch{border:2px solid var(--ink);background:#fff;border-radius:999px;padding:6px 11px;font-size:13px}#mjSet .ch.on{background:#FFE58A;font-weight:700}'
   +'#mjSet .ok{width:100%;margin-top:14px;padding:11px;border:2px solid var(--ink);border-radius:999px;background:#FFE58A;box-shadow:0 2px 0 var(--ink);font-weight:700}';
  document.head.appendChild(css);
  function openSet(){
    const d=document.createElement('div'); d.id='mjSet';
    d.innerHTML='<div class="pn" role="dialog" aria-modal="true" aria-label="ตั้งค่า"><div class="gr"></div><div class="tt">ตั้งค่า</div><div class="stage"></div>'
     +'<h4>สีพื้น</h4><div class="cols">'+COLORS.map(c=>'<button type="button" class="sw" data-p="'+c.name+'" aria-label="'+c.name+'" style="background:'+c.base+'"></button>').join('')+'<label class="sw">+<input type="color" value="#FFFFFF" aria-label="เลือกสีเอง"></label></div>'
     +'<h4>ลายแมว</h4><div class="pats">'+PATS.map(p=>'<button type="button" class="pt" data-p="'+p.name+'">'+preview(p.name)+p.name+'</button>').join('')+'</div>'
     +'<h4>เสียงตอนกด</h4><div class="snd">'+SOUNDS.map((n,i)=>'<button type="button" class="ch" data-s="'+i+'">'+n+'</button>').join('')+'</div>'
     +'<h4>สีแมวตอนโหลดแอพ</h4><canvas class="run" style="display:block;width:150px;height:auto;margin:0 auto 8px"></canvas><div class="cols">'+window.mjCat.COLORS.map(c=>'<button type="button" class="sw" data-c="'+c[1]+'" aria-label="'+c[0]+'" style="background:'+(c[1]||'#16181d')+'"></button>').join('')+'<label class="sw">+<input type="color" class="cat" value="#B48CF2" aria-label="สีแมววิ่งแบบเลือกเอง"></label></div>'
     +'<button type="button" class="ok">เรียบร้อย</button></div>';
    document.body.appendChild(d);
    const col=d.querySelector('input'), lab=d.querySelector('label');
    const cat=d.querySelector('input.cat'), catLab=cat.parentNode; window.mjCat.mount(d.querySelector('canvas.run'));
    const paintCat=()=>{ const v=window.mjCat.get(); d.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===v));
      const own=!window.mjCat.COLORS.some(c=>c[1]===v); catLab.classList.toggle('on',own); if(own) cat.value=v; };
    cat.addEventListener('input',()=>{ window.mjCat.set(cat.value); paintCat(); }); paintCat();
    const paint=()=>{ d.querySelector('.stage').innerHTML=preview(cfg.paw);
      d.querySelectorAll('[data-p]').forEach(b=>b.classList.toggle('on',b.dataset.p===cfg.paw));
      lab.classList.toggle('on',cfg.paw[0]==='#'); if(cfg.paw[0]==='#') col.value=cfg.paw;
      d.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',+b.dataset.s===cfg.snd)); };
    col.addEventListener('input',()=>{ cfg.paw=col.value; save(); paint(); });
    d.addEventListener('click',e=>{
      if(e.target===d||e.target.closest('.ok')){ d.remove(); return; }
      const p=e.target.closest('[data-p]'), n=e.target.closest('[data-s]'), k=e.target.closest('[data-c]');
      if(k){ window.mjCat.set(k.dataset.c); paintCat(); }
      if(p){ cfg.paw=p.dataset.p; save(); paint(); }
      if(n){ cfg.snd=+n.dataset.s; save(); paint(); play(); }
    });
    paint();
  }
  /* one paw bats under the menu, then leaves */
  let raf=0, sv=null;
  function stopPaw(){ cancelAnimationFrame(raf); if(sv){ sv.remove(); sv=null; } }
  function playPaw(){
    stopPaw();
    const NS='http://www.w3.org/2000/svg';
    sv=document.createElementNS(NS,'svg'); sv.id='mjArm'; sv.setAttribute('aria-hidden','true');
    sv.style.cssText='position:fixed;left:0;bottom:env(safe-area-inset-bottom,0px);width:100%;height:240px;z-index:31;pointer-events:none;overflow:visible';
    sv.innerHTML=pawArt(cfg.paw,'');
    document.body.appendChild(sv);
    const hds=sv.querySelectorAll('.hd'), arms=sv.querySelectorAll('.a');
    /* [ms, x from centre, y, tilt]: the paw stays below the toy buttons */
    const K=[[0,35,390,0],[700,35,390,0],[1050,42,232,-8],[1350,42,238,-8],[1500,36,246,-2],[1620,102,184,30],[1800,60,236,6],[2000,58,238,6],[2140,104,182,32],[2320,42,236,-4],[2650,34,244,-10],[2800,2,152,-6],[3000,24,232,-12],[3350,10,240,-18],[3500,-100,182,-38],[3700,-20,236,-22],[3850,-104,184,-40],[4100,-10,232,-10],[4500,35,238,0],[4950,35,390,0]];
    const w=window.innerWidth; let t0=null;
    raf=requestAnimationFrame(function f(now){
      if(t0===null) t0=now;
      const t=Math.min(now-t0,4950); let i=0; while(i<K.length-2&&t>=K[i+1][0]) i++;
      const a=K[i], b=K[i+1]; let u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))); u=u*u*(3-2*u);
      const v=j=>a[j]+(b[j]-a[j])*u, dx=v(1), y0=v(2), x=w/2+dx, y=(y0<300?206+(y0-182)*.62:y0)-120;
      const d='M'+(w/2+38)+' 270Q'+(w/2+38+(dx-38)*.15)+' '+(y+75)+' '+x+' '+(y+4); arms.forEach(e=>e.setAttribute('d',d));
      const tr='translate('+x+' '+y+') rotate('+v(3)+')'; hds.forEach(g=>g.setAttribute('transform',tr));
      if(now-t0<4950) raf=requestAnimationFrame(f); else stopPaw();
    });
  }
  window.addEventListener('click',e=>{
    if(sv&&!(e.target.closest&&e.target.closest('#mjPlus'))) stopPaw(); /* any other tap: paw gone */
    if(e.target.closest&&e.target.closest('#mjGear')){ openSet(); return; }
    const ph=e.target.closest&&e.target.closest('[data-tab],#mjPlus');
    if(!ph) return;
    const plus=ph.id==='mjPlus';
    if(plus){
      const opening=!document.body.classList.contains('fanon');
      stopPaw();
      if(!opening) return;
    }
    play();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if(plus){ playPaw(); return; }
    const box=ph.getBoundingClientRect(), x=e.clientX||box.left+box.width/2, y=e.clientY||box.top+box.height/2;
    if(document.querySelector('.mjpaw')) return; /* one burst at a time */
    for(let i=0;i<10;i++){
      const s=document.createElement('span'); s.className='mjpaw'; s.innerHTML=paw;
      s.style.cssText='position:fixed;left:'+(x-14)+'px;top:'+(y-14)+'px;width:28px;height:28px;pointer-events:none;z-index:9999';
      document.body.appendChild(s);
      const a=3.3+i/9*2.82+Math.random()*.15, d=70+Math.random()*60, dx=Math.cos(a)*d, dy=Math.sin(a)*d, rot=a*57.3+90;
      const at=(k,sc)=>'translate('+dx*k+'px,'+dy*k+'px) rotate('+rot+'deg) scale('+sc+')';
      s.animate([{transform:at(0,.3),opacity:1},{transform:at(.8,1.1),opacity:1,offset:.6},{transform:at(1,.9),opacity:0}],{duration:800,easing:'ease-out',fill:'forwards'});
      setTimeout(()=>s.remove(),850);
    }
  },true);
})();
