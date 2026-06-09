import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, getDoc, deleteDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase/config';
import { EQUIPOS_MUNDIAL } from './MundialData';

// ── Colores ──────────────────────────────────────────────────
const C = {
  bg:'#020f08', surf:'#061a0f', surfH:'#0a2414', surfHH:'#0f2e1a',
  border:'rgba(0,229,160,0.12)', borderB:'rgba(0,229,160,0.3)',
  primary:'#00e5a0', gold:'#f5c518', navy:'#0d2233',
  text:'#d0ece0', sub:'#5a8a70', white:'#ffffff', red:'#ef4444',
};

// ── Banderas CDN ─────────────────────────────────────────────
const FLAG_CODES = {
  ARG:'ar',BRA:'br',URU:'uy',COL:'co',ECU:'ec',PAR:'py',VEN:'ve',
  USA:'us',MEX:'mx',CAN:'ca',CRC:'cr',HON:'hn',
  FRA:'fr',ESP:'es',ENG:'gb-eng',GER:'de',POR:'pt',NED:'nl',BEL:'be',
  CRO:'hr',SUI:'ch',AUT:'at',TUR:'tr',SRB:'rs',SCO:'gb-sct',DEN:'dk',
  POL:'pl',UKR:'ua',HUN:'hu',
  MAR:'ma',SEN:'sn',NGA:'ng',RSA:'za',ALG:'dz',CMR:'cm',
  EGY:'eg',TUN:'tn',COD:'cd',GHA:'gh',
  JPN:'jp',KOR:'kr',IRN:'ir',AUS:'au',KSA:'sa',QAT:'qa',IRQ:'iq',JOR:'jo',
  NZL:'nz',
};

function Flag({ cod, size=28 }) {
  const iso = FLAG_CODES[cod];
  const [err, setErr] = useState(false);
  const eq = EQUIPOS_MUNDIAL.find(e=>e.codigo===cod);
  if (!iso || err) return <span style={{fontSize:size*.72+'px'}}>{eq?.bandera||'🏳️'}</span>;
  return (
    <img src={`https://flagcdn.com/w${size*2}/${iso}.png`} alt={cod}
      onError={()=>setErr(true)}
      style={{width:size,height:Math.round(size*.67),objectFit:'cover',borderRadius:3,border:'1px solid rgba(255,255,255,.2)',flexShrink:0,display:'inline-block'}}/>
  );
}

// ── Helpers simulación ───────────────────────────────────────
const delay = ms => new Promise(r => setTimeout(r, ms));
const GRUPOS = 'ABCDEFGHIJKL'.split('');
const RONDAS_KO = ['R32','R16','QF','SF'];
const RONDA_LABEL = {R32:'Ronda de 32',R16:'Octavos de Final',QF:'Cuartos de Final',SF:'Semifinales','3P':'Tercer Puesto',Final:'GRAN FINAL'};

function calcFuerza(jug) {
  if (!jug?.length) return 70;
  return Math.round(jug.map(j=>{
    const a=j.atributos;
    if(j.posicion==='Arquero') return (a.def*3+a.fis*2+a.reg)/6;
    if(['Defensor Central','Lateral Derecho','Lateral Izquierdo'].includes(j.posicion)) return (a.def*2+a.fis*2+a.pas+a.vel)/6;
    if(['Mediocampista','Volante Ofensivo'].includes(j.posicion)) return (a.pas*2+a.reg*2+a.tir+a.fis)/6;
    return (a.tir*2+a.vel*2+a.reg+a.pas)/6;
  }).reduce((a,b)=>a+b,0)/jug.length);
}

function poisson(lam) {
  let L=Math.exp(-lam),k=0,p=1;
  do{k++;p*=Math.random();}while(p>L);
  return k-1;
}

function asignarGoles(jugadores, n) {
  const pool = jugadores.filter(j=>['Delantero Centro','Segunda Punta','Extremo Derecho','Extremo Izquierdo','Volante Ofensivo'].includes(j.posicion));
  const mids = jugadores.filter(j=>j.posicion==='Mediocampista');
  const all = [...pool,...pool,...mids];
  const goles = [];
  for(let i=0;i<n;i++){
    const s=all[Math.floor(Math.random()*all.length)];
    if(s) goles.push({nombre:s.nombre,dorsal:s.dorsal,minuto:Math.floor(Math.random()*90)+1});
  }
  return goles;
}

function getEq(cod) { return EQUIPOS_MUNDIAL.find(e=>e.codigo===cod); }

function simPartido(eq1, eq2) {
  const f1=calcFuerza(eq1.jugadores), f2=calcFuerza(eq2.jugadores);
  const diff=(f1-f2)/100;
  const g1=poisson(Math.max(0.2,1.5+diff*2.5));
  const g2=poisson(Math.max(0.2,1.5-diff*2.5));
  return {
    g1, g2,
    goles1: asignarGoles(eq1.jugadores, g1),
    goles2: asignarGoles(eq2.jugadores, g2),
  };
}

function simPenales(eq1, eq2) {
  const s=[0,0];
  for(let i=0;i<5;i++){if(Math.random()>.25)s[0]++;if(Math.random()>.25)s[1]++;}
  if(s[0]===s[1]) return {ganador:Math.random()>.5?0:1};
  return {ganador:s[0]>s[1]?0:1};
}

