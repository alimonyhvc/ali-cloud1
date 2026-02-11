const STORE_KEY="ali_cloud_store_v2";

const DEFAULTS={
  // Off-days: Friday (5) + Saturday (6). JS: 0 Sun..6 Sat
  offDays:[5,6],
  weekStart:0, // Sunday
  strictMode:true,
  weights:{ main:0.60, disc:0.30, pray:0.10 },

  main:[
    {id:"nums",name:"جمع أرقام جديدة",type:"number",target:15,unit:"رقم"},
    {id:"companies",name:"جمع شركات جديدة",type:"number",target:20,unit:"شركة"},
    {id:"wa_send",name:"إرسال واتساب",type:"number",target:10,unit:"رسالة"},
    {id:"calls",name:"إجراء اتصالات",type:"number",target:10,unit:"اتصال"},
    {id:"market",name:"البحث في مواقع البيع والمزادات",type:"bool",target:1,unit:""}
  ],
  disc:[
    {id:"prayer_on_time",name:"الصلاة في وقتها (جميع الصلوات)",type:"bool"},
    {id:"quran5",name:"قراءة 5 صفحات قرآن",type:"bool"},
    {id:"video",name:"مشاهدة فيديو مفيد واحد",type:"bool"},
    {id:"steadiness",name:"الانضباط الذاتي (الاستمرار بعد التعثر)",type:"bool"},
    {id:"no_break",name:"الاستمرار في البحث وعدم الانقطاع",type:"bool"}
  ],
  prayer:{
    countId:"prayers_count",
    sunnah:[
      {id:"sun_fajr2",name:"سُنّة الفجر (2)"},
      {id:"sun_dhuhr6",name:"سُنن الظهر (6)"},
      {id:"sun_maghrib2",name:"سُنّة المغرب (2)"},
      {id:"sun_isha2",name:"سُنّة العشاء (2)"}
    ]
  },

  sideDefaults:[
    {name:"تجهيز قالب البريد + توقيع",desc:""},
    {name:"إرسال 10 إيميلات يوميًا",desc:""},
    {name:"إرسال 10 طلبات LinkedIn يوميًا",desc:""},
    {name:"إعلان جوجل (تحضير/مراجعة)",desc:""}
  ],

  goalsText:"• تثبيت الروتين أسبوعين بدون انقطاع\n• رفع جودة المتابعة والاتصالات\n• بناء قاعدة بيانات قوية\n• تحويل الردود إلى فرص حقيقية (صور/تفاصيل)",
  reasonText:"أبغى أكون قوي… أبغى رزق… أبغى حياة نظيفة…",
  improveRule:{ minPct:75, minStreakDays:14 },
  improvements:[],
  deals:[],
  sideTasks:[],
  logs:{},

  // Rewards / punish
  badges:[], // {id, name, earnedAt}
  penalties:[], // {id, type, dateKey}
  // Reminders times (user-set)
  reminders:{
    enabled:true,
    dailyReview:"21:30",
    shortfall:"22:00",
    prayers:{ fajr:"05:20", dhuhr:"12:15", asr:"15:45", maghrib:"18:15", isha:"19:45" },
    guards:{ morning:"05:40", tenAM:"10:00", tenPM:"22:00", night:"23:20" }
  }
};

function deepMerge(a,b){
  if(b==null) return a;
  if(Array.isArray(a)) return Array.isArray(b)?b:a;
  if(typeof a==="object"){
    const o={...a};
    for(const k of Object.keys(b)){
      o[k]=(k in a)?deepMerge(a[k],b[k]):b[k];
    }
    return o;
  }
  return b;
}
function loadStore(){
  try{
    const raw=localStorage.getItem(STORE_KEY);
    if(!raw) return structuredClone(DEFAULTS);
    return deepMerge(structuredClone(DEFAULTS), JSON.parse(raw));
  }catch{ return structuredClone(DEFAULTS); }
}
function saveStore(){ localStorage.setItem(STORE_KEY, JSON.stringify(store)); }
function qs(id){ return document.getElementById(id); }

