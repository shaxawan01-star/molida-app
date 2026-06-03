import { useState, useMemo, useEffect, useRef, useCallback } from "react";

// ─── Data & Constants ─────────────────────────────────────────────────────────
const MONTHS = ["کانوونی دووەم","شوبات","ئازار","نیسان","ئایار","حوزەیران","تەممووز","ئاب","ئەیلوول","تشرینی یەکەم","تشرینی دووەم","کانوونی یەکەم"];
const YEARS = [2026,2027,2028,2029,2030,2031,2032,2033,2034,2035,2036,2037,2038,2039,2040];

const DEF_TENANTS = {
  salah:{label:"صلاح",color:"#0f766e",streets:["کۆڵانی ١","کۆڵانی ٢","کۆڵانی ٣"],tenants:[
    {id:1,name:"ئەحمەد کەریم",phone:"0750-111-2233",address:"کۆڵانی ١، خانوو ٥",street:"کۆڵانی ١",ampere:3},
    {id:2,name:"سامی عەلی",phone:"0770-222-3344",address:"کۆڵانی ١، خانوو ١٢",street:"کۆڵانی ١",ampere:5},
    {id:3,name:"فاروق حەسەن",phone:"0780-333-4455",address:"کۆڵانی ٢، خانوو ٣",street:"کۆڵانی ٢",ampere:2},
    {id:4,name:"نادیا ئومەر",phone:"0750-444-5566",address:"کۆڵانی ٢، خانوو ٨",street:"کۆڵانی ٢",ampere:4},
    {id:5,name:"کاوەی باکر",phone:"0770-555-6677",address:"کۆڵانی ٣، خانوو ١",street:"کۆڵانی ٣",ampere:3},
  ]},
  numan:{label:"نعمان",color:"#1d4ed8",streets:["کۆڵانی A","کۆڵانی B","کۆڵانی C"],tenants:[
    {id:6,name:"زانا محمد",phone:"0750-666-7788",address:"کۆڵانی A، خانوو ٢",street:"کۆڵانی A",ampere:5},
    {id:7,name:"شێرکۆ جەلال",phone:"0780-777-8899",address:"کۆڵانی A، خانوو ٩",street:"کۆڵانی A",ampere:3},
    {id:8,name:"هێرۆ ئیبراهیم",phone:"0750-888-9900",address:"کۆڵانی B، خانوو ٤",street:"کۆڵانی B",ampere:2},
    {id:9,name:"ڕێبین سەعید",phone:"0770-999-0011",address:"کۆڵانی C، خانوو ٧",street:"کۆڵانی C",ampere:6},
  ]},
  abas:{label:"عباس",color:"#7c3aed",streets:[],tenants:[
    {id:10,name:"لاوەنج ئازاد",phone:"0750-101-2020",address:"شەقامی ١، ژمارە ٣",street:"",ampere:4},
    {id:11,name:"دلنیا ئەحمەد",phone:"0770-202-3030",address:"شەقامی ٢، ژمارە ٦",street:"",ampere:3},
    {id:12,name:"ئارام کەریم",phone:"0780-303-4040",address:"شەقامی ٣، ژمارە ١١",street:"",ampere:5},
  ]},
  ayad:{label:"ئەیاد",color:"#b45309",streets:[],tenants:[
    {id:13,name:"بێریڤان حەمید",phone:"0750-404-5050",address:"ناوچەی شرق، خانوو ٢",street:"",ampere:3},
    {id:14,name:"سەرگەل یوسف",phone:"0770-505-6060",address:"ناوچەی شرق، خانوو ٨",street:"",ampere:5},
  ]},
  tahsin:{label:"تحسین",color:"#be185d",streets:[],tenants:[
    {id:15,name:"ڕوناک عومەر",phone:"0750-606-7070",address:"ناحیەی نوێ، خانوو ٤",street:"",ampere:4},
    {id:16,name:"هاوژین سەلیم",phone:"0780-707-8080",address:"ناحیەی نوێ، خانوو ٩",street:"",ampere:2},
    {id:17,name:"ئاوات رزگار",phone:"0770-808-9090",address:"ناحیەی نوێ، خانوو ١٣",street:"",ampere:6},
  ]}
};

// ─── RBAC Users (dynamic — saved in localStorage) ────────────────────────────
const DEFAULT_USERS = [
  {id:"owner",  username:"خاوەن",        password:"6Shaxawan9",  role:"owner", section:null,     avatar:"👑"},
  {id:"admin1", username:"ئادمین صلاح",  password:"Salah2022",   role:"admin", section:"salah",  avatar:"🟢"},
  {id:"admin2", username:"ئادمین نعمان", password:"Numan2000",   role:"admin", section:"numan",  avatar:"🔵"},
  {id:"admin3", username:"ئادمین عباس",  password:"Abas2002",    role:"admin", section:"abas",   avatar:"🟣"},
  {id:"admin4", username:"ئادمین ئەیاد", password:"Ayad1999",    role:"admin", section:"ayad",   avatar:"🟠"},
  {id:"admin5", username:"ئادمین تحسین", password:"Ta7sin2011",  role:"admin", section:"tahsin", avatar:"🔴"},
];
// Loaded from localStorage so owner can add/delete/edit admins at runtime
let USERS = (() => { try { const v=localStorage.getItem("molida_users"); return v?JSON.parse(v):DEFAULT_USERS; } catch{ return DEFAULT_USERS; } })();
const saveUsers = (u) => { USERS=u; try{ localStorage.setItem("molida_users",JSON.stringify(u)); }catch{} };

const PERMS = {
  deleteTenant:["owner"], deleteStreet:["owner"], deleteExpense:["owner"],
  deleteGas:["owner"], updatePrice:["owner"],
  viewGas:["owner"], viewExpenses:["owner"],
  addTenant:["owner","admin"], editTenant:["owner","admin"],
  recordPayment:["owner","admin"], addExpense:["owner"],
  addGas:["owner"], addStreet:["owner","admin"],
};
const can = (role, action) => (PERMS[action]||[]).includes(role);

// ─── 14-day log expiry ────────────────────────────────────────────────────────
const FOURTEEN_DAYS = 14 * 24 * 60 * 60 * 1000;
const purgeLogs = logs => logs.filter(l => (Date.now() - l.ts) < FOURTEEN_DAYS);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fN = n => n ? n.toLocaleString() : "0";
const fK = n => { if(!n) return "0"; if(n>=1000) return (n/1000)+"K"; return String(n); };
const fT = ts => { if(!ts) return ""; const d=new Date(ts); return d.toLocaleTimeString("ar-IQ",{hour:"2-digit",minute:"2-digit"})+" "+d.toLocaleDateString("ar-IQ",{month:"short",day:"numeric"}); };

const buildPrices = () => { const p={}; YEARS.forEach(y=>MONTHS.forEach((_,mi)=>{ p[`${y}-${mi}`]={salah:0,numan:0,abas:0,ayad:0,tahsin:0}; })); return p; };

// ─── Persistent store (localStorage) ─────────────────────────────────────────
const LS = {
  get: (key, fallback) => { try { const v=localStorage.getItem("molida_"+key); return v?JSON.parse(v):fallback; } catch{ return fallback; } },
  set: (key, val)      => { try { localStorage.setItem("molida_"+key, JSON.stringify(val)); } catch{} },
};
let _store = {
  tenants:  LS.get("tenants",  JSON.parse(JSON.stringify(DEF_TENANTS))),
  payments: LS.get("payments", {}),
  prices:   LS.get("prices",   buildPrices()),
  expenses: LS.get("expenses", {}),
  gas:      LS.get("gas",      []),
  logs:     LS.get("logs",     []),
};

// ─── Firebase REST API Sync (بەبێ هیچ library) ───────────────────────────────
const FB_PROJECT = "shaxawan";
const FB_KEY     = "AIzaSyAuyO_JZxaAX16S0gqQQ0XyP6CsIfnPqd0";
const FB_BASE    = `https://firestore.googleapis.com/v1/projects/${FB_PROJECT}/databases/(default)/documents`;

// Convert JS value → Firestore field value format
function toFV(val) {
  if(val === null || val === undefined) return {nullValue: null};
  if(typeof val === "boolean") return {booleanValue: val};
  if(typeof val === "number")  return {doubleValue: val};
  if(typeof val === "string")  return {stringValue: val};
  if(Array.isArray(val))       return {arrayValue: {values: val.map(toFV)}};
  if(typeof val === "object")  return {mapValue: {fields: Object.fromEntries(Object.entries(val).map(([k,v])=>[k,toFV(v)]))}};
  return {stringValue: String(val)};
}

// Write one document to Firestore via REST
async function fsWrite(coll, docId, data) {
  if(!navigator.onLine) return;
  const safeId = docId.replace(/[^a-zA-Z0-9_-]/g,"_");
  const fields = Object.fromEntries(Object.entries(data).map(([k,v])=>[k,toFV(v)]));
  try {
    await fetch(`${FB_BASE}/${coll}/${safeId}?key=${FB_KEY}`, {
      method: "PATCH",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({fields}),
    });
  } catch(e) { /* ئۆفڵاین — چەتر نییە */ }
}

// Push entire store to Firestore
async function pushToFirebase(collName, data) {
  if(!navigator.onLine) return;
  try {
    if(collName === "tenants") {
      for(const [sec, sd] of Object.entries(data))
        await fsWrite("tenants", sec, {label:sd.label, color:sd.color, streets:JSON.stringify(sd.streets||[]), tenants:JSON.stringify(sd.tenants||[])});
    } else if(collName === "payments") {
      for(const [k,v] of Object.entries(data))
        await fsWrite("payments", k, {key:k, paid:v.paid||0});
    } else if(collName === "prices") {
      for(const [k,v] of Object.entries(data)) {
        if(v && Object.values(v).some(x=>x>0))
          await fsWrite("prices", k, {key:k, data:JSON.stringify(v)});
      }
    } else if(collName === "expenses") {
      for(const [k,v] of Object.entries(data))
        if(v && v.length) await fsWrite("expenses", k, {key:k, data:JSON.stringify(v)});
    } else if(collName === "gas") {
      for(const g of data) await fsWrite("gas", String(g.id), g);
    } else if(collName === "logs") {
      for(const l of data.slice(0,50)) await fsWrite("logs", String(l.ts), {actor:l.actor||"",action:l.action||"",label:l.label||"",section:l.section||"",ts:l.ts||0});
    }
  } catch(e) { console.warn("sync err:", collName, e.message); }
}