function computeAll() {
  // Fase de grupos
  const resultados={}, tablas={};
  GRUPOS.forEach(g=>{
    const eqs=EQUIPOS_MUNDIAL.filter(e=>e.grupo===g);
    tablas[g]={};
    eqs.forEach(e=>{tablas[g][e.codigo]={nombre:e.nombre,codigo:e.codigo,PJ:0,G:0,E:0,P:0,GF:0,GC:0,Pts:0};});
    resultados[g]=[];
    for(let i=0;i<eqs.length;i++) for(let j=i+1;j<eqs.length;j++){
      const e1=eqs[i],e2=eqs[j],r=simPartido(e1,e2);
      resultados[g].push({eq1:e1.codigo,eq2:e2.codigo,...r,n1:e1.nombre,n2:e2.nombre});
      const t1=tablas[g][e1.codigo],t2=tablas[g][e2.codigo];
      t1.PJ++;t2.PJ++;t1.GF+=r.g1;t1.GC+=r.g2;t2.GF+=r.g2;t2.GC+=r.g1;
      if(r.g1>r.g2){t1.G++;t1.Pts+=3;t2.P++;}
      else if(r.g2>r.g1){t2.G++;t2.Pts+=3;t1.P++;}
      else{t1.E++;t2.E++;t1.Pts++;t2.Pts++;}
    }
  });

  // Clasificados
  const clas={}, terceros=[];
  GRUPOS.forEach(g=>{
    const t=Object.values(tablas[g]).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GC)-(a.GF-a.GC)||b.GF-a.GF);
    clas[g]={primero:t[0],segundo:t[1]};
    terceros.push({...t[2],grupo:g});
  });
  const mejores3=terceros.sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GC)-(a.GF-a.GC)).slice(0,8);

  // KO
  const P=GRUPOS.map(g=>clas[g].primero.codigo);
  const S=GRUPOS.map(g=>clas[g].segundo.codigo);
  const T=mejores3.map(t=>t.codigo);
  const r32pairs=[[P[0],T[0]],[S[1],S[2]],[P[2],T[1]],[S[3],S[4]],[P[4],T[2]],[S[5],S[6]],[P[6],T[3]],[S[7],S[8]],[P[8],T[4]],[S[9],S[10]],[P[10],T[5]],[P[1],S[0]],[P[3],T[6]],[P[5],T[7]],[P[7],S[11]],[P[9],P[11]]];

  const rondas={};
  const jugarKO=(c1,c2)=>{
    const e1=getEq(c1),e2=getEq(c2);
    if(!e1||!e2) return null;
    const r=simPartido(e1,e2);
    let ganador=c1,pen=false;
    if(r.g1<r.g2) ganador=c2;
    else if(r.g1===r.g2){const p=simPenales(e1,e2);ganador=p.ganador===0?c1:c2;pen=true;}
    return {eq1:c1,eq2:c2,...r,ganador,pen,n1:e1.nombre,n2:e2.nombre};
  };

  rondas.R32=r32pairs.map(([c1,c2])=>jugarKO(c1,c2)).filter(Boolean);
  ['R16','QF','SF'].forEach((r,idx)=>{
    const prev=rondas[['R32','R16','QF'][idx]];
    const gans=prev.map(p=>p.ganador);
    rondas[r]=[];
    for(let i=0;i<gans.length;i+=2){
      if(!gans[i]||!gans[i+1]) continue;
      const res=jugarKO(gans[i],gans[i+1]);
      if(res) rondas[r].push(res);
    }
  });
  const sf=rondas.SF;
  const perd=sf.map(p=>p.eq1===p.ganador?p.eq2:p.eq1);
  if(perd[0]&&perd[1]){const r=jugarKO(perd[0],perd[1]);if(r)rondas['3P']=[r];}
  const fins=sf.map(p=>p.ganador);
  if(fins[0]&&fins[1]){const r=jugarKO(fins[0],fins[1]);if(r)rondas.Final=[r];}

  // Estadísticas de goleadores
  const goleadores={};
  const addGoles=(goles,eqCod)=>{
    goles.forEach(g=>{
      const key=`${eqCod}_${g.dorsal}`;
      if(!goleadores[key]) goleadores[key]={nombre:g.nombre,equipo:eqCod,goles:0,dorsal:g.dorsal};
      goleadores[key].goles++;
    });
  };
  GRUPOS.forEach(g=>resultados[g].forEach(p=>{addGoles(p.goles1,p.eq1);addGoles(p.goles2,p.eq2);}));
  Object.values(rondas).flat().filter(Boolean).forEach(p=>{addGoles(p.goles1,p.eq1);addGoles(p.goles2,p.eq2);});
  const topScorers=Object.values(goleadores).sort((a,b)=>b.goles-a.goles).slice(0,20);

  const campeonCod=rondas.Final?.[0]?.ganador;
  const campeon=campeonCod?getEq(campeonCod):null;

  return {resultados,tablas,clas,mejores3,rondas,topScorers,campeon,fecha:new Date().toISOString()};
}

// ── Menú ─────────────────────────────────────────────────────
const MENU=[
  {icon:'🔍',label:'Explorar Torneo',path:'/explorar-torneo'},
  {icon:'➕',label:'Crear Torneo',path:'/crear-torneo'},
  {icon:'🏆',label:'Mis Torneos',path:'/mis-torneos'},
  {icon:'👟',label:'Plantel',path:'/jugadores'},
  {icon:'🌍',label:'Mundial 2026',path:'/mundial'},
  {icon:'⚡',label:'Crear Partido',path:'/crear-partido'},
  {icon:'📅',label:'Mis Partidos',path:'/mis-partidos'},
  {icon:'📊',label:'Mis Estadísticas',path:'/estadisticas'},
  {icon:'🔔',label:'Notificaciones',path:'/notificaciones'},
  {icon:'⚙️',label:'Configuración',path:'/configuracion'},
];