function fmtDate(d){
  const y=d.getFullYear();
  const m=String(d.getMonth()+1).padStart(2,"0");
  const dd=String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${dd}`;
}
function parseDateKey(k){ return new Date(k+"T12:00:00"); }
function isOffDay(d){ return store.offDays.includes(d.getDay()); }

function ensureLog(dateKey){
  if(!store.logs[dateKey]){
    store.logs[dateKey]={
      main:{ nums:0, companies:0, wa_send:0, calls:0, market:false },
      disc:{ prayer_on_time:false, quran5:false, video:false, steadiness:false, no_break:false },
      prayers_count:0,
      sunnah:{ sun_fajr2:false, sun_dhuhr6:false, sun_maghrib2:false, sun_isha2:false },
      createdAt: Date.now()
    };
    saveStore();
  }
  return store.logs[dateKey];
}
function todayKey(){ return fmtDate(new Date()); }

function dayTypeLabel(d){
  return isOffDay(d) ? "إجازة شغل" : "يوم عمل";
}

function clamp(n,min,max){ return Math.max(min, Math.min(max, n)); }

function computeDayPct(dateKey){
  const d=parseDateKey(dateKey);
  const log=store.logs[dateKey];
  if(!log){
    if(store.strictMode && !isOffDay(d)){
      return { total:0, mainPct:0, discPct:0, prayPct:0, isOff:false, missing:true };
    }
    return { total:0, mainPct:0, discPct:0, prayPct:0, isOff:isOffDay(d), missing:true };
  }

  // MAIN
  let mainScore=0;
  for(const t of store.main){
    if(t.type==="bool"){
      mainScore += log.main[t.id] ? 1 : 0;
    }else{
      const val=Number(log.main[t.id]||0);
      mainScore += Math.min(val / t.target, 1);
    }
  }
  const mainPct=Math.round((mainScore / store.main.length) * 100);

  // DISC
  let discScore=0;
  for(const t of store.disc) discScore += log.disc[t.id] ? 1 : 0;
  const discPct=Math.round((discScore / store.disc.length) * 100);

  // PRAY COUNT
  const prayVal=clamp(Number(log.prayers_count||0),0,5);
  const prayPct=Math.round((prayVal / 5) * 100);

  // Off-day: remove main weight and renormalize disc+pray
  let w={...store.weights};
  const off=isOffDay(d);
  if(off){
    w.main=0;
    const s=w.disc+w.pray;
    w.disc = s ? (w.disc/s) : 0;
    w.pray = s ? (w.pray/s) : 0;
  }

  const total=Math.round(mainPct*w.main + discPct*w.disc + prayPct*w.pray);
  return { total, mainPct, discPct, prayPct, isOff:off, missing:false };
}

function startOfWeek(d){
  // weekStart Sunday=0
  const day=d.getDay(); // 0..6
  const delta=(day - store.weekStart + 7) % 7;
  const s=new Date(d);
  s.setDate(d.getDate()-delta);
  s.setHours(0,0,0,0);
  return s;
}
function endOfWeek(d){
  const s=startOfWeek(d);
  const e=new Date(s);
  e.setDate(s.getDate()+6);
  e.setHours(23,59,59,999);
  return e;
}

function computeRangePct(from,to){
  let sum=0, count=0;
  const d=new Date(from); d.setHours(0,0,0,0);
  while(d<=to){
    const k=fmtDate(d);
    const r=computeDayPct(k);
    // count days with log, or strict missing workday (0)
    if(!r.missing || (store.strictMode && !r.isOff)){
      sum += r.total;
      count += 1;
    }
    d.setDate(d.getDate()+1);
  }
  return { pct: count? Math.round(sum/count):0, count };
}
function monthKey(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`; }
function prevMonthKey(d){ const p=new Date(d); p.setMonth(d.getMonth()-1); return monthKey(p); }
function computeMonthPct(key){
  const [y,m]=key.split("-").map(Number);
  const from=new Date(y, m-1, 1);
  const to=new Date(y, m, 0, 23,59,59,999);
  return computeRangePct(from,to);
}
function computeStreak(){
  // streak of days >= minPct (requires log; strict missing breaks)
  const min=store.improveRule.minPct;
  const today=new Date(); today.setHours(0,0,0,0);
  let streak=0;
  for(let i=0;i<365;i++){
    const d=new Date(today);
    d.setDate(today.getDate()-i);
    const k=fmtDate(d);
    const r=computeDayPct(k);
    if(!r.missing && r.total>=min) streak += 1;
    else break;
  }
  return streak;
}
function statusFromPct(p){
  if(p>=80) return {text:"ملتزم",cls:"ok"};
  if(p>=50) return {text:"متوسط",cls:"mid"};
  return {text:"مقصّر",cls:"bad"};
}
function setArcPct(p){
  const arc=qs("donutArc");
  const C=351.858;
  arc.style.strokeDashoffset=String(C - (C*(p/100)));
}

function awardBadges(){
  // awarded based on streak thresholds
  const streak=computeStreak();
  const got=(id)=>store.badges.some(b=>b.id===id);
  const add=(id,name)=>{ store.badges.unshift({id,name,earnedAt:Date.now()}); };
  if(streak>=3 && !got("streak3")) add("streak3","ثبات 3 أيام");
  if(streak>=7 && !got("streak7")) add("streak7","ثبات 7 أيام");
  if(streak>=14 && !got("streak14")) add("streak14","ثبات 14 يوم");
  saveStore();
}

function strictCheck(){
  if(!store.strictMode) return;
  const now=new Date();
  const y=new Date(now); y.setDate(now.getDate()-1);
  const k=fmtDate(y);
  const r=computeDayPct(k);
  if(!isOffDay(y) && r.missing){
    const flag="ali_cloud_strict_warn_"+k;
    if(!sessionStorage.getItem(flag)){
      sessionStorage.setItem(flag,"1");
      alert("وضع صارم: أمس كان يوم عمل ولم يتم إدخال أي إنجاز. يُحسب 0% في التقارير.");
    }
  }
}

function buildShortfallMessage(){
  const log=ensureLog(todayKey());
  const missing=[];
  for(const t of store.main){
    if(t.type==="bool"){
      if(!log.main[t.id]) missing.push(t.name);
    }else{
      const v=Number(log.main[t.id]||0);
      if(v < t.target) missing.push(`${t.name} (${v}/${t.target})`);
    }
  }
  // Focus line for "steadiness" without details
  if(!log.disc.steadiness) missing.push("الانضباط الذاتي (تثبيت النفس)");
  return missing.length ? `ناقص: ${missing.slice(0,3).join("، ")}${missing.length>3?"…":""}` : "ممتاز! ما فيه نقص واضح.";
}

// Notifications: best effort (works while app open). APK will do real background.
async function requestNotif(){
  if(!("Notification" in window)) return alert("الإشعارات غير مدعومة هنا.");
  const p=await Notification.requestPermission();
  if(p!=="granted") return alert("لم يتم السماح بالإشعارات.");
  alert("تم تفعيل الإشعارات. (نسخة APK تعطيك إشعارات حتى والتطبيق مقفل)");
}
function scheduleInAppReminders(){
  if(!("Notification" in window) || Notification.permission!=="granted") return;
  if(!store.reminders.enabled) return;

  const now=new Date();
  const toMs=(hhmm)=>{
    const [h,m]=hhmm.split(":").map(Number);
    const t=new Date();
    t.setHours(h,m,0,0);
    let ms=t.getTime()-now.getTime();
    if(ms<0) ms+=24*3600*1000;
    return ms;
  };

  const items=[
    {time:store.reminders.dailyReview, title:"مراجعة اليوم", body:"افتح التطبيق وسجّل إنجازك."},
    {time:store.reminders.shortfall, title:"تنبيه التقصير", body:buildShortfallMessage()},
    {time:store.reminders.prayers.fajr, title:"صلاة الفجر", body:"لا تؤجل."},
    {time:store.reminders.prayers.dhuhr, title:"صلاة الظهر", body:"لا تؤجل."},
    {time:store.reminders.prayers.asr, title:"صلاة العصر", body:"لا تؤجل."},
    {time:store.reminders.prayers.maghrib, title:"صلاة المغرب", body:"لا تؤجل."},
    {time:store.reminders.prayers.isha, title:"صلاة العشاء", body:"لا تؤجل."},
    {time:store.reminders.guards.morning, title:"بداية نظيفة", body:"ابدأ يومك نظيفًا. لا تحمله ثقلًا من أول ساعة."},
    {time:store.reminders.guards.tenAM, title:"حماية 10 صباحًا", body:"البيت + الهاتف = فخ. اخرج أو اشغل نفسك الآن."},
    {time:store.reminders.guards.tenPM, title:"حماية 10 مساءً", body:"أغلق اليوم بقوة."},
    {time:store.reminders.guards.night, title:"قبل النوم", body:"لا تفاوض نفسك… نفّذ خطوة واحدة."}
  ];

  for(const it of items){
    const ms=toMs(it.time);
    setTimeout(()=>{
      try{ new Notification(it.title, {body: it.body}); }catch{}
    }, ms);
  }
}