function syncAllToFirebase(store) {
  if(!navigator.onLine) return;
  pushToFirebase("tenants",  store.tenants);
  pushToFirebase("payments", store.payments);
  pushToFirebase("prices",   store.prices);
  pushToFirebase("expenses", store.expenses);
  pushToFirebase("gas",      store.gas);
  pushToFirebase("logs",     store.logs);
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const IS = { width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"8px 12px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,marginBottom:7,direction:"rtl",outline:"none",boxSizing:"border-box" };
const scrollIntoView = e => setTimeout(()=>e.target.scrollIntoView({behavior:"smooth",block:"center"}),320);
const SS = { background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"7px 10px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,cursor:"pointer",outline:"none" };
const AB = c => ({ background:c+"22",border:`1px dashed ${c}`,color:c,borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:700,width:"100%",marginBottom:8,boxSizing:"border-box" });
const SB = c => ({ background:c,border:"none",color:"#fff",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:700,flex:1 });
const CB = { background:"rgba(255,255,255,.07)",border:"none",color:"#94a3b8",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,flex:1 };

// ═══════════════════════════════════════════════════════════════════════════════
//  LOGIN SCREEN
// ═══════════════════════════════════════════════════════════════════════════════
function LoginScreen({ onLogin }) {
  const [uname, setUname] = useState("");
  const [pass, setPass]   = useState("");
  const [err, setErr]     = useState("");
  const [busy, setBusy]   = useState(false);

  const doLogin = () => {
    const u = USERS.find(x => x.username === uname.trim());
    if (!u)              { setErr("ناوی بەکارهێنەر نەدۆزرایەوە"); return; }
    if (u.password !== pass) { setErr("پاسوۆردی نادروستە"); return; }
    setErr(""); setBusy(true);
    setTimeout(() => onLogin(u), 500);
  };

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(160deg,#060d1a,#0d1b2a,#091220)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Amiri',serif",direction:"rtl",padding:16}}>
      <div style={{width:"100%",maxWidth:360}}>
        {/* Logo */}
        <div style={{textAlign:"center",marginBottom:32}}>
          <div style={{fontSize:56,filter:"drop-shadow(0 0 20px #38bdf8aa)"}}>⚡</div>
          <h1 style={{margin:"8px 0 4px",fontSize:28,fontWeight:900,background:"linear-gradient(90deg,#34d399,#38bdf8)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>مۆلیدا</h1>
          <p style={{margin:0,fontSize:11,color:"#475569",letterSpacing:1}}>سیستەمی بەڕێوەبەرنی کرێی کارەبا</p>
        </div>

        {/* Card */}
        <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.09)",borderRadius:20,padding:28,backdropFilter:"blur(12px)"}}>
          {err && (
            <div style={{background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.3)",borderRadius:9,padding:"9px 13px",color:"#f87171",fontSize:12,marginBottom:14,textAlign:"center"}}>
              ⚠️ {err}
            </div>
          )}

          <div style={{fontSize:11,color:"#64748b",fontWeight:700,marginBottom:5}}>ناوی بەکارهێنەر</div>
          <select value={uname} onChange={e=>setUname(e.target.value)} style={{...SS,width:"100%",marginBottom:14,padding:"10px 12px"}}>
            <option value="">— هەڵبژێرە —</option>
            {USERS.map(u=><option key={u.id} value={u.username}>{u.avatar} {u.username}</option>)}
          </select>

          <div style={{fontSize:11,color:"#64748b",fontWeight:700,marginBottom:5}}>پاسوۆرد</div>
          <input type="password" placeholder="••••••••" value={pass}
            onChange={e=>setPass(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&doLogin()}
            style={{...IS,direction:"ltr",letterSpacing:3,marginBottom:18}} />

          <button onClick={doLogin} disabled={busy}
            style={{width:"100%",background:busy?"rgba(56,189,248,.3)":"linear-gradient(135deg,#0ea5e9,#1d4ed8)",border:"none",borderRadius:11,padding:"12px 0",color:"#fff",fontSize:15,fontWeight:900,fontFamily:"'Amiri',serif",cursor:busy?"not-allowed":"pointer",transition:"all .2s"}}>
            {busy ? "..." : "چوونەژوورەوە ←"}
          </button>


        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  OWNER DASHBOARD
// ═══════════════════════════════════════════════════════════════════════════════
const SM = {
  salah:{label:"صلاح",color:"#0f766e",icon:"🟢"},
  numan:{label:"نعمان",color:"#1d4ed8",icon:"🔵"},
  abas:{label:"عباس",color:"#7c3aed",icon:"🟣"},
  ayad:{label:"ئەیاد",color:"#b45309",icon:"🟠"},
  tahsin:{label:"تحسین",color:"#be185d",icon:"🔴"},
};
const ACT_ICON = {PAYMENT:"💰",TENANT_ADD:"➕",TENANT_EDIT:"✏️",TENANT_DEL:"🗑️",STREET_ADD:"🏘️",STREET_DEL:"🗑️",EXPENSE_ADD:"📋",EXPENSE_DEL:"🗑️",GAS_ADD:"⛽",GAS_DEL:"🗑️",PRICE:"💲",LOGIN:"🔐",LOGOUT:"🚪"};

function DelAdminBtn({ uid, username, onDelete }) {
  const [confirm, setConfirm] = useState(false);
  if (confirm) return (
    <div style={{display:"flex",gap:4}}>
      <button onClick={onDelete} style={{background:"rgba(239,68,68,.25)",border:"1px solid #f87171",color:"#f87171",borderRadius:6,padding:"3px 8px",cursor:"pointer",fontSize:10,fontFamily:"inherit"}}>دڵنیام 🗑️</button>
      <button onClick={()=>setConfirm(false)} style={{background:"rgba(255,255,255,.06)",border:"none",color:"#94a3b8",borderRadius:6,padding:"3px 7px",cursor:"pointer",fontSize:10,fontFamily:"inherit"}}>نەخێر</button>
    </div>
  );
  return (
    <button onClick={()=>setConfirm(true)} style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.3)",color:"#f87171",borderRadius:7,padding:"4px 10px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>🗑 سڕینەوە</button>
  );
}

function LogRow({ log }) {
  const m = SM[log.section];
  return (
    <div style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.07)",borderRadius:11,padding:"9px 12px",marginBottom:7,display:"flex",gap:9,alignItems:"flex-start"}}>
      <div style={{fontSize:18,flexShrink:0,lineHeight:1.4}}>{ACT_ICON[log.action]||"📌"}</div>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontWeight:900,fontSize:12,color:"#e2e8f0"}}>{log.actor}</div>
        <div style={{fontSize:11,color:"#94a3b8",marginTop:1}}>{log.label}</div>
        <div style={{fontSize:10,color:"#475569",marginTop:3,display:"flex",gap:7,flexWrap:"wrap"}}>
          <span>🕐 {fT(log.ts)}</span>
          {m && <span style={{padding:"1px 7px",borderRadius:999,background:m.color+"22",border:`1px solid ${m.color}55`,color:m.color,fontSize:9,fontWeight:700}}>{m.icon} {m.label}</span>}
        </div>
      </div>
      {log.details?.amount && <div style={{fontSize:13,fontWeight:900,color:"#34d399",flexShrink:0,alignSelf:"center"}}>{fN(log.details.amount)} د.ع</div>}
    </div>
  );
}

function OwnerDashboard({ currentUser, logs, onLogout, onManage, tenants, payments, prices }) {
  const [tab, setTab] = useState("overview");
  const [fsec, setFsec] = useState("all");
  const [toasts, setToasts] = useState([]);
  const prevLen = useRef(0);
  // ── User management state ──
  const [userList, setUserList]       = useState([...USERS]);
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [newAdmin, setNewAdmin]         = useState({username:"",password:"",section:"salah"});
  const [editingUser, setEditingUser]   = useState(null); // {id, field:"password"|"username", val:""}
  const [umToast, setUmToast]           = useState("");
  const umMsg = (m,t=2200) => { setUmToast(m); setTimeout(()=>setUmToast(""),t); };
  const SECTION_OPTIONS = ["salah","numan","abas","ayad","tahsin"];
  const AVATARS = ["🟢","🔵","🟣","🟠","🔴","🟡","⚪","🔷","🔶","💜"];
  const refreshUsers = () => setUserList([...USERS]);
  const now = new Date();
  const year = now.getFullYear(), month = now.getMonth();
  const pk = `${year}-${month}`;

  // Toast on new payment
  useEffect(() => {
    if (logs.length > prevLen.current && prevLen.current > 0) {
      const n = logs[0];
      if (n.action === "PAYMENT") {
        const id = Date.now();
        setToasts(q=>[...q,{id,...n}]);
        setTimeout(()=>setToasts(q=>q.filter(t=>t.id!==id)),5000);
      }
    }
    prevLen.current = logs.length;
  }, [logs]);

  const getP = tid => payments[`${tid}-${pk}`]||{paid:0};
  const getPr = sec => { const v=prices[pk]?.[sec]; return(v===undefined||v===null)?0:v; };

  const totals = {};
  Object.entries(tenants).forEach(([k,sec])=>{
    totals[k]={paid:sec.tenants.reduce((s,t)=>s+getP(t.id).paid,0),due:sec.tenants.reduce((s,t)=>s+t.ampere*getPr(k),0)};
    totals[k].debt=Math.max(0,totals[k].due-totals[k].paid);
  });
  const grand = Object.values(totals).reduce((s,t)=>s+t.paid,0);
  const visLogs = fsec==="all" ? logs : logs.filter(l=>l.section===fsec);

  return (
    <div style={{minHeight:"100vh",background:"#060d1a",fontFamily:"'Amiri',serif",direction:"rtl",color:"#e2e8f0",paddingBottom:90}}>

      {/* Toasts */}
      <div style={{position:"fixed",top:70,right:12,left:12,zIndex:9999,pointerEvents:"none",display:"flex",flexDirection:"column",gap:8}}>
        {toasts.map(t=>{
          const m=SM[t.section];
          return(
            <div key={t.id} style={{background:`linear-gradient(135deg,${m?.color||"#0ea5e9"}cc,#0f172aee)`,border:`1px solid ${m?.color||"#0ea5e9"}88`,borderRadius:14,padding:"12px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:`0 4px 24px ${m?.color||"#0ea5e9"}44`}}>
              <div>
                <div style={{fontWeight:900,fontSize:13}}>💰 پارەی نوێ وەرگیرا!</div>
                <div style={{fontSize:11,color:"rgba(255,255,255,.7)",marginTop:2}}>{t.actor} — {m?.label}</div>
              </div>
              {t.details?.amount && <div style={{fontSize:18,fontWeight:900,color:"#34d399"}}>{fN(t.details.amount)} د.ع</div>}
            </div>
          );
        })}
      </div>

      {/* Header */}
      <div style={{background:"linear-gradient(90deg,#0a1628,#1e3a5f,#0a1628)",padding:"13px 16px",borderBottom:"1px solid rgba(56,189,248,.2)",position:"sticky",top:0,zIndex:100}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontSize:16,fontWeight:900,color:"#38bdf8"}}>👑 داشبۆردی خاوەن</div>
            <div style={{fontSize:10,color:"#475569",marginTop:2}}>⚡ دەمی ڕاستەقینە — {MONTHS[month]} {year}</div>
          </div>
          <button onClick={onLogout} style={{background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.25)",color:"#f87171",borderRadius:8,padding:"6px 12px",cursor:"pointer",fontFamily:"inherit",fontSize:11}}>🚪 وەرەوە</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{display:"flex",borderBottom:"1px solid rgba(255,255,255,.06)"}}>
        {[["overview","🏠 گەڕانەوە"],["logs","📋 لۆگەکان"],["users","👥 بەکارهێنەران"]].map(([id,lbl])=>(
          <button key={id} onClick={()=>setTab(id)}
            style={{flex:1,padding:"11px 0",background:"none",border:"none",borderBottom:`2px solid ${tab===id?"#38bdf8":"transparent"}`,color:tab===id?"#38bdf8":"#64748b",fontWeight:tab===id?900:400,cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13}}>
            {lbl}
          </button>
        ))}
      </div>

      <div style={{padding:"14px 14px",maxWidth:700,margin:"0 auto"}}>
        {tab==="overview" && (
          <>
            {/* Grand total */}
            <div style={{background:"linear-gradient(135deg,#0ea5e9,#1d4ed8)",borderRadius:18,padding:"18px 20px",marginBottom:14,display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:"0 4px 30px rgba(14,165,233,.3)"}}>
              <div>
                <div style={{fontSize:11,opacity:.8,marginBottom:4}}>کۆی گشتی وەرگیراو</div>
                <div style={{fontSize:30,fontWeight:900,letterSpacing:-1}}>{fN(grand)}</div>
                <div style={{fontSize:11,opacity:.7,marginTop:2}}>د.ع — {MONTHS[month]} {year}</div>
              </div>
              <div style={{fontSize:48}}>💰</div>
            </div>

            {/* Section grid */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14}}>
              {Object.entries(SM).map(([k,m])=>{
                const t=totals[k]||{paid:0,debt:0};
                return(
                  <div key={k} style={{background:`linear-gradient(135deg,${m.color}15,${m.color}05)`,border:`1px solid ${m.color}40`,borderRadius:14,padding:"12px 13px"}}>
                    <div style={{fontWeight:900,fontSize:12,color:m.color,marginBottom:4}}>{m.icon} {m.label}</div>
                    <div style={{fontSize:20,fontWeight:900,color:"#34d399"}}>{fN(t.paid)}</div>
                    <div style={{fontSize:9,color:"#64748b"}}>د.ع وەرگیراو</div>
                    {t.debt>0 && <div style={{fontSize:10,color:"#f87171",marginTop:2}}>قەرز: {fN(t.debt)}</div>}
                  </div>
                );
              })}
            </div>

            <div style={{fontSize:12,color:"#64748b",fontWeight:700,marginBottom:10}}>🕐 دوایین چالاکیەکان</div>
            {logs.slice(0,6).map((l,i)=><LogRow key={i} log={l}/>)}
          </>
        )}

        {tab==="logs" && (
          <>
            <div style={{display:"flex",gap:5,flexWrap:"wrap",marginBottom:12}}>
              {[["all","هەموو",null],...Object.entries(SM).map(([k,m])=>[k,m.label,m.color])].map(([k,lbl,col])=>(
                <button key={k} onClick={()=>setFsec(k)}
                  style={{padding:"4px 12px",borderRadius:999,border:`1px solid ${fsec===k?(col||"#38bdf8"):"rgba(255,255,255,.1)"}`,background:fsec===k?(col?col+"30":"rgba(56,189,248,.18)"):"transparent",color:fsec===k?"#fff":"#64748b",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:11,fontWeight:fsec===k?700:400}}>
                  {lbl}
                </button>
              ))}
            </div>
            {visLogs.length===0 && <p style={{textAlign:"center",color:"#475569",padding:"30px 0"}}>هیچ تۆمارێک نیە</p>}
            {visLogs.map((l,i)=><LogRow key={i} log={l}/>)}
          </>
        )}

        {/* ── USERS TAB ── */}
        {tab==="users" && (
          <div style={{paddingBottom:80}}>
            {umToast && (
              <div style={{background:"#065f46",color:"#fff",borderRadius:999,padding:"8px 20px",textAlign:"center",fontWeight:700,fontSize:13,marginBottom:12}}>{umToast}</div>
            )}

            {/* Change owner password */}
            <div style={{background:"rgba(251,191,36,.06)",border:"1px solid rgba(251,191,36,.2)",borderRadius:14,padding:"13px 14px",marginBottom:14}}>
              <div style={{fontWeight:900,fontSize:13,color:"#fbbf24",marginBottom:10}}>👑 خاوەن — گۆڕینی ڕەمز</div>
              {editingUser?.id==="owner" ? (
                <div>
                  <input placeholder="ڕەمزی نوێ" type="password" value={editingUser.val}
                    onChange={e=>setEditingUser(p=>({...p,val:e.target.value}))}
                    style={{...{width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"8px 12px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,marginBottom:7,direction:"rtl",outline:"none",boxSizing:"border-box"}}}
                    onFocus={e=>setTimeout(()=>e.target.scrollIntoView({behavior:"smooth",block:"center"}),320)}
                  />
                  <div style={{display:"flex",gap:7}}>
                    <button onClick={()=>{
                      if(!editingUser.val.trim()){umMsg("ڕەمز بنووسە ⚠️");return;}
                      const updated=USERS.map(u=>u.id==="owner"?{...u,password:editingUser.val.trim()}:u);
                      saveUsers(updated); refreshUsers(); setEditingUser(null);
                      umMsg("ڕەمزی خاوەن گۆڕدرا ✅");
                    }} style={{background:"#fbbf24",border:"none",color:"#000",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:700,flex:1}}>پاشەکەوتکردن</button>
                    <button onClick={()=>setEditingUser(null)} style={{background:"rgba(255,255,255,.07)",border:"none",color:"#94a3b8",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,flex:1}}>هەڵوەشاندن</button>
                  </div>
                </div>
              ):(
                <button onClick={()=>setEditingUser({id:"owner",val:""})}
                  style={{background:"rgba(251,191,36,.15)",border:"1px solid rgba(251,191,36,.3)",color:"#fbbf24",borderRadius:8,padding:"8px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:700,width:"100%"}}>
                  🔑 گۆڕینی ڕەمزی خاوەن
                </button>
              )}
            </div>

            {/* Admins list */}
            <div style={{fontWeight:900,fontSize:13,color:"#94a3b8",marginBottom:10}}>👥 ئادمینەکان ({userList.filter(u=>u.role==="admin").length})</div>
            {userList.filter(u=>u.role==="admin").map(u=>{
              const sectionMeta = SM[u.section];
              const isEditingPw  = editingUser?.id===u.id && editingUser?.field==="password";
              const isEditingUn  = editingUser?.id===u.id && editingUser?.field==="username";
              return(
                <div key={u.id} style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.08)",borderRadius:13,padding:"12px 13px",marginBottom:9}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:20}}>{u.avatar}</span>
                      <div>
                        <div style={{fontWeight:900,fontSize:13,color:"#e2e8f0"}}>{u.username}</div>
                        {sectionMeta && <div style={{fontSize:10,color:sectionMeta.color}}>{sectionMeta.icon} {sectionMeta.label}</div>}
                      </div>
                    </div>
                    {/* Delete admin */}
                    <DelAdminBtn uid={u.id} username={u.username} onDelete={()=>{
                      const updated=USERS.filter(x=>x.id!==u.id);
                      saveUsers(updated); refreshUsers();
                      umMsg(`${u.username} سڕایەوە 🗑️`);
                    }}/>
                  </div>
                  {/* Edit username */}
                  {isEditingUn ? (
                    <div style={{marginBottom:7}}>
                      <input placeholder="ناوی نوێ" value={editingUser.val}
                        onChange={e=>setEditingUser(p=>({...p,val:e.target.value}))}
                        style={{width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"7px 11px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,marginBottom:6,direction:"rtl",outline:"none",boxSizing:"border-box"}}
                        onFocus={e=>setTimeout(()=>e.target.scrollIntoView({behavior:"smooth",block:"center"}),320)}
                      />
                      <div style={{display:"flex",gap:6}}>
                        <button onClick={()=>{
                          if(!editingUser.val.trim()){umMsg("ناو بنووسە ⚠️");return;}
                          const updated=USERS.map(x=>x.id===u.id?{...x,username:editingUser.val.trim()}:x);
                          saveUsers(updated); refreshUsers(); setEditingUser(null); umMsg("ناو گۆڕدرا ✅");
                        }} style={{background:"#38bdf8",border:"none",color:"#000",borderRadius:7,padding:"6px 12px",cursor:"pointer",fontFamily:"inherit",fontSize:12,fontWeight:700,flex:1}}>پاشەکەوت</button>
                        <button onClick={()=>setEditingUser(null)} style={{background:"rgba(255,255,255,.07)",border:"none",color:"#94a3b8",borderRadius:7,padding:"6px 10px",cursor:"pointer",fontFamily:"inherit",fontSize:12,flex:1}}>هەڵوەشاندن</button>
                      </div>
                    </div>
                  ):(
                    <button onClick={()=>setEditingUser({id:u.id,field:"username",val:u.username})}
                      style={{background:"rgba(56,189,248,.1)",border:"1px solid rgba(56,189,248,.2)",color:"#38bdf8",borderRadius:7,padding:"5px 11px",cursor:"pointer",fontFamily:"inherit",fontSize:11,marginBottom:5,width:"100%"}}>
                      ✏️ گۆڕینی ناو
                    </button>
                  )}
                  {/* Edit password */}
                  {isEditingPw ? (
                    <div>
                      <input placeholder="ڕەمزی نوێ" type="password" value={editingUser.val}
                        onChange={e=>setEditingUser(p=>({...p,val:e.target.value}))}
                        style={{width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"7px 11px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,marginBottom:6,direction:"ltr",outline:"none",boxSizing:"border-box",letterSpacing:2}}
                        onFocus={e=>setTimeout(()=>e.target.scrollIntoView({behavior:"smooth",block:"center"}),320)}
                      />
                      <div style={{display:"flex",gap:6}}>
                        <button onClick={()=>{
                          if(!editingUser.val.trim()){umMsg("ڕەمز بنووسە ⚠️");return;}
                          const updated=USERS.map(x=>x.id===u.id?{...x,password:editingUser.val.trim()}:x);
                          saveUsers(updated); refreshUsers(); setEditingUser(null); umMsg("ڕەمز گۆڕدرا ✅");
                        }} style={{background:"#34d399",border:"none",color:"#000",borderRadius:7,padding:"6px 12px",cursor:"pointer",fontFamily:"inherit",fontSize:12,fontWeight:700,flex:1}}>پاشەکەوت</button>
                        <button onClick={()=>setEditingUser(null)} style={{background:"rgba(255,255,255,.07)",border:"none",color:"#94a3b8",borderRadius:7,padding:"6px 10px",cursor:"pointer",fontFamily:"inherit",fontSize:12,flex:1}}>هەڵوەشاندن</button>
                      </div>
                    </div>
                  ):(
                    <button onClick={()=>setEditingUser({id:u.id,field:"password",val:""})}
                      style={{background:"rgba(52,211,153,.1)",border:"1px solid rgba(52,211,153,.2)",color:"#34d399",borderRadius:7,padding:"5px 11px",cursor:"pointer",fontFamily:"inherit",fontSize:11,width:"100%"}}>
                      🔑 گۆڕینی ڕەمز
                    </button>
                  )}
                </div>
              );
            })}

            {/* Add new admin */}
            <button onClick={()=>setShowAddAdmin(!showAddAdmin)}
              style={{background:"rgba(99,102,241,.15)",border:"1px dashed #6366f1",color:"#818cf8",borderRadius:10,padding:"10px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:700,width:"100%",marginTop:6,marginBottom:8}}>
              ➕ زیادکردنی ئادمینی نوێ
            </button>
            {showAddAdmin && (
              <div style={{background:"rgba(99,102,241,.08)",border:"1px solid rgba(99,102,241,.25)",borderRadius:13,padding:"13px 14px",marginBottom:10}}>
                <div style={{fontWeight:900,fontSize:12,color:"#818cf8",marginBottom:10}}>👤 ئادمینی نوێ</div>
                <input placeholder="ناوی بەکارهێنەر" value={newAdmin.username}
                  onChange={e=>setNewAdmin(p=>({...p,username:e.target.value}))}
                  style={{width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"8px 12px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,marginBottom:7,direction:"rtl",outline:"none",boxSizing:"border-box"}}
                  onFocus={e=>setTimeout(()=>e.target.scrollIntoView({behavior:"smooth",block:"center"}),320)}
                />
                <input placeholder="ڕەمز" type="password" value={newAdmin.password}
                  onChange={e=>setNewAdmin(p=>({...p,password:e.target.value}))}
                  style={{width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"8px 12px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,marginBottom:7,direction:"ltr",outline:"none",boxSizing:"border-box",letterSpacing:2}}
                  onFocus={e=>setTimeout(()=>e.target.scrollIntoView({behavior:"smooth",block:"center"}),320)}
                />
                <div style={{fontSize:11,color:"#64748b",marginBottom:4}}>بەشی ئادمین</div>
                <select value={newAdmin.section} onChange={e=>setNewAdmin(p=>({...p,section:e.target.value}))}
                  style={{width:"100%",background:"#1e293b",border:"1px solid rgba(255,255,255,.12)",borderRadius:8,padding:"7px 10px",color:"#e2e8f0",fontFamily:"'Amiri',serif",fontSize:13,cursor:"pointer",outline:"none",marginBottom:10}}>
                  {SECTION_OPTIONS.map(s=><option key={s} value={s}>{SM[s]?.label||s}</option>)}
                </select>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={()=>{
                    if(!newAdmin.username.trim()||!newAdmin.password.trim()){umMsg("ناو و ڕەمز پێویستە ⚠️");return;}
                    const sectionAvatar = SM[newAdmin.section]?.icon || "🔵";
                    const newU = {
                      id: "admin_"+Date.now(),
                      username: newAdmin.username.trim(),
                      password: newAdmin.password.trim(),
                      role: "admin",
                      section: newAdmin.section,
                      avatar: sectionAvatar,
                    };
                    const updated=[...USERS, newU];
                    saveUsers(updated); refreshUsers();
                    setNewAdmin({username:"",password:"",section:"salah"});
                    setShowAddAdmin(false);
                    umMsg(`${newU.username} زیادکرا ✅`);
                  }} style={{background:"#6366f1",border:"none",color:"#fff",borderRadius:8,padding:"9px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:700,flex:1}}>زیادکردن</button>
                  <button onClick={()=>setShowAddAdmin(false)} style={{background:"rgba(255,255,255,.07)",border:"none",color:"#94a3b8",borderRadius:8,padding:"9px 14px",cursor:"pointer",fontFamily:"'Amiri',serif",fontSize:13,flex:1}}>هەڵوەشاندن</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Manage button */}
      <div style={{position:"fixed",bottom:20,left:"50%",transform:"translateX(-50%)",zIndex:200}}>
        <button onClick={onManage}
          style={{background:"linear-gradient(135deg,#0ea5e9,#1d4ed8)",border:"none",borderRadius:999,padding:"11px 24px",color:"#fff",fontFamily:"'Amiri',serif",fontSize:13,fontWeight:900,cursor:"pointer",boxShadow:"0 4px 20px rgba(14,165,233,.45)"}}>
          ⚡ بەڕێوەبردنی بەشەکان
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  TENANT CARD
// ═══════════════════════════════════════════════════════════════════════════════
function TenantCard({ t, sc, due, pay, debt, ap, onPay, editingTenant, setEditingTenant, editForm, setEditForm, onStartEdit, onSaveEdit, onDelete, streets, role }) {
  const isPaid   = debt===0 && pay.paid>0;
  const isPartial= pay.paid>0 && debt>0;
  const isEditing= editingTenant===t.id;
  const [confirmDel,setConfirmDel] = useState(false);
  const [showPay,setShowPay]       = useState(false);
  const [localPay,setLocalPay]     = useState("");
  const canDel = can(role,"deleteTenant");

  const toRaw = v => { const n=parseInt(v)||0; return n<1000?n*1000:n; };
  const toDisplay = n => n>=1000 ? String(n/1000) : String(n);
  const openPay = () => { setShowPay(true); setLocalPay(pay.paid>0?toDisplay(pay.paid):""); setEditingTenant(null); };
  const confirmPay = () => { onPay(t.id, String(toRaw(localPay))); setShowPay(false); setLocalPay(""); };

  if (isEditing) return (
    <div style={{background:"rgba(255,255,255,.03)",border:"1px solid #334155",borderRadius:12,padding:"11px 12px",marginBottom:7}}>
      <div style={{fontSize:10,color:"#94a3b8",marginBottom:7,fontWeight:700}}>✏️ دەستکاریکردن</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
        <input placeholder="ناو" value={editForm.name||""} onChange={e=>setEditForm(p=>({...p,name:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
        <input placeholder="موبایل" value={editForm.phone||""} onChange={e=>setEditForm(p=>({...p,phone:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
      </div>
      <input placeholder="ناونیشان" value={editForm.address||""} onChange={e=>setEditForm(p=>({...p,address:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
      {streets.length>0 && (
        <select value={editForm.street||""} onChange={e=>setEditForm(p=>({...p,street:e.target.value}))} style={{...SS,width:"100%",marginBottom:7}}>
          <option value="">کۆڵانەکە هەڵبژێرە</option>
          {streets.map(s=><option key={s}>{s}</option>)}
        </select>
      )}
      <input placeholder="ئەمپێر" type="number" value={editForm.ampere||""} onChange={e=>setEditForm(p=>({...p,ampere:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
      <div style={{display:"flex",gap:7}}>
        <button onClick={()=>onSaveEdit(t.id)} style={SB(sc)}>✓ پاشەکەوتکردن</button>
        <button onClick={()=>setEditingTenant(null)} style={CB}>هەڵوەشاندن</button>
      </div>
    </div>
  );

  return (
    <div style={{background:"rgba(255,255,255,.03)",border:`1px solid ${isPaid?"#065f4655":isPartial?"#d9770655":"#334155"}`,borderRadius:12,padding:"11px 12px",marginBottom:7,boxShadow:isPaid?"0 0 10px #065f4620":"none"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:7}}>
        <div style={{flex:1}}>
          <div style={{fontWeight:900,fontSize:14,color:"#f1f5f9",marginBottom:2}}>{t.name}</div>
          <div style={{fontSize:10,color:"#64748b"}}>📱 {t.phone}</div>
          <div style={{fontSize:10,color:"#64748b"}}>📍 {t.address}</div>
          {t.street && <div style={{fontSize:9,color:sc+"cc"}}>🏘 {t.street}</div>}
        </div>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
          <div style={{background:sc+"33",border:`2px solid ${sc}`,borderRadius:8,padding:"3px 10px",textAlign:"center"}}>
            <div style={{fontSize:8,color:"#94a3b8"}}>ئەمپێر</div>
            <div style={{fontWeight:900,fontSize:15,color:sc}}>{t.ampere}</div>
          </div>
          <div style={{display:"flex",gap:3}}>
            <button onClick={()=>{onStartEdit(t);setShowPay(false);}} style={{background:"rgba(56,189,248,.15)",border:"1px solid rgba(56,189,248,.3)",color:"#38bdf8",borderRadius:6,padding:"3px 7px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>✏️</button>
            {canDel && (!confirmDel
              ? <button onClick={()=>setConfirmDel(true)} style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.3)",color:"#f87171",borderRadius:6,padding:"3px 7px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>🗑</button>
              : <div style={{display:"flex",gap:3}}>
                  <button onClick={()=>onDelete(t.id)} style={{background:"rgba(239,68,68,.25)",border:"1px solid #f87171",color:"#f87171",borderRadius:6,padding:"3px 6px",cursor:"pointer",fontSize:9,fontFamily:"inherit"}}>دڵنیام</button>
                  <button onClick={()=>setConfirmDel(false)} style={{background:"rgba(255,255,255,.06)",border:"none",color:"#94a3b8",borderRadius:6,padding:"3px 6px",cursor:"pointer",fontSize:9,fontFamily:"inherit"}}>نەخێر</button>
                </div>
            )}
          </div>
        </div>
      </div>
      <div style={{background:"rgba(255,255,255,.04)",borderRadius:6,padding:"4px 9px",marginBottom:6,fontSize:10,color:"#94a3b8"}}>
        {t.ampere} ئەمپێر × {fN(ap)} = <strong style={{color:"#fbbf24"}}>{fN(due)} د.ع</strong>
      </div>
      <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
        <div style={{flex:1,display:"flex",gap:4,padding:"6px 9px",borderRadius:8,background:isPaid?"#065f4620":isPartial?"#d9770620":"#be185d20",border:`1px solid ${isPaid?"#065f46":isPartial?"#d97706":"#be185d"}55`}}>
          <div style={{flex:1}}>
            <div style={{fontSize:8,color:"#64748b"}}>وەرگیراو</div>
            <div style={{fontWeight:900,color:"#34d399",fontSize:12}}>{fK(pay.paid)} د.ع</div>
          </div>
          {debt>0 && <div style={{flex:1,borderRight:"1px solid rgba(255,255,255,.1)",paddingRight:6}}>
            <div style={{fontSize:8,color:"#64748b"}}>قەرز</div>
            <div style={{fontWeight:900,color:"#f87171",fontSize:12}}>{fK(debt)} د.ع</div>
          </div>}
          {isPaid && <div style={{display:"flex",alignItems:"center",color:"#34d399",fontWeight:900,fontSize:11}}>✓ تەواو</div>}
        </div>
        {showPay
          ? <div style={{display:"flex",gap:3}}>
              <div style={{display:"flex",alignItems:"center",gap:2,direction:"ltr"}}>
                <input type="number" placeholder="20" value={localPay} onChange={e=>setLocalPay(e.target.value)} onKeyDown={e=>e.key==="Enter"&&confirmPay()} style={{...IS,margin:0,width:65,padding:"5px 7px",fontSize:13,fontWeight:700,textAlign:"center"}} autoFocus/>
                <span style={{fontSize:11,color:"#94a3b8",fontWeight:700}}>K</span>
              </div>
              <button onClick={confirmPay} style={{...SB(sc),padding:"5px 9px",flex:"none",fontSize:12}}>✓</button>
              <button onClick={()=>{setShowPay(false);setLocalPay("");}} style={{...CB,padding:"5px 7px",flex:"none",fontSize:12}}>✕</button>
            </div>
          : <button onClick={openPay} style={{background:sc+"33",border:`1px solid ${sc}`,color:"#fff",borderRadius:8,padding:"6px 9px",cursor:"pointer",fontFamily:"inherit",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>💰 پارەدان</button>
        }
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  MAIN APP VIEW (Admin + Owner in manage mode)
// ═══════════════════════════════════════════════════════════════════════════════
function MainApp({ currentUser, logs, addLog, onLogout, onBack }) {
  const role = currentUser.role;
  const defSec = currentUser.section || "salah";

  const [tenants,  setTenants]  = useState(() => JSON.parse(JSON.stringify(_store.tenants)));
  const [payments, setPayments] = useState(() => ({..._store.payments}));
  const [prices,   setPrices]   = useState(() => ({..._store.prices}));
  const [expenses, setExpenses] = useState(() => ({..._store.expenses}));
  const [gas,      setGas]      = useState(() => [..._store.gas]);

  const [section, setSection] = useState(defSec);
  const [month,   setMonth]   = useState(new Date().getMonth());
  const [year,    setYear]    = useState(2026);

  const [showAddTenant,  setShowAddTenant]  = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showAddGas,     setShowAddGas]     = useState(false);
  const [showStreets,    setShowStreets]    = useState(false);
  const [newStreetName,  setNewStreetName]  = useState("");
  const [editingTenant,  setEditingTenant]  = useState(null);
  const [editForm,       setEditForm]       = useState({});
  const [newTenant,  setNewTenant]  = useState({name:"",phone:"",address:"",street:"",ampere:1});
  const [newExpense, setNewExpense] = useState({name:"",amount:""});
  const [newGas,     setNewGas]     = useState({type:"حکومەت",liters:"",date:new Date().toISOString().split("T")[0],note:""});
  const [priceInput, setPriceInput] = useState("");
  const [activeStreet,setActiveStreet] = useState("all");
  const [searchQ,  setSearchQ]   = useState("");
  const [toast,    setToast]     = useState(null);

  // Sync to store on every change
  useEffect(()=>{ _store.tenants=JSON.parse(JSON.stringify(tenants)); LS.set("tenants",tenants); pushToFirebase("tenants",tenants); },[tenants]);
  useEffect(()=>{ _store.payments={...payments}; LS.set("payments",payments); pushToFirebase("payments",payments); },[payments]);
  useEffect(()=>{ _store.prices={...prices}; LS.set("prices",prices); pushToFirebase("prices",prices); },[prices]);
  useEffect(()=>{ _store.expenses={...expenses}; LS.set("expenses",expenses); pushToFirebase("expenses",expenses); },[expenses]);
  useEffect(()=>{ _store.gas=[...gas]; LS.set("gas",gas); pushToFirebase("gas",gas); },[gas]);

  const pk = `${year}-${month}`;
  const curSec = tenants[section] || tenants.salah;
  const hasStreets = !!(curSec.streets && curSec.streets.length > 0);
  const showToast = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),2500); };
  const getP  = tid  => payments[`${tid}-${pk}`] || {paid:0};
  const getPr = sec  => { const v=prices[pk]?.[sec]; return (v===undefined||v===null)?0:v; };
  const getDue  = (t,sec) => t.ampere * getPr(sec);
  const getDebt = (t,sec) => Math.max(0, getDue(t,sec) - getP(t.id).paid);
  const totalCollected = Object.keys(tenants).reduce((s,k)=>s+tenants[k].tenants.reduce((ss,t)=>ss+getP(t.id).paid,0),0);
  const tabColor = {expenses:"#f59e0b",gas:"#16a34a",search:"#6366f1"};
  const scColor = ["expenses","gas","search"].includes(section) ? "#f59e0b" : curSec.color;

  const allTenants = useMemo(()=>{
    const arr=[];
    Object.entries(tenants).forEach(([k,s])=>s.tenants.forEach(t=>arr.push({...t,secKey:k,secLabel:s.label,secColor:s.color})));
    return arr;
  },[tenants]);

  const searchRes = useMemo(()=>{
    if(!searchQ.trim()) return [];
    const q=searchQ.toLowerCase();
    return allTenants.filter(t=>t.name.toLowerCase().includes(q)||t.phone.includes(q)||t.address.toLowerCase().includes(q)||(t.street||"").toLowerCase().includes(q));
  },[searchQ,allTenants]);

  const filteredTenants = useMemo(()=>{
    if(!hasStreets||activeStreet==="all") return curSec.tenants;
    return curSec.tenants.filter(t=>t.street===activeStreet);
  },[curSec,activeStreet,hasStreets]);

  const handlePay = (tid, val) => {
    const a = parseInt(val)||0;
    const t = curSec.tenants.find(x=>x.id===tid);
    setPayments(p=>({...p,[`${tid}-${pk}`]:{paid:a}}));
    addLog({action:"PAYMENT",label:`پارەی ${t?.name||tid} وەرگیرا — ${fN(a)} د.ع`,actor:currentUser.username,section,details:{amount:a,tenantName:t?.name}});
    showToast("پارەکە تۆمارکرا ✓");
  };

  const handlePriceChange = () => {
    if(!can(role,"updatePrice")) { showToast("تەنها خاوەن دەیگۆڕێت 🚫","error"); return; }
    const v=parseInt(priceInput)||0; if(!v) return;
    setPrices(p=>({...p,[pk]:{...(p[pk]||{}),[section]:v}}));
    addLog({action:"PRICE",label:`نرخی ${curSec.label}: ${fN(getPr(section))} → ${fN(v)} د.ع`,actor:currentUser.username,section,details:{newPrice:v}});
    setPriceInput(""); showToast("نرخەکە نوێکرایەوە ✓");
  };

  const handleAddTenant = () => {
    if(!newTenant.name) return;
    const id=Date.now();
    setTenants(p=>({...p,[section]:{...p[section],tenants:[...p[section].tenants,{...newTenant,id,ampere:parseInt(newTenant.ampere)||1}]}}));
    addLog({action:"TENANT_ADD",label:`${newTenant.name} زیادکرا`,actor:currentUser.username,section,details:{tenantName:newTenant.name}});
    setNewTenant({name:"",phone:"",address:"",street:"",ampere:1}); setShowAddTenant(false); showToast("کەسە نوێکە زیادکرا ✓");
  };

  const startEdit = t => { setEditingTenant(t.id); setEditForm({name:t.name,phone:t.phone,address:t.address,street:t.street||"",ampere:t.ampere}); };

  const handleSaveEdit = tid => {
    setTenants(p=>({...p,[section]:{...p[section],tenants:p[section].tenants.map(x=>x.id===tid?{...x,...editForm,ampere:parseInt(editForm.ampere)||x.ampere}:x)}}));
    addLog({action:"TENANT_EDIT",label:`${editForm.name} دەستکاری کرا`,actor:currentUser.username,section,details:{tenantName:editForm.name}});
    setEditingTenant(null); showToast("زانیاریەکان نوێکرایەوە ✓");
  };

  const handleDeleteTenant = tid => {
    if(!can(role,"deleteTenant")) { showToast("ئەدمینەکان ناتوانن بیسڕنەوە 🚫","error"); return; }
    const t=curSec.tenants.find(x=>x.id===tid);
    setTenants(p=>({...p,[section]:{...p[section],tenants:p[section].tenants.filter(x=>x.id!==tid)}}));
    addLog({action:"TENANT_DEL",label:`${t?.name} سڕایەوە`,actor:currentUser.username,section,details:{tenantName:t?.name}});
    showToast("کەسەکە سڕایەوە","error");
  };

  const handleAddStreet = () => {
    const n=newStreetName.trim(); if(!n) return;
    setTenants(prev=>{
      const s=prev[section]; const st=s.streets||[];
      if(st.includes(n)){showToast("ئەم کۆڵانە پێشتر هەیە","error");return prev;}
      return {...prev,[section]:{...s,streets:[...st,n]}};
    });
    addLog({action:"STREET_ADD",label:`کۆڵانی ${n} زیادکرا`,actor:currentUser.username,section,details:{streetName:n}});
    setNewStreetName(""); showToast("کۆڵانەکە زیادکرا ✓");
  };

  const handleDeleteStreet = sn => {
    if(!can(role,"deleteStreet")) { showToast("تەنها خاوەن ناتوانێت 🚫","error"); return; }
    setTenants(p=>({...p,[section]:{...p[section],streets:(p[section].streets||[]).filter(s=>s!==sn),tenants:p[section].tenants.map(t=>t.street===sn?{...t,street:""}:t)}}));
    if(activeStreet===sn) setActiveStreet("all");
    addLog({action:"STREET_DEL",label:`کۆڵانی ${sn} سڕایەوە`,actor:currentUser.username,section,details:{streetName:sn}});
    showToast("کۆڵانەکە سڕایەوە","error");
  };

  const handleAddExpense = () => {
    if(!newExpense.name||!newExpense.amount) return;
    const amt=parseInt(newExpense.amount);
    setExpenses(p=>({...p,[pk]:[...(p[pk]||[]),{...newExpense,id:Date.now(),amount:amt}]}));
    addLog({action:"EXPENSE_ADD",label:`مەصرەف: ${newExpense.name} — ${fN(amt)} د.ع`,actor:currentUser.username,section:"expenses",details:{name:newExpense.name,amount:amt}});
    setNewExpense({name:"",amount:""}); setShowAddExpense(false); showToast("مەصرەفەکە زیادکرا ✓");
  };

  const removeExpense = eid => {
    if(!can(role,"deleteExpense")) { showToast("تەنها خاوەن ناتوانێت 🚫","error"); return; }
    setExpenses(p=>({...p,[pk]:(p[pk]||[]).filter(x=>x.id!==eid)}));
    showToast("سڕایەوە","error");
  };

  const handleAddGas = () => {
    if(!newGas.liters) return;
    setGas(p=>[...p,{...newGas,id:Date.now(),liters:parseFloat(newGas.liters)}]);
    addLog({action:"GAS_ADD",label:`گاز: ${newGas.liters} لتر (${newGas.type})`,actor:currentUser.username,section:"gas",details:{liters:parseFloat(newGas.liters),type:newGas.type}});
    setNewGas({type:"حکومەت",liters:"",date:new Date().toISOString().split("T")[0],note:""}); setShowAddGas(false); showToast("گازەکە تۆمارکرا ✓");
  };

  const removeGas = gid => {
    if(!can(role,"deleteGas")) { showToast("تەنها خاوەن ناتوانێت 🚫","error"); return; }
    setGas(p=>p.filter(x=>x.id!==gid)); showToast("سڕایەوە","error");
  };

  const switchSection = s => {
    if(role==="admin") {
      // block gas and expenses entirely for admins
      if(s==="gas" || s==="expenses") {
        showToast("ئەم بەشە تەنها بۆ خاوەنە 🔒","error"); return;
      }
      // block other sections if admin has an assigned section
      if(currentUser.section && s!==currentUser.section && s!=="search") {
        showToast("تەنها دەتوانی بەشی خۆت ببینیت 🚫","error"); return;
      }
    }
    setSection(s); setActiveStreet("all"); setEditingTenant(null); setShowStreets(false); setSearchQ("");
  };

  const currentExpenses = expenses[pk]||[];
  const totalExpenses = currentExpenses.reduce((s,e)=>s+e.amount,0);
  const govGas = gas.filter(g=>g.type==="حکومەت").reduce((s,g)=>s+g.liters,0);
  const comGas = gas.filter(g=>g.type==="تیجاری").reduce((s,g)=>s+g.liters,0);

  const tcProps = t => ({t,sc:scColor,due:getDue(t,section),pay:getP(t.id),debt:getDebt(t,section),ap:getPr(section),onPay:handlePay,editingTenant,setEditingTenant,editForm,setEditForm,onStartEdit:startEdit,onSaveEdit:handleSaveEdit,onDelete:handleDeleteTenant,streets:curSec.streets||[],role});

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#060d1a,#0d1b2a,#091220)",fontFamily:"'Amiri',serif",direction:"rtl",color:"#e2e8f0",paddingBottom:40}}>
      {toast && (
        <div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%)",background:toast.type==="success"?"#065f46":"#7f1d1d",color:"#fff",padding:"10px 28px",borderRadius:999,fontWeight:700,fontSize:15,zIndex:9999,boxShadow:"0 4px 24px rgba(0,0,0,.5)",whiteSpace:"nowrap"}}>
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div style={{background:"linear-gradient(90deg,#0a1628,#1e3a5f,#0a1628)",padding:"12px 14px",borderBottom:"1px solid rgba(56,189,248,.2)",position:"sticky",top:0,zIndex:100}}>
        {/* User row */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <div style={{display:"flex",alignItems:"center",gap:6,background:"rgba(255,255,255,.05)",border:"1px solid rgba(255,255,255,.1)",borderRadius:20,padding:"4px 12px 4px 8px"}}>
            <span style={{fontSize:14}}>{currentUser.avatar}</span>
            <span style={{fontSize:11,fontWeight:700}}>{currentUser.username}</span>
            {role==="admin" && <span style={{fontSize:9,color:"#64748b",background:"rgba(255,255,255,.07)",borderRadius:999,padding:"1px 7px"}}>ئادمین</span>}
          </div>
          <div style={{display:"flex",gap:6}}>
            {onBack && <button onClick={onBack} style={{background:"rgba(56,189,248,.1)",border:"1px solid rgba(56,189,248,.25)",color:"#38bdf8",borderRadius:8,padding:"5px 10px",cursor:"pointer",fontFamily:"inherit",fontSize:10}}>← داشبۆرد</button>}
            <button onClick={onLogout} style={{background:"rgba(239,68,68,.12)",border:"1px solid rgba(239,68,68,.25)",color:"#f87171",borderRadius:8,padding:"5px 10px",cursor:"pointer",fontFamily:"inherit",fontSize:10}}>🚪</button>
          </div>
        </div>

        {/* Total */}
        <div style={{textAlign:"center",marginBottom:8}}>
          <div style={{fontSize:9,color:"#475569",letterSpacing:2,marginBottom:3}}>⚡ سیستەمی بەڕێوەبەرنی کرێی مۆلیدە ⚡</div>
          <div style={{display:"inline-flex",alignItems:"center",gap:8,background:"rgba(56,189,248,.08)",border:"1px solid rgba(56,189,248,.2)",borderRadius:14,padding:"5px 15px",marginBottom:4}}>
            <span style={{fontSize:11,color:"#64748b"}}>کۆی گشتی:</span>
            <span style={{fontSize:18,fontWeight:900,background:"linear-gradient(90deg,#34d399,#38bdf8)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>{fN(totalCollected)}</span>
            <span style={{fontSize:10,color:"#64748b"}}>د.ع</span>
          </div>
          <div style={{display:"flex",gap:4,justifyContent:"center",flexWrap:"wrap"}}>
            {Object.entries(tenants).map(([k,s])=>{
              const c=s.tenants.reduce((ss,t)=>ss+getP(t.id).paid,0);
              if(!c) return null;
              return <span key={k} style={{fontSize:9,background:s.color+"22",border:`1px solid ${s.color}44`,borderRadius:999,padding:"1px 7px",color:s.color}}>{s.label}: {fN(c)}</span>;
            })}
          </div>
        </div>

        {/* Year/Month */}
        <div style={{display:"flex",gap:6,justifyContent:"center",alignItems:"center",marginBottom:8}}>
          <select value={year} onChange={e=>setYear(+e.target.value)} style={SS}>{YEARS.map(y=><option key={y}>{y}</option>)}</select>
          <select value={month} onChange={e=>setMonth(+e.target.value)} style={SS}>{MONTHS.map((m,i)=><option key={i} value={i}>{m}</option>)}</select>
        </div>

        {/* Section tabs */}
        <div style={{display:"flex",gap:4,justifyContent:"center",flexWrap:"wrap"}}>
          {Object.entries(tenants).map(([k,s])=>{
            const locked = role==="admin" && currentUser.section && k!==currentUser.section;
            return (
              <button key={k} onClick={()=>switchSection(k)}
                style={{padding:"5px 11px",borderRadius:999,border:"2px solid",borderColor:section===k?s.color:"transparent",background:section===k?s.color+"33":"rgba(255,255,255,.04)",color:section===k?"#fff":locked?"#374151":"#94a3b8",fontFamily:"inherit",fontSize:11,fontWeight:700,cursor:locked?"not-allowed":"pointer",opacity:locked?.4:1,boxShadow:section===k?`0 0 12px ${s.color}55`:"none"}}>
                {locked?"🔒":""}{s.label}
              </button>
            );
          })}
          {[["expenses","مەصرەفەکان"],["gas","⛽ گاز"],["search","🔍 گەڕان"]].map(([k,lbl])=>{
            const ownerOnly = (k==="expenses"||k==="gas") && role==="admin";
            return (
              <button key={k} onClick={()=>switchSection(k)}
                style={{padding:"5px 11px",borderRadius:999,border:"2px solid",borderColor:section===k?tabColor[k]:"transparent",background:section===k?tabColor[k]+"33":"rgba(255,255,255,.04)",color:section===k?"#fff":ownerOnly?"#374151":"#94a3b8",fontFamily:"inherit",fontSize:11,fontWeight:700,cursor:ownerOnly?"not-allowed":"pointer",opacity:ownerOnly?.35:1}}>
                {ownerOnly?"🔒 ":""}{lbl}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{maxWidth:700,margin:"0 auto",padding:"14px 12px"}}>

        {/* ── SEARCH ── */}
        {section==="search" && (
          <div>
            <div style={{background:"rgba(255,255,255,.03)",border:"1px solid #6366f133",borderRadius:13,padding:12,marginBottom:14}}>
              <h2 style={{margin:"0 0 10px",fontSize:15,fontWeight:900,color:"#a5b4fc"}}>🔍 گەڕان لە هەموو کەسانەکاندا</h2>
              <input placeholder="ناو، موبایل، ناونیشان، کۆڵان..." value={searchQ} onChange={e=>setSearchQ(e.target.value)} style={{...IS,fontSize:14,padding:"11px 14px"}} autoFocus/>
              {searchQ && <div style={{fontSize:11,color:"#64748b",marginTop:2}}>{searchRes.length} ئەنجام دۆزرایەوە</div>}
            </div>
            {searchQ && searchRes.length===0 && <p style={{textAlign:"center",color:"#64748b",padding:"30px 0"}}>هیچ ئەنجامێک نەدۆزرایەوە</p>}
            {searchRes.map(t=>{
              const due=t.ampere*getPr(t.secKey), pay=getP(t.id), debt=Math.max(0,due-pay.paid), isPaid=debt===0&&pay.paid>0;
              return(
                <div key={t.id} style={{background:"rgba(255,255,255,.03)",border:`1px solid ${isPaid?"#065f4655":"#334155"}`,borderRadius:13,padding:"11px 13px",marginBottom:7}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                    <div>
                      <div style={{fontWeight:900,fontSize:14,color:"#f1f5f9",marginBottom:2}}>{t.name}</div>
                      <div style={{fontSize:11,color:"#64748b"}}>📱 {t.phone} | 📍 {t.address}</div>
                      {t.street && <div style={{fontSize:10,color:t.secColor+"cc"}}>🏘 {t.street}</div>}
                    </div>
                    <span style={{fontSize:10,background:t.secColor+"22",border:`1px solid ${t.secColor}44`,borderRadius:999,padding:"2px 8px",color:t.secColor,whiteSpace:"nowrap"}}>{t.secLabel}</span>
                  </div>
                  <div style={{display:"flex",gap:8,marginTop:7,fontSize:11,flexWrap:"wrap"}}>
                    <span style={{color:"#94a3b8"}}>{t.ampere} ئەمپێر × {fN(getPr(t.secKey))} = <strong style={{color:"#fbbf24"}}>{fN(due)} د.ع</strong></span>
                    <span style={{color:isPaid?"#34d399":debt>0?"#f87171":"#94a3b8"}}>{isPaid?"✓ تەواو":debt>0?`قەرز: ${fN(debt)} د.ع`:"نەدراوە"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── GAS ── */}
        {section==="gas" && (
          <div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
              {[{label:"گازی حکومەت",value:govGas,color:"#16a34a",icon:"🏛"},{label:"گازی تیجاری",value:comGas,color:"#0891b2",icon:"🏪"}].map(s=>(
                <div key={s.label} style={{background:"rgba(255,255,255,.04)",borderRadius:13,padding:"12px 10px",textAlign:"center",border:`1px solid ${s.color}33`}}>
                  <div style={{fontSize:16,marginBottom:3}}>{s.icon}</div>
                  <div style={{fontSize:10,color:"#64748b",marginBottom:3}}>{s.label}</div>
                  <div style={{fontSize:20,fontWeight:900,color:s.color}}>{fN(s.value)}</div>
                  <div style={{fontSize:10,color:"#475569"}}>لتر</div>
                </div>
              ))}
            </div>
            <div style={{background:"rgba(255,255,255,.03)",border:"1px solid #16a34a33",borderRadius:13,padding:"10px 14px",marginBottom:12,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{fontWeight:700,color:"#86efac",fontSize:13}}>کۆی گشتی گاز</span>
              <span style={{fontWeight:900,fontSize:17,color:"#4ade80"}}>{fN(govGas+comGas)} لتر</span>
            </div>
            <button onClick={()=>setShowAddGas(true)} style={AB("#16a34a")}>+ تۆمارکردنی گازی نوێ</button>
            {showAddGas && (
              <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,padding:12,marginBottom:10}}>
                <div style={{fontSize:12,color:"#86efac",fontWeight:700,marginBottom:10}}>⛽ تۆمارکردنی گاز</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                  <div>
                    <div style={{fontSize:10,color:"#64748b",marginBottom:3}}>جۆری گاز</div>
                    <select value={newGas.type} onChange={e=>setNewGas(p=>({...p,type:e.target.value}))} style={{...SS,width:"100%",marginBottom:7}}><option>حکومەت</option><option>تیجاری</option></select>
                  </div>
                  <div>
                    <div style={{fontSize:10,color:"#64748b",marginBottom:3}}>بڕ (لتر)</div>
                    <input type="number" placeholder="500" value={newGas.liters} onChange={e=>setNewGas(p=>({...p,liters:e.target.value}))} style={{...IS,margin:0,marginBottom:7}}/>
                  </div>
                </div>
                <input type="date" value={newGas.date} onChange={e=>setNewGas(p=>({...p,date:e.target.value}))} style={{...IS,marginBottom:7}}/>
                <input placeholder="تێبینی..." value={newGas.note} onChange={e=>setNewGas(p=>({...p,note:e.target.value}))} style={{...IS,marginBottom:7}}/>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={handleAddGas} style={SB("#16a34a")}>پاشەکەوتکردن</button>
                  <button onClick={()=>setShowAddGas(false)} style={CB}>هەڵوەشاندن</button>
                </div>
              </div>
            )}
            {gas.length===0 && <p style={{textAlign:"center",color:"#64748b",padding:"20px 0"}}>هیچ تۆمارێک نیە</p>}
            {["حکومەت","تیجاری"].map(type=>{
              const recs=[...gas].filter(g=>g.type===type).sort((a,b)=>new Date(b.date)-new Date(a.date));
              if(!recs.length) return null;
              const clr=type==="حکومەت"?"#16a34a":"#0891b2";
              return(
                <div key={type} style={{marginBottom:16}}>
                  <div style={{padding:"6px 14px",background:clr+"22",borderRight:`4px solid ${clr}`,borderRadius:"10px 0 0 10px",marginBottom:7,fontWeight:900,fontSize:13,display:"flex",justifyContent:"space-between"}}>
                    <span>{type==="حکومەت"?"🏛 حکومەت":"🏪 تیجاری"}</span>
                    <span style={{color:clr}}>{fN(recs.reduce((s,g)=>s+g.liters,0))} لتر</span>
                  </div>
                  {recs.map(g=>(
                    <div key={g.id} style={{background:"rgba(255,255,255,.03)",border:`1px solid ${clr}22`,borderRadius:11,padding:"9px 13px",marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div>
                        <div style={{fontWeight:800,fontSize:14,color:clr}}>{fN(g.liters)} لتر</div>
                        <div style={{fontSize:10,color:"#64748b"}}>📅 {g.date}</div>
                        {g.note && <div style={{fontSize:10,color:"#94a3b8",marginTop:2}}>💬 {g.note}</div>}
                      </div>
                      {can(role,"deleteGas") && (
                        <button onClick={()=>removeGas(g.id)} style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.3)",color:"#f87171",borderRadius:6,padding:"3px 9px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>🗑</button>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {/* ── EXPENSES ── */}
        {section==="expenses" && (
          <div style={{background:"rgba(255,255,255,.03)",border:"1px solid #f59e0b33",borderRadius:13,padding:12,marginBottom:12}}>
            <h2 style={{margin:"0 0 10px",fontSize:15,fontWeight:900,color:"#fbbf24"}}>📋 مەصرەفەکانی {MONTHS[month]} {year}</h2>
            <button onClick={()=>setShowAddExpense(true)} style={AB("#f59e0b")}>+ زیادکردنی مەصرەف</button>
            {showAddExpense && (
              <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,padding:12,marginBottom:10}}>
                <input placeholder="ناوی مەصرەف" value={newExpense.name} onChange={e=>setNewExpense(p=>({...p,name:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
                <input placeholder="بڕی پارە" type="number" value={newExpense.amount} onChange={e=>setNewExpense(p=>({...p,amount:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
                <div style={{display:"flex",gap:8}}>
                  <button onClick={handleAddExpense} style={SB("#f59e0b")}>پاشەکەوتکردن</button>
                  <button onClick={()=>setShowAddExpense(false)} style={CB}>هەڵوەشاندن</button>
                </div>
              </div>
            )}
            {currentExpenses.length===0 && <p style={{textAlign:"center",color:"#64748b",padding:"18px 0"}}>هیچ مەصرەفێک نیە</p>}
            {currentExpenses.map(exp=>(
              <div key={exp.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(245,158,11,.08)",borderRadius:9,padding:"9px 13px",marginBottom:7,border:"1px solid rgba(245,158,11,.2)"}}>
                <span style={{fontWeight:700,fontSize:14}}>{exp.name}</span>
                <div style={{display:"flex",alignItems:"center",gap:8}}>
                  <span style={{color:"#fbbf24",fontWeight:900,fontSize:15}}>{fN(exp.amount)} د.ع</span>
                  {can(role,"deleteExpense") && <button onClick={()=>removeExpense(exp.id)} style={{background:"rgba(239,68,68,.2)",border:"none",color:"#f87171",borderRadius:6,padding:"3px 9px",cursor:"pointer",fontFamily:"inherit"}}>✕</button>}
                </div>
              </div>
            ))}
            {currentExpenses.length>0 && (
              <div style={{marginTop:12,padding:12,borderRadius:11,background:"rgba(245,158,11,.1)",border:"2px solid #f59e0b",display:"flex",justifyContent:"space-between"}}>
                <span style={{fontWeight:900,fontSize:15}}>کۆی مەصرەفەکان</span>
                <span style={{fontWeight:900,fontSize:17,color:"#fbbf24"}}>{fN(totalExpenses)} د.ع</span>
              </div>
            )}
          </div>
        )}

        {/* ── SECTION VIEW ── */}
        {!["expenses","gas","search"].includes(section) && (
          <>
            {/* Ampere summary */}
            <div style={{background:"rgba(255,255,255,.04)",border:`2px solid ${scColor}44`,borderRadius:14,marginBottom:12,overflow:"hidden"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 14px"}}>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:18}}>⚡</span>
                  <div>
                    <div style={{fontSize:11,color:"#64748b"}}>کۆی ئەمپێرەکان</div>
                    <div style={{fontSize:20,fontWeight:900,color:scColor}}>{curSec.tenants.reduce((s,t)=>s+t.ampere,0)} ئەمپێر</div>
                  </div>
                </div>
                <div style={{fontSize:11,color:"#64748b"}}>{curSec.tenants.length} کەس</div>
              </div>
            </div>

            {/* Stats */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:11}}>
              {[
                {label:"کۆی دەبێت",value:curSec.tenants.reduce((s,t)=>s+getDue(t,section),0),color:"#38bdf8"},
                {label:"وەرگیراو",value:curSec.tenants.reduce((s,t)=>s+getP(t.id).paid,0),color:"#34d399"},
                {label:"قەرز",value:curSec.tenants.reduce((s,t)=>s+getDebt(t,section),0),color:"#f87171"},
              ].map(st=>(
                <div key={st.label} style={{background:"rgba(255,255,255,.04)",borderRadius:11,padding:"9px 5px",textAlign:"center",border:`1px solid ${st.color}33`}}>
                  <div style={{fontSize:9,color:"#64748b",marginBottom:2}}>{st.label}</div>
                  <div style={{fontSize:13,fontWeight:900,color:st.color}}>{fN(st.value)}</div>
                  <div style={{fontSize:9,color:"#475569"}}>د.ع</div>
                </div>
              ))}
            </div>

            {/* Price */}
            <div style={{background:"rgba(255,255,255,.03)",border:`1px solid ${scColor}33`,borderRadius:13,padding:12,marginBottom:10}}>
              <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
                <span style={{fontWeight:700,color:"#94a3b8",fontSize:11}}>نرخی ئەمپێر ({MONTHS[month]}):</span>
                <span style={{fontWeight:900,color:"#fbbf24",fontSize:13}}>{fN(getPr(section))} د.ع</span>
                {can(role,"updatePrice") ? (
                  <div style={{display:"flex",gap:5,flex:1,minWidth:160}}>
                    <input type="number" placeholder="نرخی نوێ" value={priceInput} onChange={e=>setPriceInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handlePriceChange()} style={{...IS,margin:0,flex:1,padding:"6px 9px",fontSize:12}}/>
                    <button onClick={handlePriceChange} style={{background:scColor,border:"none",color:"#fff",borderRadius:9,padding:"6px 11px",cursor:"pointer",fontFamily:"inherit",fontSize:11,fontWeight:700}}>نوێ</button>
                  </div>
                ) : (
                  <span style={{fontSize:10,color:"#475569",background:"rgba(255,255,255,.05)",borderRadius:6,padding:"3px 9px"}}>🔒 تەنها خاوەن</span>
                )}
              </div>
            </div>

            {/* Streets */}
            {(hasStreets || section==="salah" || section==="numan") && (
              <div style={{marginBottom:9}}>
                <div style={{display:"flex",gap:4,flexWrap:"wrap",alignItems:"center",marginBottom:4}}>
                  <button onClick={()=>setActiveStreet("all")} style={{padding:"4px 11px",borderRadius:999,border:`1px solid ${activeStreet==="all"?scColor:"rgba(255,255,255,.1)"}`,background:activeStreet==="all"?scColor+"33":"transparent",color:activeStreet==="all"?"#fff":"#64748b",cursor:"pointer",fontFamily:"inherit",fontSize:11,fontWeight:activeStreet==="all"?700:400}}>هەموو</button>
                  {(curSec.streets||[]).map(s=>(
                    <button key={s} onClick={()=>setActiveStreet(s)} style={{padding:"4px 11px",borderRadius:999,border:`1px solid ${activeStreet===s?scColor:"rgba(255,255,255,.1)"}`,background:activeStreet===s?scColor+"33":"transparent",color:activeStreet===s?"#fff":"#64748b",cursor:"pointer",fontFamily:"inherit",fontSize:11,fontWeight:activeStreet===s?700:400}}>{s}</button>
                  ))}
                  <button onClick={()=>{setShowStreets(!showStreets);setShowAddTenant(false);}} style={{padding:"4px 9px",borderRadius:999,border:`1px dashed ${scColor}88`,background:showStreets?scColor+"22":"transparent",color:scColor,cursor:"pointer",fontFamily:"inherit",fontSize:13}}>➕</button>
                </div>
                {showStreets && (
                  <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,padding:12,marginBottom:7}}>
                    <div style={{fontSize:11,color:"#94a3b8",fontWeight:700,marginBottom:7}}>🏘 بەڕێوەبردنی کۆڵانەکان</div>
                    <div style={{display:"flex",gap:5,marginBottom:9}}>
                      <input placeholder="ناوی کۆڵانی نوێ" value={newStreetName} onChange={e=>setNewStreetName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleAddStreet()} style={{...IS,margin:0,flex:1,padding:"7px 11px",fontSize:12}}/>
                      <button onClick={handleAddStreet} style={{background:scColor,border:"none",color:"#fff",borderRadius:9,padding:"7px 11px",cursor:"pointer",fontFamily:"inherit",fontSize:12,fontWeight:700}}>+</button>
                    </div>
                    {(curSec.streets||[]).map(s=>(
                      <div key={s} style={{display:"flex",justifyContent:"space-between",alignItems:"center",background:"rgba(255,255,255,.04)",borderRadius:7,padding:"6px 11px",marginBottom:4,border:"1px solid rgba(255,255,255,.07)"}}>
                        <span style={{fontWeight:700,fontSize:12}}>{s}</span>
                        <div style={{display:"flex",alignItems:"center",gap:7}}>
                          <span style={{fontSize:9,color:"#64748b"}}>{curSec.tenants.filter(t=>t.street===s).length} کەس</span>
                          {can(role,"deleteStreet") && (
                            <button onClick={()=>handleDeleteStreet(s)} style={{background:"rgba(239,68,68,.1)",border:"1px solid rgba(239,68,68,.3)",color:"#f87171",borderRadius:6,padding:"3px 9px",cursor:"pointer",fontSize:11,fontFamily:"inherit"}}>🗑</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button onClick={()=>{setShowAddTenant(!showAddTenant);setEditingTenant(null);setShowStreets(false);}} style={AB(scColor)}>+ زیادکردنی کەسی نوێ</button>
            {showAddTenant && (
              <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.1)",borderRadius:12,padding:12,marginBottom:10}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:7}}>
                  <input placeholder="ناو" value={newTenant.name} onChange={e=>setNewTenant(p=>({...p,name:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
                  <input placeholder="ژمارە موبایل" value={newTenant.phone} onChange={e=>setNewTenant(p=>({...p,phone:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
                </div>
                <input placeholder="ناونیشان" value={newTenant.address} onChange={e=>setNewTenant(p=>({...p,address:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
                {(curSec.streets||[]).length>0 && (
                  <select value={newTenant.street} onChange={e=>setNewTenant(p=>({...p,street:e.target.value}))} style={{...SS,width:"100%",marginBottom:7}}>
                    <option value="">کۆڵانەکە هەڵبژێرە</option>
                    {curSec.streets.map(s=><option key={s}>{s}</option>)}
                  </select>
                )}
                <input placeholder="ژمارەی ئەمپێر" type="number" value={newTenant.ampere} onChange={e=>setNewTenant(p=>({...p,ampere:e.target.value}))} style={IS} onFocus={scrollIntoView}/>
                <div style={{display:"flex",gap:7}}>
                  <button onClick={handleAddTenant} style={SB(scColor)}>پاشەکەوتکردن</button>
                  <button onClick={()=>setShowAddTenant(false)} style={CB}>هەڵوەشاندن</button>
                </div>
              </div>
            )}

            {/* Tenant list */}
            <div style={{marginTop:9}}>
              {hasStreets && activeStreet==="all" ? (
                <>
                  {(curSec.streets||[]).map(street=>{
                    const st=curSec.tenants.filter(t=>t.street===street);
                    if(!st.length) return null;
                    return(
                      <div key={street} style={{marginBottom:14}}>
                        <div style={{padding:"5px 13px",background:scColor+"22",borderRight:`4px solid ${scColor}`,borderRadius:"9px 0 0 9px",marginBottom:6,fontWeight:900,fontSize:12}}>{street}</div>
                        {st.map(t=><TenantCard key={t.id} {...tcProps(t)}/>)}
                      </div>
                    );
                  })}
                  {(()=>{
                    const ns=curSec.tenants.filter(t=>!t.street);
                    if(!ns.length) return null;
                    return(
                      <div style={{marginBottom:14}}>
                        <div style={{padding:"5px 13px",background:"rgba(100,116,139,.15)",borderRight:"4px solid #64748b",borderRadius:"9px 0 0 9px",marginBottom:6,fontWeight:900,fontSize:12,color:"#94a3b8"}}>کۆڵان نەدیاری</div>
                        {ns.map(t=><TenantCard key={t.id} {...tcProps(t)}/>)}
                      </div>
                    );
                  })()}
                </>
              ) : (
                filteredTenants.map(t=><TenantCard key={t.id} {...tcProps(t)}/>)
              )}
            </div>
          </>
        )}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        select option { background: #1e293b; color: #e2e8f0; }
        input:focus, select:focus { outline: none; border-color: rgba(56,189,248,.5) !important; }
        input { scroll-margin-bottom: 120px; }
        button:active { transform: scale(.97); }
      `}</style>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
//  ROOT
// ═══════════════════════════════════════════════════════════════════════════════
export default function App() {
  // ── Auto-login: remember logged-in user across app closes ──────────────────
  const [currentUser, setCurrentUser] = useState(()=>{
    try { const v=localStorage.getItem("molida_session"); return v?JSON.parse(v):null; } catch{ return null; }
  });
  const [logs, setLogs] = useState(() => purgeLogs(_store.logs));
  const [ownerMode, setOwnerMode] = useState("dashboard");
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncMsg, setSyncMsg] = useState("");

  // Online/offline listeners
  useEffect(()=>{
    const goOnline = () => {
      setIsOnline(true);
      setSyncMsg("🔄 sync دەکرێت...");
      setTimeout(()=>{
        syncAllToFirebase(_store);
        setSyncMsg("☁️ sync تەواو بوو");
        setTimeout(()=>setSyncMsg(""),3000);
      }, 800);
    };
    const goOffline = () => {
      setIsOnline(false);
      setSyncMsg("📴 ئۆفڵاین — زانیارییەکان لە موبایل پاشەکەوتن");
      setTimeout(()=>setSyncMsg(""),4000);
    };
    window.addEventListener("online",  goOnline);
    window.addEventListener("offline", goOffline);
    // if already online at mount, sync once
    if(navigator.onLine) { setTimeout(()=>syncAllToFirebase(_store), 2000); }
    return ()=>{ window.removeEventListener("online",goOnline); window.removeEventListener("offline",goOffline); };
  },[]);

  const addLog = entry => {
    const newEntry = { ...entry, ts: Date.now() };
    setLogs(prev => {
      const updated = purgeLogs([newEntry, ...prev]).slice(0, 300);
      _store.logs = updated;
      LS.set("logs", updated);
      pushToFirebase("logs", updated);
      return updated;
    });
  };

  const handleLogin = user => {
    setCurrentUser(user);
    setOwnerMode("dashboard");
    try { localStorage.setItem("molida_session", JSON.stringify(user)); } catch{}
    addLog({ action:"LOGIN", label:`${user.username} چووەژوورەوە`, actor:user.username, section:user.section||"system" });
  };

  const handleLogout = () => {
    if (currentUser) addLog({ action:"LOGOUT", label:`${currentUser.username} چووەدەرەوە`, actor:currentUser.username, section:currentUser.section||"system" });
    setCurrentUser(null);
    setOwnerMode("dashboard");
    try { localStorage.removeItem("molida_session"); } catch{}
  };

  const SyncBanner = syncMsg ? (
    <div style={{position:"fixed",bottom:12,left:"50%",transform:"translateX(-50%)",background:"rgba(15,23,42,.95)",border:"1px solid rgba(56,189,248,.3)",borderRadius:999,padding:"7px 18px",color:"#38bdf8",fontSize:11,fontWeight:700,zIndex:9998,whiteSpace:"nowrap",boxShadow:"0 4px 20px rgba(0,0,0,.4)"}}>
      {syncMsg}
    </div>
  ) : null;

  const OnlineDot = (
    <div style={{position:"fixed",top:8,left:12,zIndex:9997,display:"flex",alignItems:"center",gap:4,background:"rgba(15,23,42,.8)",borderRadius:999,padding:"3px 9px",border:"1px solid rgba(255,255,255,.08)"}}>
      <div style={{width:6,height:6,borderRadius:"50%",background:isOnline?"#34d399":"#f87171",boxShadow:isOnline?"0 0 6px #34d399":"0 0 6px #f87171"}}/>
      <span style={{fontSize:9,color:isOnline?"#34d399":"#f87171",fontFamily:"'Amiri',serif"}}>{isOnline?"ئۆنلاین":"ئۆفڵاین"}</span>
    </div>
  );

  if (!currentUser) return <>{OnlineDot}{SyncBanner}<LoginScreen onLogin={handleLogin} /></>;

  if (currentUser.role === "owner") {
    if (ownerMode === "dashboard") {
      return (
        <>{OnlineDot}{SyncBanner}<OwnerDashboard
          currentUser={currentUser}
          logs={logs}
          onLogout={handleLogout}
          onManage={() => setOwnerMode("manage")}
          tenants={_store.tenants}
          payments={_store.payments}
          prices={_store.prices}
        /></>
      );
    }
    return (
      <>{OnlineDot}{SyncBanner}<MainApp
        currentUser={currentUser}
        logs={logs}
        addLog={addLog}
        onLogout={handleLogout}
        onBack={() => setOwnerMode("dashboard")}
      /></>
    );
  }

  return (
    <MainApp
      currentUser={currentUser}
      logs={logs}
      addLog={addLog}
      onLogout={handleLogout}
      onBack={null}
    />
  );
}