// ── Componentes UI ───────────────────────────────────────────
function MatchCard({ p, size='md' }) {
  const pad = size==='sm' ? '8px 10px' : '11px 14px';
  const flagSz = size==='sm' ? 22 : 28;
  const nameStyle = { fontSize: size==='sm'?'.75rem':'.82rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:90 };
  return (
    <div style={{display:'flex',alignItems:'center',gap:8,padding:pad,borderRadius:10,background:'rgba(0,229,160,.04)',border:`1px solid ${C.border}`,marginBottom:6}}>
      <Flag cod={p.eq1} size={flagSz}/>
      <span style={{...nameStyle,color:p.ganador===p.eq1||p.ganador===undefined?C.text:C.sub,fontWeight:p.ganador===p.eq1?700:400}}>{p.n1}</span>
      <div style={{background:C.navy,color:C.white,padding:'3px 12px',borderRadius:8,fontFamily:'Montserrat,sans-serif',fontWeight:800,fontSize:'.9rem',flexShrink:0,border:`1px solid ${C.borderB}`,minWidth:52,textAlign:'center'}}>
        {p.g1} – {p.g2}
        {p.pen&&<div style={{fontSize:'.55rem',color:C.primary,fontWeight:700}}>PEN</div>}
      </div>
      <span style={{...nameStyle,textAlign:'right',color:p.ganador===p.eq2||p.ganador===undefined?C.text:C.sub,fontWeight:p.ganador===p.eq2?700:400}}>{p.n2}</span>
      <Flag cod={p.eq2} size={flagSz}/>
    </div>
  );
}

// ── Página principal ─────────────────────────────────────────
export default function MundialPage({ user, rol }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState('grupos');
  const [mundial, setMundial] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [grupoSel, setGrupoSel] = useState('A');

  // Animation state
  const [animando, setAnimando] = useState(false);
  const [animFase, setAnimFase] = useState('idle');
  const [animGrupo, setAnimGrupo] = useState(null);
  const [gruposMostrados, setGruposMostrados] = useState([]);
  const [matchesMostrados, setMatchesMostrados] = useState({});
  const [animRonda, setAnimRonda] = useState(null);
  const [rondasMostradas, setRondasMostradas] = useState({});
  const [finalMostrada, setFinalMostrada] = useState(false);
  const [campeonMostrado, setCampeonMostrado] = useState(false);
  const cancelRef = useRef(false);
  const contentRef = useRef(null);
  const scrollToContent = () => { setTimeout(()=>contentRef.current?.scrollIntoView({behavior:'smooth',block:'start'}), 100); };

  useEffect(()=>{
    const cargar=async()=>{
      try{const snap=await getDoc(doc(db,'mundiales',user.uid));if(snap.exists())setMundial(snap.data());}catch(e){}
      setCargando(false);
    };
    cargar();
  },[user.uid]);

  const resetAnim=()=>{
    setGruposMostrados([]);setMatchesMostrados({});setAnimGrupo(null);
    setAnimRonda(null);setRondasMostradas({});setFinalMostrada(false);setCampeonMostrado(false);
    setAnimFase('idle');
  };

  const simular=async()=>{
    if(animando) return;
    cancelRef.current=false;
    setAnimando(true);
    setMundial(null);
    resetAnim();

    await delay(200);
    const data=computeAll();
    // Setear datos inmediatamente para que la UI pueda mostrarlos durante la animación
    setMundial(data);

    // ── FASE GRUPOS ──────────────────────────────────────────
    setAnimFase('grupos');
    setTab('grupos');
    scrollToContent();

    for(let gi=0;gi<GRUPOS.length;gi++){
      if(cancelRef.current) break;
      const g=GRUPOS[gi];
      setAnimGrupo(g);
      setGrupoSel(g);
      await delay(300);
      const matches=data.resultados[g];
      for(let mi=0;mi<matches.length;mi++){
        if(cancelRef.current) break;
        await delay(380);
        setMatchesMostrados(prev=>({...prev,[g]:(prev[g]||0)+1}));
      }
      await delay(500);
      setGruposMostrados(prev=>[...prev,g]);
    }
    if(cancelRef.current){setAnimando(false);return;}

    // ── CLASIFICADOS ─────────────────────────────────────────
    setAnimFase('clasificados');
    await delay(2500);
    if(cancelRef.current){setAnimando(false);return;}

    // ── ELIMINATORIA ─────────────────────────────────────────
    setAnimFase('eliminatoria');
    setTab('elimina');
    scrollToContent();
    await delay(800);

    const rondasOrden=['R32','R16','QF','SF','3P','Final'];
    for(const ronda of rondasOrden){
      if(cancelRef.current) break;
      if(!data.rondas[ronda]?.length) continue;
      setAnimRonda(ronda);
      await delay(600);
      const matches=data.rondas[ronda];
      for(let mi=0;mi<matches.length;mi++){
        if(cancelRef.current) break;
        const isFinal=ronda==='Final';
        await delay(isFinal?900:480);
        setRondasMostradas(prev=>({...prev,[ronda]:(prev[ronda]||0)+1}));
      }
      await delay(ronda==='Final'?2000:700);
      if(ronda==='Final') setFinalMostrada(true);
    }
    if(cancelRef.current){setAnimando(false);return;}

    // ── CAMPEÓN ──────────────────────────────────────────────
    setAnimFase('campeon');
    await delay(1200);
    setCampeonMostrado(true);
    setTab('campeon');
    scrollToContent();

    // Guardar en Firestore
    try{
      await setDoc(doc(db,'mundiales',user.uid),data);
      // mundial ya estaba seteado al inicio de la animación
      // Generar notificaciones del mundial
      const notifBase={uid:user.uid,leida:false,manual:false,fecha:new Date().toISOString()};
      const batch=[];
      if(data.campeon){
        batch.push(addDoc(collection(db,'notificaciones'),{...notifBase,tipo:'resultado',titulo:`🏆 ¡${data.campeon.nombre} es el nuevo Campeón del Mundo!`,mensaje:`${data.campeon.nombre} se consagró campeón en el Mundial 2026. Una simulación histórica.`}));
      }
      if(data.topScorers[0]){
        batch.push(addDoc(collection(db,'notificaciones'),{...notifBase,tipo:'resultado',titulo:`⚽ Goleador del Mundial: ${data.topScorers[0].nombre}`,mensaje:`${data.topScorers[0].nombre} (${getEq(data.topScorers[0].equipo)?.nombre}) terminó como máximo goleador con ${data.topScorers[0].goles} goles.`}));
      }
      await Promise.all(batch);
    }catch(e){console.error(e);}

    setAnimando(false);
  };

  const cancelar=()=>{cancelRef.current=true;setAnimando(false);resetAnim();};

  const eliminar=async()=>{
    if(!window.confirm('¿Eliminar la simulación?')) return;
    try{await deleteDoc(doc(db,'mundiales',user.uid));}catch(e){}
    setMundial(null);resetAnim();setAnimFase('idle');
  };

  const tablaGrupo=g=>{
    if(!mundial?.tablas?.[g]) return [];
    return Object.values(mundial.tablas[g]).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GC)-(a.GF-a.GC)||b.GF-a.GF);
  };

  const canShowTab=t=>{
    if(animando) return false;
    if(!mundial) return false;
    return true;
  };

  return (
    <div translate="no" style={{minHeight:'100vh',background:C.bg,fontFamily:"Inter,sans-serif",color:C.text}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Inter:wght@400;500;600;700&display=swap');
        @media(min-width:768px){.m-sb{transform:translateX(0)!important}.m-ov{display:none!important}.m-main{margin-left:220px!important}.m-ham{display:none!important}}
        @media(max-width:767px){.m-main{margin-left:0!important;padding:1rem!important;padding-top:4.5rem!important}}
        .m-sb{width:220px;min-height:calc(100vh - 64px);position:fixed;top:64px;left:0;z-index:160;transform:translateX(-100%);transition:transform .25s;overflow-y:auto;border-right:1px solid ${C.border}}
        .m-ham{background:transparent;border:none;color:#fff;font-size:1.4rem;cursor:pointer;display:block;padding:4px 8px}
        .nav-i{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:8px;cursor:pointer;font-size:.78rem;text-transform:uppercase;letter-spacing:.04em;transition:all .15s;color:rgba(255,255,255,.6)}
        .nav-i.act{background:rgba(0,229,160,.12);color:${C.primary};font-weight:700}
        .tab-b{padding:8px 18px;border-radius:10px;font-weight:700;cursor:pointer;font-size:.82rem;border:1.5px solid ${C.border};transition:all .2s;background:rgba(0,229,160,.05);color:${C.sub}}
        .tab-b.act{background:${C.primary};color:#000;border-color:${C.primary};box-shadow:0 4px 16px rgba(0,229,160,.25)}
        .tab-b:disabled{opacity:.3;cursor:not-allowed}
        .grp-tab{padding:6px 12px;border-radius:8px;font-size:.72rem;font-weight:700;cursor:pointer;border:1px solid ${C.border};letter-spacing:.06em;transition:all .15s;background:rgba(0,229,160,.04);color:${C.sub}}
        .grp-tab.act{background:${C.primary};color:#000;border-color:${C.primary}}
        @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
        @keyframes fadeIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        @keyframes glow{0%,100%{box-shadow:0 0 30px rgba(245,197,24,.25)}50%{box-shadow:0 0 60px rgba(245,197,24,.5)}}
        @keyframes slideIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}
        @keyframes champion{0%{opacity:0;transform:scale(.8)}60%{transform:scale(1.05)}100%{opacity:1;transform:scale(1)}}
        .fade-in{animation:fadeIn .4s ease forwards}
        .slide-in{animation:slideIn .35s ease forwards}
        .champ-card{animation:champion .8s ease forwards}
        .champ-glow{animation:glow 2s ease-in-out infinite}
        .score-f{font-family:Montserrat,sans-serif;font-weight:800}
        .title-f{font-family:Montserrat,sans-serif}
        .pulse-dot{animation:pulse-d 1.5s ease-in-out infinite}
        @keyframes pulse-d{0%,100%{opacity:1}50%{opacity:.3}}
      `}</style>

      {/* Navbar */}
      <header style={{position:'fixed',top:0,left:0,right:0,height:64,background:`linear-gradient(90deg,${C.navy},#0a1f14)`,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 1.25rem',zIndex:100,borderBottom:`1px solid ${C.border}`,boxShadow:'0 4px 24px rgba(0,0,0,.5)'}}>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          <button className="m-ham" onClick={()=>setSidebarOpen(o=>!o)}>☰</button>
          <div>
            <div className="title-f" style={{color:C.white,fontWeight:900,fontSize:'1.05rem',letterSpacing:'.02em',lineHeight:1}}>WORLD CUP <span style={{color:C.primary}}>2026</span></div>
            <div style={{color:C.sub,fontSize:'.6rem',fontWeight:700,letterSpacing:'.12em'}}>USA · CANADA · MEXICO</div>
          </div>
        </div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          {animando&&<button onClick={cancelar} style={{background:'rgba(239,68,68,.15)',border:'1px solid rgba(239,68,68,.3)',color:'#fca5a5',padding:'6px 12px',borderRadius:8,cursor:'pointer',fontSize:'.78rem',fontWeight:600}}>✕ Cancelar</button>}
          {mundial&&!animando&&<button onClick={eliminar} style={{background:'rgba(239,68,68,.12)',border:'1px solid rgba(239,68,68,.25)',color:'#fca5a5',padding:'6px 12px',borderRadius:8,cursor:'pointer',fontSize:'.78rem',fontWeight:600}}>🗑️ Eliminar</button>}
          <button onClick={simular} disabled={animando}
            style={{background:animando?C.surfH:C.gold,border:'none',color:animando?C.sub:'#000',padding:'8px 18px',borderRadius:8,cursor:animando?'not-allowed':'pointer',fontSize:'.85rem',fontWeight:800,display:'flex',alignItems:'center',gap:6}}>
            {animando?<><span style={{display:'inline-block',animation:'spin .8s linear infinite'}}>⚽</span>Simulando...</>:mundial?'🔄 Re-simular':'▶ Simular Mundial'}
          </button>
        </div>
      </header>

      {/* Overlay */}
      {sidebarOpen&&<div className="m-ov" style={{position:'fixed',inset:0,background:'rgba(0,0,0,.6)',zIndex:155,display:'block'}} onClick={()=>setSidebarOpen(false)}/>}

      {/* Sidebar */}
      <nav className="m-sb" style={{background:C.navy}}>
        <div style={{padding:'1.25rem .75rem',borderBottom:`1px solid ${C.border}`,textAlign:'center',marginBottom:8}}>
          <div style={{fontSize:'2rem',marginBottom:4}}>🌍</div>
          <div className="title-f" style={{color:C.primary,fontWeight:800,fontSize:'.78rem',letterSpacing:'.08em'}}>MUNDIAL 2026</div>
          <div style={{color:'rgba(255,255,255,.4)',fontSize:'.65rem',marginTop:2}}>{user?.displayName}</div>
        </div>
        {MENU.map((m,i)=>{const act=window.location.pathname===m.path;return(
          <div key={i} className={`nav-i${act?' act':''}`} onClick={()=>{navigate(m.path);setSidebarOpen(false);}}>
            <span>{m.icon}</span>{m.label}
          </div>
        );})}
      </nav>

      {/* Main */}
      <main className="m-main" style={{marginLeft:220,padding:'80px 1.5rem 3rem',minWidth:0}}>

        {/* Banner de fase durante animación */}
        {animando&&(
          <div style={{background:`linear-gradient(135deg,${C.navy},${C.surfHH})`,borderRadius:16,padding:'1.25rem 1.5rem',marginBottom:'1.25rem',border:`1px solid ${C.borderB}`,display:'flex',alignItems:'center',gap:12}}>
            <span style={{fontSize:'1.5rem',display:'inline-block',animation:'spin .8s linear infinite'}}>⚽</span>
            <div>
              <div className="title-f" style={{color:C.primary,fontWeight:800,fontSize:'.82rem',letterSpacing:'.1em'}}>
                {animFase==='grupos'&&`SIMULANDO FASE DE GRUPOS — GRUPO ${animGrupo||'...'}`}
                {animFase==='clasificados'&&'DETERMINANDO CLASIFICADOS...'}
                {animFase==='eliminatoria'&&`FASE ELIMINATORIA — ${RONDA_LABEL[animRonda]||'...'}`}
                {animFase==='campeon'&&'🏆 ¡CAMPEÓN DEL MUNDO!'}
              </div>
              <div style={{color:C.sub,fontSize:'.72rem',marginTop:2}}>
                {animFase==='grupos'&&`Grupos completados: ${gruposMostrados.length}/12`}
                {animFase==='eliminatoria'&&`Partidos revelados: ${Object.values(rondasMostradas).reduce((a,b)=>a+b,0)}`}
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        {!animando&&(
          <div style={{display:'flex',gap:8,marginBottom:'1.25rem',flexWrap:'wrap'}}>
            {[{key:'grupos',ic:'📊',lb:'Fase de Grupos'},{key:'elimina',ic:'⚡',lb:'Eliminatoria'},{key:'campeon',ic:'🏆',lb:'Campeón'}].map(t=>(
              <button key={t.key} className={`tab-b${tab===t.key?' act':''}`} disabled={!mundial} onClick={()=>mundial&&setTab(t.key)}>
                {t.ic} {t.lb}
              </button>
            ))}
          </div>
        )}

        <div ref={contentRef}/>
        {cargando?(
          <div style={{textAlign:'center',padding:'5rem',color:C.primary}}>
            <div style={{fontSize:'3rem',animation:'spin 1s linear infinite',display:'inline-block'}}>⚽</div>
            <p style={{marginTop:'1rem',fontWeight:600}}>Cargando...</p>
          </div>
        ):(!mundial&&!animando)?(
          <div style={{textAlign:'center',padding:'5rem 2rem',background:C.surfH,borderRadius:20,border:`1px solid ${C.border}`}}>
            <div style={{fontSize:'5rem',marginBottom:'1rem'}}>🌍</div>
            <h2 className="title-f" style={{color:C.white,fontWeight:900,marginBottom:8,fontSize:'1.8rem'}}>Mundial 2026</h2>
            <p style={{color:C.sub,marginBottom:'1.5rem',maxWidth:400,margin:'0 auto 1.5rem'}}>48 selecciones con jugadores y atributos reales. Presioná para ver la simulación paso a paso.</p>
            <button onClick={simular} style={{padding:'14px 36px',background:C.gold,border:'none',borderRadius:12,fontWeight:900,cursor:'pointer',color:'#000',fontSize:'1.05rem',fontFamily:'Montserrat,sans-serif'}}>▶ Simular Mundial 2026</button>
          </div>
        ):(
          <>
            {/* ── GRUPOS (animación o estático) ── */}
            {(tab==='grupos'||(animando&&(animFase==='grupos'||animFase==='clasificados')))&&(
              <div>
                {/* Selector grupo */}
                <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:'1rem'}}>
                  {GRUPOS.map(g=>{
                    const done=gruposMostrados.includes(g)||(mundial&&!animando);
                    return(
                      <button key={g} className={`grp-tab${grupoSel===g?' act':''}`}
                        onClick={()=>{setGrupoSel(g);}}
                        style={{position:'relative',opacity:(!animando||done||animGrupo===g)?1:.4}}>
                        {g}
                        {animando&&animGrupo===g&&<span className="pulse-dot" style={{position:'absolute',top:-4,right:-4,width:7,height:7,borderRadius:'50%',background:C.primary,display:'block'}}/>}
                        {(gruposMostrados.includes(g))&&<span style={{position:'absolute',top:-4,right:-4,width:7,height:7,borderRadius:'50%',background:C.primary,display:'block'}}/>}
                      </button>
                    );
                  })}
                </div>

                <div style={{display:'grid',gridTemplateColumns:'minmax(0,1.1fr) minmax(0,1fr)',gap:'1rem'}}>
                  {/* Tabla */}
                  <div style={{background:C.surfH,borderRadius:16,border:`1px solid ${C.border}`,overflow:'hidden'}}>
                    <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`,display:'flex',alignItems:'center',gap:10}}>
                      <div className="title-f" style={{color:C.gold,fontWeight:800,fontSize:'.88rem',letterSpacing:'.06em'}}>GRUPO {grupoSel}</div>
                      <div style={{color:C.sub,fontSize:'.68rem',fontWeight:700}}>CLASIFICACIÓN</div>
                    </div>
                    <table style={{width:'100%',borderCollapse:'collapse',fontSize:'.8rem'}}>
                      <thead>
                        <tr style={{background:'rgba(0,229,160,.05)'}}>
                          {['#','EQUIPO','PJ','G','E','P','GF','GC','DG','PTS'].map(h=>(
                            <th key={h} style={{padding:'7px 8px',textAlign:h==='EQUIPO'||h==='#'?'left':'center',color:C.sub,fontWeight:700,fontSize:'.65rem',letterSpacing:'.08em',borderBottom:`1px solid ${C.border}`}}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tablaGrupo(grupoSel).map((row,idx)=>(
                          <tr key={row.codigo} className="fade-in" style={{background:idx<2?'rgba(0,229,160,.04)':'transparent',borderBottom:`1px solid rgba(0,229,160,.06)`}}>
                            <td style={{padding:'8px 8px',color:idx===0?C.gold:idx===1?C.primary:C.sub,fontWeight:800,fontSize:'.75rem'}}>{idx+1}</td>
                            <td style={{padding:'8px 4px'}}>
                              <div style={{display:'flex',alignItems:'center',gap:5}}>
                                {idx<2&&<div style={{width:3,height:14,borderRadius:2,background:idx===0?C.gold:C.primary,flexShrink:0}}/>}
                                <Flag cod={row.codigo} size={20}/>
                                <span style={{color:idx<2?C.white:C.text,fontWeight:idx<2?700:400,fontSize:'.75rem',whiteSpace:'nowrap'}}>{row.nombre}</span>
                              </div>
                            </td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:C.sub}}>{row.PJ}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:'#4ade80'}}>{row.G}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:C.sub}}>{row.E}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:'#f87171'}}>{row.P}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:C.text}}>{row.GF}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:C.text}}>{row.GC}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',color:row.GF-row.GC>0?'#4ade80':row.GF-row.GC<0?'#f87171':C.sub}}>{row.GF-row.GC>0?'+':''}{row.GF-row.GC}</td>
                            <td style={{padding:'8px 6px',textAlign:'center',fontWeight:900,color:C.gold,fontSize:'.88rem'}}>{row.Pts}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Partidos */}
                  <div style={{background:C.surfH,borderRadius:16,border:`1px solid ${C.border}`,overflow:'hidden'}}>
                    <div style={{padding:'12px 16px',borderBottom:`1px solid ${C.border}`}}>
                      <div className="title-f" style={{color:C.primary,fontWeight:700,fontSize:'.68rem',letterSpacing:'.1em'}}>RESULTADOS — GRUPO {grupoSel}</div>
                    </div>
                    <div style={{padding:'10px 12px'}}>
                      {(()=>{
                        const src=mundial?.resultados?.[grupoSel]||[];
                        const isCompleted = gruposMostrados.includes(grupoSel);
                        const count=animando&&!isCompleted?(matchesMostrados[grupoSel]||0):src.length;
                        return src.slice(0,count).map((p,i)=>(
                          <div key={i} className="slide-in" style={{animationDelay:`${i*50}ms`}}>
                            <MatchCard p={p} size="sm"/>
                          </div>
                        ));
                      })()}
                      {animando&&animGrupo===grupoSel&&(
                        <div style={{color:C.primary,fontSize:'.72rem',fontWeight:700,textAlign:'center',padding:'8px',animation:'pulse-d 1s infinite'}}>⚽ Simulando...</div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Clasificados banner */}
                {(animFase==='clasificados'||(mundial&&!animando&&tab==='grupos'))&&mundial?.clas&&(
                  <div className="fade-in" style={{marginTop:'1.25rem',background:`linear-gradient(135deg,${C.surfHH},${C.surfH})`,borderRadius:16,padding:'1.25rem',border:`1px solid ${C.borderB}`}}>
                    <div className="title-f" style={{color:C.primary,fontWeight:800,fontSize:'.78rem',letterSpacing:'.1em',marginBottom:'1rem'}}>✅ CLASIFICADOS POR GRUPO</div>
                    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(200px,1fr))',gap:8}}>
                      {GRUPOS.map(g=>{
                        if(!mundial?.clas?.[g]) return null;
                        const {primero,segundo}=mundial.clas[g];
                        return(
                          <div key={g} style={{background:'rgba(0,229,160,.06)',borderRadius:10,padding:'10px 12px',border:`1px solid ${C.border}`}}>
                            <div style={{color:C.sub,fontSize:'.65rem',fontWeight:700,letterSpacing:'.08em',marginBottom:6}}>GRUPO {g}</div>
                            <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4}}>
                              <span style={{color:C.gold,fontSize:'.65rem',fontWeight:800}}>1°</span>
                              <Flag cod={primero.codigo} size={16}/>
                              <span style={{color:C.white,fontSize:'.78rem',fontWeight:700}}>{primero.nombre}</span>
                              <span style={{color:C.gold,fontSize:'.7rem',fontWeight:800,marginLeft:'auto'}}>{primero.Pts}pts</span>
                            </div>
                            <div style={{display:'flex',alignItems:'center',gap:6}}>
                              <span style={{color:C.primary,fontSize:'.65rem',fontWeight:800}}>2°</span>
                              <Flag cod={segundo.codigo} size={16}/>
                              <span style={{color:C.text,fontSize:'.78rem'}}>{segundo.nombre}</span>
                              <span style={{color:C.primary,fontSize:'.7rem',fontWeight:700,marginLeft:'auto'}}>{segundo.Pts}pts</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── ELIMINATORIA ── */}
            {(tab==='elimina'||(animando&&(animFase==='eliminatoria'||animFase==='campeon')))&&mundial&&(
              <div style={{display:'flex',flexDirection:'column',gap:'1rem'}}>
                {['R32','R16','QF','SF','3P','Final'].map(ronda=>{
                  const partidos=mundial?.rondas?.[ronda]||[];
                  if(!partidos.length) return null;
                  const count=animando?(rondasMostradas[ronda]||0):partidos.length;
                  if(animando&&count===0) return null;
                  const isFinal=ronda==='Final';
                  return(
                    <div key={ronda} className="fade-in" style={{background:C.surfH,borderRadius:16,border:`1px solid ${isFinal?'rgba(245,197,24,.4)':C.border}`,overflow:'hidden',boxShadow:isFinal?'0 0 40px rgba(245,197,24,.12)':'none'}}>
                      <div style={{padding:'10px 16px',background:isFinal?'rgba(245,197,24,.08)':'rgba(0,229,160,.04)',borderBottom:`1px solid ${isFinal?'rgba(245,197,24,.2)':C.border}`,display:'flex',alignItems:'center',gap:8}}>
                        <span>{isFinal?'🏆':ronda==='3P'?'🥉':ronda==='SF'?'🌟':ronda==='QF'?'⭐':'⚡'}</span>
                        <span className="title-f" style={{fontWeight:800,fontSize:'.78rem',letterSpacing:'.1em',color:isFinal?C.gold:C.primary}}>{RONDA_LABEL[ronda]}</span>
                        <span style={{marginLeft:'auto',color:C.sub,fontSize:'.68rem'}}>{count}/{partidos.length} partidos</span>
                        {animando&&animRonda===ronda&&<span className="pulse-dot" style={{width:7,height:7,borderRadius:'50%',background:C.primary,display:'inline-block'}}/>}
                      </div>
                      <div style={{padding:'10px',display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:6}}>
                        {partidos.slice(0,count).map((p,i)=>(
                          <div key={i} className="slide-in" style={{animationDelay:`${i*60}ms`}}>
                            <MatchCard p={p}/>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ── CAMPEÓN ── */}
            {(tab==='campeon'||(animando&&animFase==='campeon'))&&mundial?.campeon&&(
              <div style={{maxWidth:680,margin:'0 auto'}}>
                <div className={campeonMostrado?'champ-card':''} style={{background:`linear-gradient(135deg,${C.navy},${C.surfHH},rgba(245,197,24,.06))`,borderRadius:24,padding:'3rem 2rem',textAlign:'center',border:'2px solid rgba(245,197,24,.4)',marginBottom:'1.25rem',position:'relative',overflow:'hidden'}} {...(campeonMostrado?{className:'champ-card champ-glow'}:{})}>
                  <div style={{position:'absolute',top:0,left:0,right:0,height:3,background:'linear-gradient(90deg,transparent,#f5c518,transparent)'}}/>
                  <div style={{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',fontSize:'10rem',opacity:.04,pointerEvents:'none'}}>🏆</div>
                  <div style={{position:'relative'}}>
                    <div style={{display:'inline-block',background:'rgba(245,197,24,.15)',border:'1px solid rgba(245,197,24,.4)',borderRadius:20,padding:'4px 16px',marginBottom:16}}>
                      <span style={{color:C.gold,fontSize:'.68rem',fontWeight:800,letterSpacing:'.18em'}}>CAMPEÓN DEL MUNDO · FIFA 2026</span>
                    </div>
                    <div style={{fontSize:'4.5rem',marginBottom:10,filter:'drop-shadow(0 0 20px rgba(245,197,24,.5))'}}>🏆</div>
                    <div style={{marginBottom:10}}>
                      <Flag cod={mundial.campeon.codigo} size={64}/>
                    </div>
                    <h1 className="title-f" style={{color:C.white,fontSize:'2.8rem',fontWeight:900,marginBottom:4,textTransform:'uppercase',letterSpacing:'-.01em'}}>{mundial.campeon.nombre}</h1>
                    <p style={{color:C.primary,fontSize:'.88rem',fontWeight:600,letterSpacing:'.08em',marginBottom:'1.5rem'}}>{mundial.campeon.continente} · MEDIA {calcFuerza(mundial.campeon.jugadores)}</p>
                    <div style={{display:'flex',justifyContent:'center',gap:10,flexWrap:'wrap'}}>
                      {[['👥',`${mundial.campeon.jugadores.length} jugadores`],['⭐',`Media ${calcFuerza(mundial.campeon.jugadores)}`],['🌍',mundial.campeon.continente]].map(([ic,lb],i)=>(
                        <div key={i} style={{background:'rgba(255,255,255,.08)',border:'1px solid rgba(255,255,255,.15)',borderRadius:10,padding:'7px 14px',display:'flex',alignItems:'center',gap:6}}>
                          <span>{ic}</span><span style={{color:C.white,fontWeight:600,fontSize:'.8rem'}}>{lb}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Final score */}
                {mundial.rondas?.Final?.[0]&&(()=>{
                  const fin=mundial.rondas.Final[0];
                  const subCod=fin.ganador===fin.eq1?fin.eq2:fin.eq1;
                  const sub=getEq(subCod);
                  return(
                    <div style={{background:C.surfH,borderRadius:16,padding:'1.5rem',marginBottom:'1.25rem',border:'1px solid rgba(245,197,24,.2)'}}>
                      <div className="title-f" style={{color:C.gold,fontSize:'.68rem',fontWeight:800,letterSpacing:'.12em',marginBottom:'1rem'}}>🏆 GRAN FINAL — RESULTADO</div>
                      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'1rem'}}>
                        <div style={{textAlign:'center',flex:1}}>
                          <Flag cod={mundial.campeon.codigo} size={40}/>
                          <div className="title-f" style={{color:C.white,fontWeight:800,fontSize:'.88rem',marginTop:6}}>{mundial.campeon.nombre}</div>
                          <div style={{color:C.gold,fontSize:'.65rem',fontWeight:700,marginTop:2}}>🏆 CAMPEÓN</div>
                        </div>
                        <div style={{textAlign:'center'}}>
                          <div className="score-f" style={{background:C.navy,color:C.gold,padding:'10px 22px',borderRadius:12,fontSize:'1.5rem',border:'1px solid rgba(245,197,24,.3)'}}>
                            {fin.g1} – {fin.g2}
                          </div>
                          {fin.pen&&<div style={{color:C.primary,fontSize:'.62rem',fontWeight:700,marginTop:4}}>PENALES</div>}
                        </div>
                        <div style={{textAlign:'center',flex:1,opacity:.65}}>
                          <Flag cod={subCod} size={40}/>
                          <div className="title-f" style={{color:C.sub,fontWeight:600,fontSize:'.88rem',marginTop:6}}>{sub?.nombre}</div>
                          <div style={{color:C.sub,fontSize:'.65rem',marginTop:2}}>🥈 SUBCAMPEÓN</div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Goleadores */}
                {mundial.topScorers?.length>0&&(
                  <div style={{background:C.surfH,borderRadius:16,padding:'1.25rem',marginBottom:'1.25rem',border:`1px solid ${C.border}`}}>
                    <div className="title-f" style={{color:C.primary,fontSize:'.68rem',fontWeight:800,letterSpacing:'.1em',marginBottom:'1rem'}}>⚽ GOLEADORES DEL TORNEO</div>
                    {mundial.topScorers.slice(0,10).map((s,i)=>{
                      const eq=getEq(s.equipo);
                      return(
                        <div key={i} style={{display:'flex',alignItems:'center',gap:10,padding:'7px 8px',borderRadius:8,background:i<3?'rgba(0,229,160,.05)':'transparent',marginBottom:4}}>
                          <div className="score-f" style={{width:26,height:26,borderRadius:6,background:i===0?C.gold:i===1?'rgba(192,192,192,.3)':i===2?'rgba(205,127,50,.3)':'rgba(0,229,160,.1)',color:i===0?'#000':C.primary,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.75rem',flexShrink:0}}>{i+1}</div>
                          <Flag cod={s.equipo} size={20}/>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{color:C.white,fontWeight:600,fontSize:'.82rem',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{s.nombre}</div>
                            <div style={{color:C.sub,fontSize:'.65rem'}}>{eq?.nombre}</div>
                          </div>
                          <div className="score-f" style={{background:C.primary+'22',color:C.primary,borderRadius:8,padding:'3px 10px',fontWeight:800,fontSize:'.82rem',flexShrink:0}}>{s.goles} ⚽</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Mejores jugadores del campeón */}
                <div style={{background:C.surfH,borderRadius:16,padding:'1.25rem',border:`1px solid ${C.border}`}}>
                  <div className="title-f" style={{color:C.primary,fontSize:'.68rem',fontWeight:800,letterSpacing:'.1em',marginBottom:'1rem'}}>⭐ TOP JUGADORES DEL CAMPEÓN</div>
                  {mundial.campeon.jugadores
                    .map(j=>({...j,media:Math.round(Object.values(j.atributos).reduce((a,b)=>a+b,0)/6)}))
                    .sort((a,b)=>b.media-a.media).slice(0,8)
                    .map((j,i)=>{
                      const medals=['🥇','🥈','🥉'];
                      const mc=j.media>=85?C.primary:j.media>=75?'#60a5fa':j.media>=65?C.gold:'#f87171';
                      return(
                        <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 8px',borderRadius:8,background:i<3?'rgba(0,229,160,.04)':'transparent',marginBottom:4}}>
                          <span style={{fontSize:'.85rem',width:20,textAlign:'center'}}>{medals[i]||`${i+1}`}</span>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{color:C.white,fontWeight:600,fontSize:'.8rem',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{j.nombre}</div>
                            <div style={{color:C.sub,fontSize:'.62rem'}}>{j.posicion}</div>
                          </div>
                          <div style={{background:mc+'22',color:mc,borderRadius:6,padding:'3px 10px',fontWeight:800,fontSize:'.78rem',flexShrink:0}}>{j.media}</div>
                        </div>
                      );
                    })}
                </div>

                <div style={{textAlign:'center',marginTop:'1rem',color:C.sub,fontSize:'.72rem'}}>
                  Simulado el {new Date(mundial.fecha).toLocaleString('es-AR')} · Re-simulá para otro resultado
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}