// Charts
function drawLineChart(canvas, labels, values){
  const ctx=canvas.getContext("2d");
  const W=canvas.width, H=canvas.height;
  ctx.clearRect(0,0,W,H);

  // padding
  const p=28;
  const max=100, min=0;
  const n=values.length;
  const x=(i)=> p + (W-2*p) * (n<=1?0:(i/(n-1)));
  const y=(v)=> p + (H-2*p) * (1 - ((v-min)/(max-min)));

  // grid
  ctx.globalAlpha=0.18;
  ctx.strokeStyle="#94a3b8";
  ctx.lineWidth=1;
  for(let g=0; g<=4; g++){
    const yy = p + (H-2*p) * (g/4);
    ctx.beginPath(); ctx.moveTo(p,yy); ctx.lineTo(W-p,yy); ctx.stroke();
  }
  ctx.globalAlpha=1;

  // line
  ctx.strokeStyle="#2563eb";
  ctx.lineWidth=3;
  ctx.beginPath();
  values.forEach((v,i)=>{
    const xx=x(i), yy=y(v);
    if(i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
  });
  ctx.stroke();

  // points
  ctx.fillStyle="#22c55e";
  values.forEach((v,i)=>{
    const xx=x(i), yy=y(v);
    ctx.beginPath(); ctx.arc(xx,yy,4,0,Math.PI*2); ctx.fill();
  });

  // labels (last)
  ctx.fillStyle="#e5e7eb";
  ctx.font="18px Segoe UI";
  if(n){
    const last=values[n-1];
    ctx.fillText(`${last}%`, W-p-70, y(last)-10);
  }
}
function drawBarChart(canvas, labels, values){
  const ctx=canvas.getContext("2d");
  const W=canvas.width, H=canvas.height;
  ctx.clearRect(0,0,W,H);
  const p=28;
  const max=100;
  const n=values.length;
  const bw = (W-2*p) / (n*1.2);
  const gap = bw*0.2;

  // grid
  ctx.globalAlpha=0.18;
  ctx.strokeStyle="#94a3b8";
  for(let g=0; g<=4; g++){
    const yy = p + (H-2*p) * (g/4);
    ctx.beginPath(); ctx.moveTo(p,yy); ctx.lineTo(W-p,yy); ctx.stroke();
  }
  ctx.globalAlpha=1;

  for(let i=0;i<n;i++){
    const v=values[i];
    const h = (H-2*p) * (v/max);
    const x = p + i*(bw+gap);
    const y = (H-p) - h;

    // color by value
    let fill="#ef4444";
    if(v>=80) fill="#22c55e"; else if(v>=50) fill="#f59e0b"; else fill="#ef4444";
    ctx.fillStyle=fill;
    ctx.fillRect(x,y,bw,h);
  }
}

function getLastNDays(n){
  const out=[];
  const t=new Date(); t.setHours(0,0,0,0);
  for(let i=n-1;i>=0;i--){
    const d=new Date(t); d.setDate(t.getDate()-i);
    out.push(fmtDate(d));
  }
  return out;
}

function renderCharts(){
  const keys14=getLastNDays(14);
  const vals14=keys14.map(k=>computeDayPct(k).total);
  const labels14=keys14.map(k=>k.slice(5));
  drawLineChart(qs("chart14"), labels14, vals14);

  const now=new Date();
  const s=startOfWeek(now);
  const weekKeys=[];
  for(let i=0;i<7;i++){
    const d=new Date(s); d.setDate(s.getDate()+i);
    weekKeys.push(fmtDate(d));
  }
  const valsWeek=weekKeys.map(k=>computeDayPct(k).total);
  const labelsWeek=["أحد","اثن","ثلث","أربع","خميس","جمعة","سبت"];
  drawBarChart(qs("chartWeek"), labelsWeek, valsWeek);
}

function renderDashboard(){
  const tKey=todayKey();
  ensureLog(tKey);
  const day=computeDayPct(tKey);

  const now=new Date();
  const wk=computeRangePct(startOfWeek(now), endOfWeek(now));
  const mk=computeMonthPct(monthKey(now));
  const pmk=computeMonthPct(prevMonthKey(now));

  qs("kpiDay").textContent=`${day.total}%`;
  qs("donutPct").textContent=`${day.total}%`;
  setArcPct(day.total);

  qs("kpiWeek").textContent=`${wk.pct}%`;
  qs("kpiMonth").textContent=`${mk.pct}%`;
  qs("kpiPrevMonth").textContent=`${pmk.pct}%`;

  qs("kpiDayHint").textContent=dayTypeLabel(now);
  qs("kpiWeekHint").textContent=`تم احتساب ${wk.count} يوم`;
  qs("kpiMonthHint").textContent=`تم احتساب ${mk.count} يوم`;
  qs("kpiPrevMonthHint").textContent=`تم احتساب ${pmk.count} يوم`;

  const st=statusFromPct(day.total);
  qs("statusText").textContent=`الحالة: ${st.text}`;
  qs("statusDot").className=`dot ${st.cls}`;

  qs("barMainNum").textContent=`${day.mainPct}%`;
  qs("barDiscNum").textContent=`${day.discPct}%`;
  qs("barPrayNum").textContent=`${day.prayPct}%`;
  qs("barMainFill").style.width=`${day.mainPct}%`;
  qs("barDiscFill").style.width=`${day.discPct}%`;
  qs("barPrayFill").style.width=`${day.prayPct}%`;

  const log=store.logs[tKey];
  const mainDone=store.main.reduce((a,t)=>{
    if(t.type==="bool") return a+(log.main[t.id]?1:0);
    return a+(Number(log.main[t.id]||0)>=t.target?1:0);
  },0);
  const discDone=store.disc.reduce((a,t)=>a+(log.disc[t.id]?1:0),0);
  const prayDone=clamp(Number(log.prayers_count||0),0,5);

  qs("todaySummary").textContent=`اليوم: مهام رئيسية مكتملة ${mainDone}/${store.main.length} — الالتزام ${discDone}/${store.disc.length} — الصلوات ${prayDone}/5`;
  qs("todayLine").textContent=`${tKey} • المنطقة الزمنية: الرياض`;

  // streak
  const streak=computeStreak();
  qs("streakText").textContent=`سلسلة: ${streak} يوم`;

  renderCharts();
}

function renderTasks(){
  const k=todayKey();
  const log=ensureLog(k);

  const mainWrap=qs("mainTasks"); mainWrap.innerHTML="";
  for(const t of store.main){
    const card=document.createElement("div"); card.className="task";
    const meta=(t.type==="bool")?"صح/خطأ":`الهدف: ${t.target} ${t.unit}`;
    card.innerHTML=`
      <div class="taskTop">
        <div><div class="taskTitle">${t.name}</div><div class="taskMeta">${meta}</div></div>
        <div class="smallMuted" id="stat-${t.id}">—</div>
      </div>
      <div class="controls" id="ctrl-${t.id}"></div>
    `;
    mainWrap.appendChild(card);
    const stat=qs(`stat-${t.id}`);
    const ctrl=qs(`ctrl-${t.id}`);

    if(t.type==="bool"){
      ctrl.innerHTML=`<div class="toggle"><div class="switch ${log.main[t.id]?"on":""}" id="sw-${t.id}"></div><div class="smallMuted">${log.main[t.id]?"تم":"لم يتم"}</div></div>`;
      qs(`sw-${t.id}`).addEventListener("click", ()=>{
        log.main[t.id]=!log.main[t.id];
        saveStore(); renderTasks(); renderDashboard();
      });
      stat.textContent=log.main[t.id]?"✔️":"—";
    }else{
      const val=Number(log.main[t.id]||0);
      ctrl.innerHTML=`
        <div class="stepper">
          <button class="btn" data-act="plus">+</button>
          <input class="input" type="number" min="0" value="${val}" />
          <button class="btn" data-act="minus">−</button>
          <span class="smallMuted">من ${t.target}</span>
        </div>
        <button class="btn small" data-act="done">اكتمل</button>
        <button class="btn small" data-act="zero">تصفير</button>
      `;
      const inp=ctrl.querySelector("input");
      const upd=(v)=>{
        log.main[t.id]=Math.max(0, Number(v||0));
        saveStore(); renderTasks(); renderDashboard();
      };
      ctrl.querySelector('[data-act="plus"]').addEventListener("click", ()=>upd(Number(inp.value||0)+1));
      ctrl.querySelector('[data-act="minus"]').addEventListener("click", ()=>upd(Math.max(0, Number(inp.value||0)-1)));
      ctrl.querySelector('[data-act="done"]').addEventListener("click", ()=>upd(t.target));
      ctrl.querySelector('[data-act="zero"]').addEventListener("click", ()=>upd(0));
      inp.addEventListener("change", ()=>upd(inp.value));

      const pct=Math.round(Math.min(val/t.target,1)*100);
      stat.textContent = (val>=t.target) ? `⭐ ${pct}%` : `⚠️ ${pct}%`;
    }
  }

  const discWrap=qs("discTasks"); discWrap.innerHTML="";
  for(const t of store.disc){
    const done=!!log.disc[t.id];
    const card=document.createElement("div"); card.className="task";
    card.innerHTML=`
      <div class="taskTop">
        <div><div class="taskTitle">${t.name}</div><div class="taskMeta">صح/خطأ</div></div>
        <div class="smallMuted">${done?"✔️":"—"}</div>
      </div>
      <div class="controls">
        <div class="toggle">
          <div class="switch ${done?"on":""}" id="disc-${t.id}"></div>
          <div class="smallMuted">${done?"تم":"لم يتم"}</div>
        </div>
      </div>
    `;
    discWrap.appendChild(card);
    qs(`disc-${t.id}`).addEventListener("click", ()=>{
      log.disc[t.id]=!log.disc[t.id];
      // penalty rule: if steadiness unchecked at end of day -> penalty tracked (we only mark when user toggles off)
      if(t.id==="steadiness" && !log.disc[t.id]){
        store.penalties.unshift({id:crypto.randomUUID(), type:"steadiness_off", dateKey:k});
      }
      saveStore(); renderTasks(); renderDashboard();
    });
  }

  // prayers
  const prayWrap=qs("prayerTasks"); prayWrap.innerHTML="";
  const pv=clamp(Number(log.prayers_count||0),0,5);
  const pc=document.createElement("div"); pc.className="task";
  pc.innerHTML=`
    <div class="taskTop">
      <div><div class="taskTitle">عدد الصلوات اليوم</div><div class="taskMeta">الهدف: 5 (يدخل في النسبة)</div></div>
      <div class="smallMuted">${pv}/5</div>
    </div>
    <div class="controls">
      <div class="stepper">
        <button class="btn" id="prayPlus">+</button>
        <input class="input" id="prayVal" type="number" min="0" max="5" value="${pv}" />
        <button class="btn" id="prayMinus">−</button>
        <span class="smallMuted">من 5</span>
      </div>
      <button class="btn small" id="prayAll">اكتمل</button>
      <button class="btn small" id="prayZero">تصفير</button>
    </div>
  `;
  prayWrap.appendChild(pc);
  const setP=(v)=>{ log.prayers_count=clamp(Number(v||0),0,5); saveStore(); renderTasks(); renderDashboard(); };
  qs("prayPlus").addEventListener("click", ()=>setP(pv+1));
  qs("prayMinus").addEventListener("click", ()=>setP(pv-1));
  qs("prayAll").addEventListener("click", ()=>setP(5));
  qs("prayZero").addEventListener("click", ()=>setP(0));
  qs("prayVal").addEventListener("change", (e)=>setP(e.target.value));

  for(const s of store.prayer.sunnah){
    const done=!!log.sunnah[s.id];
    const card=document.createElement("div"); card.className="task";
    card.innerHTML=`
      <div class="taskTop">
        <div><div class="taskTitle">${s.name}</div><div class="taskMeta">متابعة فقط (لا تؤثر)</div></div>
        <div class="smallMuted">${done?"✔️":"—"}</div>
      </div>
      <div class="controls">
        <div class="toggle">
          <div class="switch ${done?"on":""}" id="sun-${s.id}"></div>
          <div class="smallMuted">${done?"تم":"لم يتم"}</div>
        </div>
      </div>
    `;
    prayWrap.appendChild(card);
    qs(`sun-${s.id}`).addEventListener("click", ()=>{
      log.sunnah[s.id]=!log.sunnah[s.id];
      saveStore(); renderTasks(); renderDashboard();
    });
  }
}

let editingDealId=null;
function openDeal(id){
  editingDealId=id;
  const isEdit=!!id;
  qs("dealModalTitle").textContent=isEdit?"تعديل صفقة/فرصة":"إضافة صفقة/فرصة";
  qs("dealDelete").style.display=isEdit?"inline-flex":"none";
  const d=isEdit?store.deals.find(x=>x.id===id):null;
  qs("dealType").value=d?.type||"سكراب";
  qs("dealStatus").value=d?.status||"فرصة";
  qs("dealDesc").value=d?.desc||"";
  qs("dealBuy").value=(d?.buy??"");
  qs("dealSell").value=(d?.sell??"");
  qs("dealNotes").value=d?.notes||"";
  qs("dealModal").style.display="flex";
}
function saveDeal(){
  const type=qs("dealType").value, status=qs("dealStatus").value;
  const desc=qs("dealDesc").value.trim();
  const buy=Number(qs("dealBuy").value||0), sell=Number(qs("dealSell").value||0);
  const notes=qs("dealNotes").value.trim();
  const profit=sell-buy;
  if(editingDealId){
    Object.assign(store.deals.find(x=>x.id===editingDealId),{type,status,desc,buy,sell,profit,notes});
  }else{
    store.deals.unshift({id:crypto.randomUUID(),type,status,desc,buy,sell,profit,notes,createdAt:Date.now()});
  }
  saveStore(); qs("dealModal").style.display="none"; renderDeals();
}
function deleteDeal(){
  if(!editingDealId) return;
  if(!confirm("تأكيد حذف السجل؟")) return;
  store.deals=store.deals.filter(x=>x.id!==editingDealId);
  saveStore(); qs("dealModal").style.display="none"; renderDeals();
}
function renderDeals(){
  const list=qs("dealsList"); list.innerHTML="";
  let sum=0;
  for(const d of store.deals){
    sum += Number(d.profit||0);
    const profit=Number(d.profit||0);
    const pColor=profit>0?"var(--ok)":(profit<0?"var(--danger)":"var(--muted)");
    const card=document.createElement("div"); card.className="task";
    card.innerHTML=`
      <div class="taskTop">
        <div><div class="taskTitle">${d.type} • ${d.status}</div><div class="taskMeta">${d.desc||"—"}</div></div>
        <div class="smallMuted" style="color:${pColor};font-weight:1000">${profit.toLocaleString()} ر.س</div>
      </div>
      <div class="smallMuted">${new Date(d.createdAt).toLocaleDateString("ar-SA")} • شراء: ${(d.buy||0).toLocaleString()} • بيع: ${(d.sell||0).toLocaleString()}</div>
      <div class="controls"><button class="btn small" data-id="${d.id}">تعديل</button></div>
    `;
    list.appendChild(card);
    card.querySelector("button").addEventListener("click", ()=>openDeal(d.id));
  }
  qs("sumProfit").textContent=sum.toLocaleString();
  qs("sumDeals").textContent=store.deals.length.toLocaleString();
}

let editingSideId=null;
function openSide(id){
  editingSideId=id;
  const isEdit=!!id;
  qs("sideModalTitle").textContent=isEdit?"تعديل مهمة جانبية":"إضافة مهمة جانبية";
  qs("sideDelete").style.display=isEdit?"inline-flex":"none";
  const s=isEdit?store.sideTasks.find(x=>x.id===id):null;
  qs("sideName").value=s?.name||"";
  qs("sideDesc").value=s?.desc||"";
  qs("sideModal").style.display="flex";
}
function saveSide(){
  const name=qs("sideName").value.trim();
  if(!name) return alert("اكتب اسم المهمة");
  const desc=qs("sideDesc").value.trim();
  if(editingSideId){
    Object.assign(store.sideTasks.find(x=>x.id===editingSideId),{name,desc});
  }else{
    store.sideTasks.unshift({id:crypto.randomUUID(),name,desc,done:false,createdAt:Date.now()});
  }
  saveStore(); qs("sideModal").style.display="none"; renderSide();
}
function deleteSide(){
  if(!editingSideId) return;
  if(!confirm("تأكيد حذف المهمة؟")) return;
  store.sideTasks=store.sideTasks.filter(x=>x.id!==editingSideId);
  saveStore(); qs("sideModal").style.display="none"; renderSide();
}
function renderSide(){
  const list=qs("sideList"); list.innerHTML="";
  if(!store.sideTasks.length){
    const p=document.createElement("div"); p.className="smallMuted"; p.textContent="لا توجد مهام جانبية بعد.";
    list.appendChild(p);
  }else{
    for(const it of store.sideTasks){
      const card=document.createElement("div"); card.className="task";
      card.innerHTML=`
        <div class="taskTop">
          <div><div class="taskTitle">${it.name}</div><div class="taskMeta">${it.desc||""}</div></div>
          <div class="smallMuted">${it.done?"✔️":"—"}</div>
        </div>
        <div class="controls">
          <div class="toggle"><div class="switch ${it.done?"on":""}" data-side="${it.id}"></div><div class="smallMuted">${it.done?"تم":"لم يتم"}</div></div>
          <button class="btn small" data-edit="${it.id}">تعديل</button>
        </div>
      `;
      list.appendChild(card);
      card.querySelector("[data-side]").addEventListener("click",(e)=>{
        const id=e.currentTarget.getAttribute("data-side");
        const obj=store.sideTasks.find(x=>x.id===id);
        obj.done=!obj.done;
        saveStore(); renderSide();
      });
      card.querySelector("[data-edit]").addEventListener("click",(e)=> openSide(e.currentTarget.getAttribute("data-edit")));
    }
  }
}

function renderGoals(){
  qs("goalsText").textContent=store.goalsText;
  qs("reasonText").textContent=store.reasonText;

  const streak=computeStreak();
  const r=store.improveRule;
  qs("improveRule").textContent=`شرط فتح التحسينات: ≥ ${r.minPct}% لمدة ${r.minStreakDays} يوم متواصل`;
  const ok=streak>=r.minStreakDays;
  qs("improveLock").textContent= ok?`✅ مفتوح — التزامك الحالي: ${streak} يوم`:`🔒 مقفول — التزامك الحالي: ${streak} يوم (تحتاج ${r.minStreakDays})`;
  qs("btnAddImprove").disabled=!ok;
  qs("btnAddImprove").className = ok ? "btn small primary" : "btn small primary disabled";

  const list=qs("improveList"); list.innerHTML="";
  if(!store.improvements.length){
    const p=document.createElement("div"); p.className="smallMuted"; p.textContent="لا توجد تحسينات مسجلة بعد.";
    list.appendChild(p);
  }else{
    for(const it of store.improvements){
      const card=document.createElement("div"); card.className="task";
      card.innerHTML=`
        <div class="taskTop">
          <div><div class="taskTitle">${it.name}</div><div class="taskMeta">${it.desc||""}</div></div>
          <div class="smallMuted">${it.done?"✔️":"—"}</div>
        </div>
        <div class="controls">
          <div class="toggle"><div class="switch ${it.done?"on":""}" data-imp="${it.id}"></div><div class="smallMuted">${it.done?"تم":"لم يتم"}</div></div>
          <button class="btn small danger" data-del="${it.id}">حذف</button>
        </div>
      `;
      list.appendChild(card);
      card.querySelector("[data-imp]").addEventListener("click",(e)=>{
        const id=e.currentTarget.getAttribute("data-imp");
        const obj=store.improvements.find(x=>x.id===id);
        obj.done=!obj.done;
        saveStore(); renderGoals();
      });
      card.querySelector("[data-del]").addEventListener("click",(e)=>{
        const id=e.currentTarget.getAttribute("data-del");
        store.improvements=store.improvements.filter(x=>x.id!==id);
        saveStore(); renderGoals();
      });
    }
  }
}
function addImprove(name, desc){
  store.improvements.unshift({id:crypto.randomUUID(), name, desc, done:false, createdAt:Date.now()});
  saveStore();
}

function renderCalendar(){
  const [y,m]=store.uiCal.split("-").map(Number);
  const first=new Date(y, m-1, 1);
  const last=new Date(y, m, 0);
  qs("calTitle").textContent = first.toLocaleDateString("ar-SA", {year:"numeric", month:"long"});

  // DOW labels with week start Sunday
  const dows=["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
  const dowWrap=qs("calDow");
  dowWrap.innerHTML="";
  for(const d of dows){
    const el=document.createElement("div");
    el.className="calDow";
    el.textContent=d;
    dowWrap.appendChild(el);
  }

  // grid
  const grid=qs("calGrid"); grid.innerHTML="";
  const startDay = first.getDay(); // 0..6
  // add blanks
  for(let i=0;i<startDay;i++){
    const blank=document.createElement("div");
    blank.className="dayCell skip";
    blank.style.opacity=".35";
    blank.innerHTML = `<div class="d">—</div><div class="p"></div>`;
    grid.appendChild(blank);
  }

  for(let day=1; day<=last.getDate(); day++){
    const d=new Date(y, m-1, day);
    const key=fmtDate(d);
    const r=computeDayPct(key);
    const cell=document.createElement("div");
    cell.className="dayCell";
    if(isOffDay(d)) cell.classList.add("off");

    let cls="mid";
    if(r.total>=80) cls="ok";
    else if(r.total>=50) cls="mid";
    else cls="bad";
    cell.classList.add(cls);

    // missing & off-days: show dashed if missing (no log)
    if(r.missing && !store.strictMode && !isOffDay(d)){
      cell.classList.add("skip");
    }

    cell.innerHTML = `<div class="d">${day}</div><div class="p">${r.total}%</div>`;
    cell.addEventListener("click", ()=> openDayDetails(key));
    grid.appendChild(cell);
  }
}

function openDayDetails(key){
  const r=computeDayPct(key);
  const d=parseDateKey(key);
  const log=store.logs[key];
  const off=isOffDay(d);

  const parts=[];
  parts.push(`التاريخ: ${key}`);
  parts.push(`النوع: ${off ? "إجازة شغل (جمعة/سبت)" : "يوم عمل"}`);
  parts.push(`النسبة: ${r.total}% (رئيسية ${r.mainPct} / التزام ${r.discPct} / صلوات ${r.prayPct})`);
  if(!log){
    parts.push("لا يوجد إدخال لهذا اليوم.");
  }else{
    // main summary
    const mainLines=store.main.map(t=>{
      if(t.type==="bool") return `${t.name}: ${log.main[t.id]?"تم":"لم يتم"}`;
      return `${t.name}: ${Number(log.main[t.id]||0)}/${t.target}`;
    });
    const discLines=store.disc.map(t=>`${t.name}: ${log.disc[t.id]?"تم":"لم يتم"}`);
    parts.push("—");
    parts.push("المهام الرئيسية:");
    parts.push(mainLines.join("\n"));
    parts.push("—");
    parts.push("الالتزام:");
    parts.push(discLines.join("\n"));
    parts.push("—");
    parts.push(`الصلوات: ${clamp(Number(log.prayers_count||0),0,5)}/5`);
  }

  qs("dayModalTitle").textContent="تفاصيل اليوم";
  qs("dayModalBody").textContent=parts.join("\n");
  qs("dayModal").style.display="flex";
}

function exportBackup(){
  const blob=new Blob([JSON.stringify(store,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");
  a.href=url;
  a.download=`ali-cloud-backup-${todayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  qs("backupStatus").textContent="✅ تم تصدير الملف.";
}
function importBackup(file){
  const r=new FileReader();
  r.onload=()=>{
    try{
      store=deepMerge(structuredClone(DEFAULTS), JSON.parse(String(r.result||"{}")));
      saveStore();
      qs("backupStatus").textContent="✅ تم الاستيراد بنجاح.";
      refreshAll();
    }catch{ alert("ملف غير صالح"); }
  };
  r.readAsText(file);
}

function openSettings(){
  const rm=store.reminders;
  qs("tDailyReview").value=rm.dailyReview;
  qs("tShortfall").value=rm.shortfall;
  qs("tFajr").value=rm.prayers.fajr;
  qs("tDhuhr").value=rm.prayers.dhuhr;
  qs("tAsr").value=rm.prayers.asr;
  qs("tMaghrib").value=rm.prayers.maghrib;
  qs("tIsha").value=rm.prayers.isha;
  qs("tGuardNight").value=rm.guards.night;
  qs("tGuardMorning").value=rm.guards.morning;
  qs("tGuard10").value=rm.guards.tenAM;
  qs("tGuard22").value=rm.guards.tenPM;

  qs("swStrict").className = "switch" + (store.strictMode ? " on": "");
  qs("strictLabel").textContent = store.strictMode ? "مفعّل" : "غير مفعّل";
  qs("settingsModal").style.display="flex";
}
function saveSettings(){
  store.reminders.dailyReview=qs("tDailyReview").value;
  store.reminders.shortfall=qs("tShortfall").value;
  store.reminders.prayers.fajr=qs("tFajr").value;
  store.reminders.prayers.dhuhr=qs("tDhuhr").value;
  store.reminders.prayers.asr=qs("tAsr").value;
  store.reminders.prayers.maghrib=qs("tMaghrib").value;
  store.reminders.prayers.isha=qs("tIsha").value;
  store.reminders.guards.night=qs("tGuardNight").value;
  store.reminders.guards.morning=qs("tGuardMorning").value;
  store.reminders.guards.tenAM=qs("tGuard10").value;
  store.reminders.guards.tenPM=qs("tGuard22").value;
  saveStore();
  qs("settingsModal").style.display="none";
  alert("✅ تم حفظ الأوقات. (نسخة APK ستفعّلها كإشعارات حقيقية بالخلفية)");
  scheduleInAppReminders();
}
function toggleStrict(){
  store.strictMode=!store.strictMode;
  qs("swStrict").className = "switch" + (store.strictMode ? " on": "");
  qs("strictLabel").textContent = store.strictMode ? "مفعّل" : "غير مفعّل";
  saveStore();
}

function openSOS(){
  qs("sosReason").textContent=store.reasonText || "—";
  qs("sosStep").textContent="اختر خطوة واحدة الآن.";
  qs("sosTimer").textContent="01:30";
  qs("sosModal").style.display="flex";

  // timer
  clearInterval(window.__sosInt);
  let left=90;
  window.__sosInt=setInterval(()=>{
    left-=1;
    const mm=String(Math.floor(left/60)).padStart(2,"0");
    const ss=String(left%60).padStart(2,"0");
    qs("sosTimer").textContent=`${mm}:${ss}`;
    if(left<=0){
      clearInterval(window.__sosInt);
      qs("sosStep").textContent="انتهى الوقت… الآن نفّذ خطوة صغيرة وارجع تسجّل يومك.";
    }
  },1000);
}
function closeSOS(){
  clearInterval(window.__sosInt);
  qs("sosModal").style.display="none";
}
function sosPickStep(text){
  qs("sosStep").textContent=`✅ اخترت: ${text}. نفّذها الآن.`;
}

function setupTabs(){
  const map={dashboard:"sec-dashboard",tasks:"sec-tasks",side:"sec-side",deals:"sec-deals",goals:"sec-goals"};
  document.querySelectorAll(".tabBtn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".tabBtn").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      const tab=btn.getAttribute("data-tab");
      document.querySelectorAll(".section").forEach(s=>s.classList.remove("active"));
      qs(map[tab]).classList.add("active");
      if(tab==="dashboard") { renderDashboard(); renderCalendar(); }
      if(tab==="tasks") renderTasks();
      if(tab==="side") renderSide();
      if(tab==="deals") renderDeals();
      if(tab==="goals") renderGoals();
    });
  });
}

function initDefaults(){
  // side tasks initialize once
  if(!store.sideTasks || !store.sideTasks.length){
    store.sideTasks = (store.sideDefaults||[]).map(x=>({id:crypto.randomUUID(), name:x.name, desc:x.desc, done:false, createdAt:Date.now()}));
  }
  // calendar ui state
  if(!store.uiCal){
    const now=new Date();
    store.uiCal = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  }
  saveStore();
}

function setupModals(){
  const close=(id)=>{ qs(id).style.display="none"; };
  const open=(id)=>{ qs(id).style.display="flex"; };

  // day modal
  qs("dayModalClose").addEventListener("click", ()=>close("dayModal"));
  qs("dayModal").addEventListener("click", (e)=>{ if(e.target===qs("dayModal")) close("dayModal"); });

  // deal modal
  qs("btnAddDeal").addEventListener("click", ()=>openDeal(null));
  qs("dealCancel").addEventListener("click", ()=>close("dealModal"));
  qs("dealSave").addEventListener("click", saveDeal);
  qs("dealDelete").addEventListener("click", deleteDeal);
  qs("dealModal").addEventListener("click", (e)=>{ if(e.target===qs("dealModal")) close("dealModal"); });

  // side modal
  qs("btnAddSide").addEventListener("click", ()=>openSide(null));
  qs("sideCancel").addEventListener("click", ()=>close("sideModal"));
  qs("sideSave").addEventListener("click", saveSide);
  qs("sideDelete").addEventListener("click", deleteSide);
  qs("sideModal").addEventListener("click", (e)=>{ if(e.target===qs("sideModal")) close("sideModal"); });

  // goals modal
  qs("btnEditGoals").addEventListener("click", ()=>{
    qs("goalsInput").value=store.goalsText||"";
    open("goalsModal");
  });
  qs("goalsCancel").addEventListener("click", ()=>close("goalsModal"));
  qs("goalsSave").addEventListener("click", ()=>{
    store.goalsText=qs("goalsInput").value||"";
    saveStore(); renderGoals(); close("goalsModal");
  });
  qs("goalsModal").addEventListener("click", (e)=>{ if(e.target===qs("goalsModal")) close("goalsModal"); });

  // reason modal
  qs("btnEditReason").addEventListener("click", ()=>{
    qs("reasonInput").value=store.reasonText||"";
    open("reasonModal");
  });
  qs("reasonCancel").addEventListener("click", ()=>close("reasonModal"));
  qs("reasonSave").addEventListener("click", ()=>{
    store.reasonText=qs("reasonInput").value||"";
    saveStore(); renderGoals(); close("reasonModal");
  });
  qs("reasonModal").addEventListener("click", (e)=>{ if(e.target===qs("reasonModal")) close("reasonModal"); });

  // improvements modal
  qs("btnAddImprove").addEventListener("click", ()=>{
    qs("impName").value=""; qs("impDesc").value="";
    qs("impModal").style.display="flex";
  });
  qs("impCancel").addEventListener("click", ()=>close("impModal"));
  qs("impSave").addEventListener("click", ()=>{
    const name=qs("impName").value.trim();
    if(!name) return alert("اكتب اسم التحسين");
    addImprove(name, qs("impDesc").value.trim());
    renderGoals(); close("impModal");
  });
  qs("impModal").addEventListener("click", (e)=>{ if(e.target===qs("impModal")) close("impModal"); });

  // settings modal
  qs("btnOpenSettings").addEventListener("click", openSettings);
  qs("settingsCancel").addEventListener("click", ()=>close("settingsModal"));
  qs("settingsSave").addEventListener("click", saveSettings);
  qs("settingsModal").addEventListener("click", (e)=>{ if(e.target===qs("settingsModal")) close("settingsModal"); });
  qs("swStrict").addEventListener("click", toggleStrict);

  // SOS modal
  qs("btnSOS").addEventListener("click", openSOS);
  qs("sosClose").addEventListener("click", closeSOS);
  qs("sosDone").addEventListener("click", ()=>{
    // mark "steadiness" as true to reinforce continuing, without details
    const k=todayKey();
    const log=ensureLog(k);
    log.disc.steadiness = true;
    saveStore();
    closeSOS();
    alert("✅ ممتاز. الآن افتح صفحة المهام وسجّل إنجازك.");
    renderTasks(); renderDashboard(); renderCalendar();
  });
  qs("sosModal").addEventListener("click", (e)=>{ if(e.target===qs("sosModal")) closeSOS(); });
  qs("sosWudu").addEventListener("click", ()=>sosPickStep("وضوء"));
  qs("sosMove").addEventListener("click", ()=>sosPickStep("الخروج من الغرفة"));
  qs("sosPush").addEventListener("click", ()=>sosPickStep("20 حركة"));
}

function setupCalendarNav(){
  const shift=(delta)=>{
    const [y,m]=store.uiCal.split("-").map(Number);
    const d=new Date(y, m-1, 1);
    d.setMonth(d.getMonth()+delta);
    store.uiCal = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
    saveStore();
    renderCalendar();
  };
  qs("calPrev").addEventListener("click", ()=>shift(-1));
  qs("calNext").addEventListener("click", ()=>shift(1));
  qs("calNow").addEventListener("click", ()=>{
    const now=new Date();
    store.uiCal = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
    saveStore();
    renderCalendar();
  });
}

function refreshAll(){
  renderDashboard();
  renderCalendar();
  renderTasks();
  renderSide();
  renderDeals();
  renderGoals();
}

function setupBackupAndNotif(){
  qs("btnPerm").addEventListener("click", requestNotif);
  qs("btnExport").addEventListener("click", exportBackup);
  qs("importFile").addEventListener("change", (e)=>{
    const f=e.target.files?.[0];
    if(f) importBackup(f);
  });
}

function setupPWA(){
  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("./sw.js").catch(()=>{});
  }
}

let store=loadStore();
initDefaults();
ensureLog(todayKey());

document.addEventListener("DOMContentLoaded", ()=>{
  setupPWA();
  setupTabs();
  setupModals();
  setupCalendarNav();
  setupBackupAndNotif();

  strictCheck();
  awardBadges();
  refreshAll();

  scheduleInAppReminders();
});