import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// ── Demo animación ────────────────────────────────────────────
function DemoAnimacion() {
  const [step, setStep] = useState(0);
  const steps = [
    { title:"1. Creá tu torneo", content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'white',borderRadius:12,padding:'1.25rem'}}>
          <div style={{fontWeight:700,fontSize:'.9rem',marginBottom:'1rem',color:'#0d1f18'}}>📋 Datos del torneo</div>
          {[['Nombre','Fútbol 5 Primavera'],['Deporte','Fútbol 5'],['Equipos','8 equipos'],['Sede','Club Municipal Nº15']].map(([l,v],i)=>(
            <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid #e8f0ec',fontSize:'.82rem'}}>
              <span style={{color:'#94a39b'}}>{l}</span><span style={{fontWeight:600,color:'#2d7a5f'}}>{v}</span>
            </div>
          ))}
          <div style={{marginTop:'1rem',background:'#00e5a0',borderRadius:8,padding:10,textAlign:'center',fontWeight:800,fontSize:'.85rem',color:'#0d1f18'}}>🏆 Generar Torneo</div>
        </div>
      </div>
    )},
    { title:"2. Fixture automático", content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'white',borderRadius:12,padding:'1.25rem'}}>
          <div style={{fontWeight:700,fontSize:'.9rem',marginBottom:'1rem',color:'#0d1f18'}}>🏆 Cuadro del Torneo</div>
          {[['La Plata FC','Los Halcones','2 – 1'],['Deportivo Sur','Estrella Roja','0 – 3'],['Club Norte','Barrio Unido','– – –']].map(([l,v,g],i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 10px',marginBottom:6,background:'#f8faf9',borderRadius:8,fontSize:'.78rem'}}>
              <span style={{fontWeight:600}}>{l}</span>
              <span style={{background:'#00e5a0',padding:'2px 8px',borderRadius:100,fontWeight:800,fontSize:'.72rem',color:'#0d1f18'}}>{g}</span>
              <span style={{fontWeight:600}}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    )},
    { title:"3. Compartí con un link", content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'white',borderRadius:12,padding:'1.5rem',textAlign:'center'}}>
          <div style={{fontSize:'2.5rem',marginBottom:12}}>🔗</div>
          <div style={{fontWeight:700,fontSize:'.9rem',marginBottom:8,color:'#0d1f18'}}>¡Torneo creado con éxito!</div>
          <div style={{background:'#f8faf9',border:'1px dashed #4caf87',borderRadius:8,padding:10,fontSize:'.72rem',color:'#2d7a5f',fontFamily:'monospace',marginBottom:12}}>fixturear.app/torneo/futbol5-primavera</div>
          <div style={{display:'flex',gap:8}}>
            <div style={{flex:1,background:'#e8f0ec',borderRadius:8,padding:8,fontSize:'.75rem',fontWeight:600,color:'#2d7a5f'}}>📋 Copiar</div>
            <div style={{flex:1,background:'#00e5a0',borderRadius:8,padding:8,fontSize:'.75rem',fontWeight:800,color:'#0d1f18'}}>Ver Fixture</div>
          </div>
        </div>
      </div>
    )},
    { title:"4. ¡Campeón!", content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'linear-gradient(135deg,#0d1f18,#1a3a2a)',borderRadius:12,padding:'1.5rem',textAlign:'center'}}>
          <div style={{fontSize:'3rem',marginBottom:8}}>🏆</div>
          <div style={{color:'#00e5a0',fontSize:'.72rem',fontWeight:700,letterSpacing:'.15em',textTransform:'uppercase',marginBottom:8}}>⭐ CAMPEÓN ⭐</div>
          <div style={{width:64,height:64,borderRadius:'50%',background:'#e53935',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.3rem',fontWeight:900,color:'white',margin:'0 auto 10px'}}>LPF</div>
          <div style={{color:'white',fontWeight:800,fontSize:'1.1rem'}}>La Plata FC</div>
          <div style={{color:'rgba(255,255,255,.5)',fontSize:'.78rem',marginTop:4}}>🥇 Campeón · 🏅 Título · ⭐ Élite</div>
        </div>
      </div>
    )},
  ];
  useEffect(()=>{const t=setInterval(()=>setStep(s=>(s+1)%steps.length),2500);return()=>clearInterval(t);},[]);
  return(
    <div>
      <div style={{display:'flex',gap:4,justifyContent:'center',padding:'10px 12px',background:'rgba(0,0,0,.2)',flexWrap:'wrap'}}>
        {steps.map((s,i)=>(
          <div key={i} onClick={()=>setStep(i)} style={{display:'flex',alignItems:'center',gap:5,cursor:'pointer',padding:'4px 10px',borderRadius:100,background:i===step?'rgba(0,229,160,.2)':'transparent',transition:'all .2s'}}>
            <div style={{width:7,height:7,borderRadius:'50%',background:i===step?'#00e5a0':'rgba(255,255,255,.2)',transition:'all .3s'}}/>
            <span style={{fontSize:'.62rem',color:i===step?'#00e5a0':'rgba(255,255,255,.3)',fontWeight:600,whiteSpace:'nowrap'}}>{s.title}</span>
          </div>
        ))}
      </div>
      <div style={{minHeight:210}}>{steps[step].content}</div>
      <div style={{height:3,background:'rgba(255,255,255,.1)'}}>
        <div style={{height:'100%',background:'#00e5a0',width:`${((step+1)/steps.length)*100}%`,transition:'width .3s ease',borderRadius:'0 2px 2px 0'}}/>
      </div>
    </div>
  );
}

// ── Modal Planes ──────────────────────────────────────────────
function ModalPlanes({ onClose, onRegistro }) {
  const planes = [
    { nombre:'Free',  precio:'Gratis',  color:'#4caf87', icono:'⚽', descripcion:'Para empezar a organizar sin costo.',
      features:['Hasta 3 torneos activos','Fixture automático','Link público para compartir','Tabla de posiciones','Soporte por email'], cta:'Empezar gratis', accion:onRegistro },
    { nombre:'Pro',   precio:'$4.990',  sub:'/mes', color:'#f4d03f', icono:'🏆', descripcion:'Para managers serios que quieren más control.', destacado:true,
      features:['Torneos ilimitados','Todo lo del plan Free','Estadísticas avanzadas','Exportar fixture en PDF','Logo personalizado','Soporte prioritario 24hs'], cta:'Activar Pro →', accion:onClose },
    { nombre:'Club',  precio:'$12.990', sub:'/mes', color:'#8b5cf6', icono:'🏟️', descripcion:'Para clubes con múltiples torneos.',
      features:['Todo lo del plan Pro','Hasta 5 managers','Panel del club','Dominio personalizado','Integración WhatsApp','Soporte dedicado'], cta:'Contactar ventas', accion:onClose },
  ];
  return(
    <div onClick={onClose} style={{position:'fixed',inset:0,zIndex:300,background:'rgba(2,8,12,.95)',backdropFilter:'blur(12px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem',overflowY:'auto'}}>
      <div onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:900,padding:'1rem 0'}}>
        <div style={{textAlign:'center',marginBottom:'2rem',position:'relative'}}>
          <button onClick={onClose} style={{position:'absolute',right:0,top:0,background:'rgba(255,255,255,.1)',border:'1px solid rgba(255,255,255,.2)',color:'white',width:36,height:36,borderRadius:'50%',cursor:'pointer',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
          <div style={{background:'rgba(244,208,63,.12)',border:'1px solid rgba(244,208,63,.4)',color:'#f4d03f',padding:'5px 14px',borderRadius:100,fontSize:'.72rem',fontWeight:700,letterSpacing:'.1em',display:'inline-block',marginBottom:'1rem'}}>💎 PLANES Y PRECIOS</div>
          <h2 style={{color:'white',fontWeight:900,fontSize:'1.8rem',marginBottom:6}}>Elegí el plan que mejor se adapta</h2>
          <p style={{color:'rgba(255,255,255,.45)',fontSize:'.9rem'}}>Sin contratos. Cancelá cuando quieras.</p>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(250px,1fr))',gap:'1.1rem'}}>
          {planes.map((p,i)=>(
            <div key={i} style={{background:p.destacado?'linear-gradient(135deg,#1a0a00,#2d1a00)':'rgba(255,255,255,.04)',borderRadius:20,border:`2px solid ${p.destacado?p.color:'rgba(255,255,255,.1)'}`,padding:'1.75rem',display:'flex',flexDirection:'column',position:'relative',boxShadow:p.destacado?`0 0 40px ${p.color}33`:'none'}}>
              {p.destacado&&<div style={{position:'absolute',top:-12,left:'50%',transform:'translateX(-50%)',background:p.color,color:'#000',padding:'3px 14px',borderRadius:100,fontSize:'.7rem',fontWeight:800,whiteSpace:'nowrap'}}>⭐ MÁS POPULAR</div>}
              <div style={{fontSize:'2rem',marginBottom:8}}>{p.icono}</div>
              <div style={{color:p.color,fontWeight:800,fontSize:'1.05rem',marginBottom:4}}>{p.nombre}</div>
              <div style={{display:'flex',alignItems:'baseline',gap:4,marginBottom:8}}>
                <span style={{color:'white',fontWeight:900,fontSize:'1.7rem'}}>{p.precio}</span>
                {p.sub&&<span style={{color:'rgba(255,255,255,.35)',fontSize:'.82rem'}}>{p.sub}</span>}
              </div>
              <p style={{color:'rgba(255,255,255,.45)',fontSize:'.8rem',marginBottom:'1rem',lineHeight:1.5}}>{p.descripcion}</p>
              <div style={{flex:1,display:'flex',flexDirection:'column',gap:7,marginBottom:'1.25rem'}}>
                {p.features.map((f,j)=>(
                  <div key={j} style={{display:'flex',alignItems:'center',gap:8,fontSize:'.8rem',color:'rgba(255,255,255,.75)'}}>
                    <span style={{color:p.color,fontWeight:700,flexShrink:0}}>✓</span>{f}
                  </div>
                ))}
              </div>
              <button onClick={p.accion}
                style={{padding:11,background:p.destacado?p.color:'transparent',border:`2px solid ${p.color}`,borderRadius:12,color:p.destacado?'#000':p.color,fontWeight:800,cursor:'pointer',fontSize:'.88rem',transition:'all .2s'}}
                onMouseEnter={e=>{if(!p.destacado){e.currentTarget.style.background=p.color;e.currentTarget.style.color='#000';}}}
                onMouseLeave={e=>{if(!p.destacado){e.currentTarget.style.background='transparent';e.currentTarget.style.color=p.color;}}}>
                {p.cta}
              </button>
            </div>
          ))}
        </div>
        <p style={{textAlign:'center',color:'rgba(255,255,255,.2)',fontSize:'.72rem',marginTop:'1.25rem'}}>Los precios están en ARS. Podés cambiar de plan en cualquier momento.</p>
      </div>
    </div>
  );
}

// ── Feature content ───────────────────────────────────────────
const featureContent = {
  fixture:{ titulo:'⚡ Fixtures automáticos', desc:'Ingresás los equipos y FixtureAR genera automáticamente todos los cruces.',
    body:<div style={{background:'#1a3a2a',borderRadius:14,padding:'1.25rem'}}>
      {[['Cuartos','La Plata FC','Los Halcones','2–1'],['Cuartos','Deportivo Sur','Estrella Roja','3–0'],['Final','La Plata FC','Deportivo Sur','1–0']].map(([r,l,v,g],i)=>(
        <div key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'9px 12px',marginBottom:6,background:'rgba(255,255,255,.05)',borderRadius:10,fontSize:'.8rem'}}>
          <span style={{color:'#94a39b',minWidth:55}}>{r}</span>
          <span style={{color:'white',fontWeight:600}}>{l}</span>
          <span style={{background:'#00e5a0',padding:'3px 10px',borderRadius:100,fontWeight:800,fontSize:'.75rem',color:'#0d1f18'}}>{g}</span>
          <span style={{color:'white',fontWeight:600}}>{v}</span>
        </div>
      ))}
    </div>},
  link:{ titulo:'🔗 Compartí con un link', desc:'Cada torneo genera un enlace único para compartir por WhatsApp o Instagram.',
    body:<div style={{background:'#1a3a2a',borderRadius:14,padding:'1.5rem'}}>
      <div style={{background:'rgba(0,0,0,.3)',borderRadius:10,padding:'12px 16px',fontFamily:'monospace',fontSize:'.82rem',color:'#4caf87',marginBottom:'1rem'}}>fixturear.app/torneo/futbol5-primavera</div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {['📋 Copiar link','💬 WhatsApp','📸 Instagram','✉️ Email'].map((b,i)=>(
          <div key={i} style={{background:'rgba(255,255,255,.07)',border:'1px solid rgba(255,255,255,.12)',borderRadius:8,padding:'8px 12px',fontSize:'.75rem',color:'rgba(255,255,255,.65)',cursor:'pointer'}}>{b}</div>
        ))}
      </div>
    </div>},
  fechas:{ titulo:'📅 Fechas y horarios', desc:'Definí el calendario con fechas, horarios y sede para cada partido.',
    body:<div style={{background:'#1a3a2a',borderRadius:14,padding:'1.25rem'}}>
      {[['Sáb 25 Oct','19:30','La Plata FC','Halcones','Cancha Nº3'],['Dom 26 Oct','18:00','Deportivo Sur','Norte FC','Club Municipal'],['Sáb 1 Nov','20:00','Estrella Roja','Barrio Unido','Polideportivo']].map(([f,h,l,v,s],i)=>(
        <div key={i} style={{padding:'10px 12px',marginBottom:6,background:'rgba(255,255,255,.05)',borderRadius:10,fontSize:'.8rem'}}>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
            <span style={{color:'#00e5a0',fontWeight:700}}>{f} · {h}</span>
            <span style={{color:'#94a39b',fontSize:'.72rem'}}>📍 {s}</span>
          </div>
          <div style={{color:'white',fontWeight:600}}>{l} <span style={{color:'#94a39b'}}>vs</span> {v}</div>
        </div>
      ))}
    </div>},
  tabla:{ titulo:'📊 Tabla de posiciones', desc:'Se actualiza automáticamente con cada resultado cargado.',
    body:<div style={{background:'#1a3a2a',borderRadius:14,overflow:'hidden'}}>
      <div style={{display:'grid',gridTemplateColumns:'1.5rem 1fr repeat(4,1.8rem)',padding:'8px 12px',fontSize:'.65rem',fontWeight:700,color:'#94a39b',textTransform:'uppercase',letterSpacing:'.06em',borderBottom:'1px solid rgba(255,255,255,.08)'}}>
        <span>#</span><span>Equipo</span><span>PJ</span><span>G</span><span>P</span><span style={{color:'#00e5a0'}}>Pts</span>
      </div>
      {[['La Plata FC',4,3,0,10],['Dep. Sur',4,3,1,9],['Estrella',4,2,1,7],['Halcones',4,1,2,4]].map(([n,pj,g,p,pts],i)=>(
        <div key={i} style={{display:'grid',gridTemplateColumns:'1.5rem 1fr repeat(4,1.8rem)',padding:'9px 12px',fontSize:'.8rem',borderBottom:'1px solid rgba(255,255,255,.05)',background:i===0?'rgba(0,229,160,.08)':'transparent',alignItems:'center'}}>
          <span style={{color:i===0?'#00e5a0':'#94a39b',fontWeight:700}}>{i+1}</span>
          <span style={{color:'white',fontWeight:i===0?700:400}}>{n}</span>
          <span style={{color:'#94a39b'}}>{pj}</span>
          <span style={{color:'#4ade80'}}>{g}</span>
          <span style={{color:'#f87171'}}>{p}</span>
          <span style={{color:'#00e5a0',fontWeight:800}}>{pts}</span>
        </div>
      ))}
    </div>},
};

// ── Traducciones ──────────────────────────────────────────────
const FLAG_IMGS = { es:'https://flagcdn.com/w40/ar.png', en:'https://flagcdn.com/w40/us.png', pt:'https://flagcdn.com/w40/br.png' };
const LANGS = {
  es:{ label:'ES', badge:'NUEVA PLATAFORMA DE FIXTURES', title1:'Organizá, compartí', title2:'y ', accent:'ganá tiempo',
       sub:'Creá torneos en minutos, generá el fixture automáticamente y compartilo con todos desde cualquier dispositivo.',
       crear:'Crear un torneo', demo:'Ver la demo', planes:'💎 Planes', login:'Iniciar sesión', registro:'Registrate', empezar:'🚀 Empezar gratis',
       feats:['⚡ Fixtures automáticos','🔗 Compartí con un link','📅 Fechas y horarios','📊 Tabla de posiciones','💎 Ver planes'] },
  en:{ label:'EN', badge:'NEW FIXTURE PLATFORM', title1:'Organize, share', title2:'and ', accent:'save time',
       sub:'Create tournaments in minutes, generate the fixture automatically and share it from any device.',
       crear:'Create a tournament', demo:'Watch demo', planes:'💎 Plans', login:'Sign in', registro:'Sign up', empezar:'🚀 Get started free',
       feats:['⚡ Auto fixtures','🔗 Share with a link','📅 Set dates & times','📊 Standings table','💎 View plans'] },
  pt:{ label:'PT', badge:'NOVA PLATAFORMA DE FIXTURES', title1:'Organize, compartilhe', title2:'e ', accent:'ganhe tempo',
       sub:'Crie torneios em minutos, gere o fixture automaticamente e compartilhe com todos de qualquer dispositivo.',
       crear:'Criar torneio', demo:'Ver demo', planes:'💎 Planos', login:'Entrar', registro:'Cadastrar', empezar:'🚀 Começar grátis',
       feats:['⚡ Fixtures automáticos','🔗 Compartilhe com link','📅 Datas e horários','📊 Tabela de classificação','💎 Ver planos'] },
};
const FEAT_KEYS = ['fixture','link','fechas','tabla','planes'];

// ── Página principal ──────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();
  const [scrolled,     setScrolled]     = useState(false);
  const [showDemo,     setShowDemo]     = useState(false);
  const [showPlanes,   setShowPlanes]   = useState(false);
  const [showFeature,  setShowFeature]  = useState(null);
  const [lang,         setLang]         = useState('es');
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [carIdx,       setCarIdx]       = useState(0);
  const autoRef = useRef(null);
  const t = LANGS[lang];

  useEffect(()=>{
    const fn=()=>setScrolled(window.scrollY>20);
    window.addEventListener('scroll',fn);
    return()=>window.removeEventListener('scroll',fn);
  },[]);

  // Carrusel auto
  const resetAuto = ()=>{
    clearInterval(autoRef.current);
    autoRef.current = setInterval(()=>setCarIdx(i=>(i+1)%5), 3500);
  };
  useEffect(()=>{ resetAuto(); return()=>clearInterval(autoRef.current); },[]);
  const goTo=(i)=>{setCarIdx(i);resetAuto();};
  const prev=()=>goTo((carIdx-1+5)%5);
  const next=()=>goTo((carIdx+1)%5);

  const handleFeat=(key)=>{
    if(key==='planes'){setShowPlanes(true);return;}
    setShowFeature(key);
  };

  // 3 cards visibles centradas
  const visible=[0,1,2].map(i=>({ key:FEAT_KEYS[(carIdx+i)%5], text:t.feats[(carIdx+i)%5], isCenter:i===1 }));

  return(
    <div style={{minHeight:'100vh',background:'#021806',color:'white',fontFamily:"'Montserrat',sans-serif",overflowX:'hidden'}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800;900&family=Inter:wght@400;500;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        input,button{font-size:16px!important;touch-action:manipulation;-webkit-tap-highlight-color:transparent}

        .glass-nav{background:rgba(2,24,6,.85);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(255,255,255,.06);transition:all .3s}
        .glass-nav.sc{background:rgba(2,24,6,.97);box-shadow:0 4px 30px rgba(0,0,0,.4)}
        .glass-card{background:rgba(39,63,42,.2);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.1);transition:all .3s ease}
        .glass-card:hover{background:rgba(39,63,42,.38);border-color:rgba(0,229,160,.32);transform:translateY(-2px)}
        .btn-p{background:#00e5a0;color:#021806;font-weight:900;transition:transform .2s,box-shadow .2s;box-shadow:0 4px 18px rgba(0,229,160,.32);border:none;cursor:pointer;font-family:Montserrat,sans-serif}
        .btn-p:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(0,229,160,.52)}
        .btn-g{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.2);color:white;font-weight:700;transition:all .25s;cursor:pointer;font-family:Montserrat,sans-serif}
        .btn-g:hover{background:rgba(255,255,255,.12)}

        /* Coin flip */
        .c-letter{display:inline-block;font-size:2rem;font-weight:900;animation:coinFlip 3.2s ease-in-out infinite;transform-style:preserve-3d}
        @keyframes coinFlip{
          0%  {transform:perspective(500px) rotateY(0deg);  color:white}
          28% {transform:perspective(500px) rotateY(90deg); color:transparent}
          50% {transform:perspective(500px) rotateY(180deg);color:#00e5a0}
          78% {transform:perspective(500px) rotateY(270deg);color:transparent}
          100%{transform:perspective(500px) rotateY(360deg);color:white}
        }
        @media(max-width:480px){.c-letter{font-size:1.65rem}}

        /* Hero grid bg */
        .hero-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(0,229,160,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(0,229,160,.04) 1px,transparent 1px);background-size:60px 60px;pointer-events:none;mask-image:radial-gradient(ellipse 80% 60% at 50% 0%,black,transparent);-webkit-mask-image:radial-gradient(ellipse 80% 60% at 50% 0%,black,transparent)}
        .hero-blob{position:absolute;top:-100px;left:50%;transform:translateX(-50%);width:900px;height:600px;background:radial-gradient(circle,rgba(0,229,160,.1) 0%,transparent 70%);pointer-events:none}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        .float{animation:float 4s ease-in-out infinite}
        @keyframes fadeUp{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:translateY(0)}}
        .fu1{animation:fadeUp .7s ease forwards}
        .fu2{animation:fadeUp .7s .12s ease forwards;opacity:0}
        .fu3{animation:fadeUp .7s .24s ease forwards;opacity:0}
        .fu4{animation:fadeUp .7s .36s ease forwards;opacity:0}
        .fu5{animation:fadeUp .7s .48s ease forwards;opacity:0}

        /* Lang dropdown */
        .lang-dd{position:absolute;top:calc(100% + 8px);right:0;background:#0d2233;border:1px solid rgba(255,255,255,.12);border-radius:12px;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.4);z-index:60;min-width:130px}
        .lang-item{display:flex;align-items:center;gap:10px;padding:10px 16px;cursor:pointer;color:rgba(255,255,255,.7);font-size:.86rem;transition:background .15s}
        .lang-item:hover{background:rgba(255,255,255,.06)}
        .lang-item.active{color:#00e5a0;background:rgba(0,229,160,.1);font-weight:700}

        /* Carousel card */
        .car-card{border-radius:14px;padding:13px 18px;display:flex;align-items:center;gap:10px;cursor:pointer;transition:all .25s;white-space:nowrap;font-size:.85rem;font-weight:500;justify-content:center;overflow:hidden}
        .car-card.center{transform:scale(1.06);opacity:1;font-weight:700}
        .car-card.side{transform:scale(.94);opacity:.6}

        /* Stat card */
        .stat-c{background:rgba(11,70,25,.5);border:1px solid rgba(0,229,160,.14);border-radius:16px;padding:18px 22px;text-align:center;backdrop-filter:blur(8px);flex:1;min-width:90px}

        @media(max-width:640px){
          .hero-title{font-size:2.6rem!important}
          .hero-sub{font-size:.95rem!important}
          .cta-row{flex-direction:column;width:100%}
          .cta-row button{width:100%!important}
          .stat-row{flex-wrap:wrap}
          .stat-c{min-width:calc(50% - 8px)}
          .hide-xs{display:none!important}
        }
        @media(max-width:380px){.hero-title{font-size:2.1rem!important}}
      `}</style>

      {/* ── NAVBAR ── */}
      <header className={`glass-nav${scrolled?' sc':''}`} style={{position:'fixed',top:0,left:0,right:0,zIndex:50,height:68}}>
        <div style={{maxWidth:1200,margin:'0 auto',padding:'0 1.25rem',height:'100%',display:'flex',alignItems:'center',justifyContent:'space-between'}}>

          {/* Logo */}
          <div style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer'}} onClick={()=>navigate('/')}>
            <img src="/logo.png" alt="FixtureAR"
              onError={e=>{e.target.style.display='none';e.target.nextSibling.style.display='inline';}}
              style={{height:38,width:'auto',objectFit:'contain',filter:'drop-shadow(0 0 12px rgba(0,229,160,.45))'}}/>
            <span style={{display:'none',fontSize:'1.8rem',filter:'drop-shadow(0 0 12px rgba(0,229,160,.5))'}}>⚽</span>
            <span style={{fontSize:'1.3rem',fontWeight:900,letterSpacing:'-.02em',color:'white'}}>
              Fixture<span style={{color:'#00e5a0'}}>AR</span>
            </span>
            <img src="https://flagcdn.com/w40/ar.png" alt="AR"
              style={{width:24,height:16,objectFit:'cover',borderRadius:3,border:'1px solid rgba(255,255,255,.25)',opacity:.85}}/>
          </div>

          {/* Nav right */}
          <nav style={{display:'flex',alignItems:'center',gap:10}}>
            {/* Lang selector */}
            <div style={{position:'relative'}}>
              <button onClick={()=>setShowLangMenu(v=>!v)}
                style={{background:'rgba(255,255,255,.08)',border:'1px solid rgba(255,255,255,.16)',color:'white',padding:'7px 11px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:'.8rem',display:'flex',alignItems:'center',gap:6,fontFamily:'Montserrat,sans-serif'}}>
                <img src={FLAG_IMGS[lang]} alt={lang} style={{height:13,width:'auto',borderRadius:2}}/>
                {t.label} <span style={{fontSize:'.55rem',opacity:.5}}>▾</span>
              </button>
              {showLangMenu&&(
                <div className="lang-dd">
                  {Object.entries(LANGS).map(([k,l])=>(
                    <div key={k} className={`lang-item${lang===k?' active':''}`}
                      onClick={()=>{setLang(k);setShowLangMenu(false);}}>
                      <img src={FLAG_IMGS[k]} alt={k} style={{height:14,width:'auto',borderRadius:2}}/>
                      {k==='es'?'Español':k==='en'?'English':'Português'}
                      {lang===k&&<span style={{marginLeft:'auto',fontSize:'.7rem'}}>✓</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Planes btn */}
            <button onClick={()=>setShowPlanes(true)} className="hide-xs"
              style={{background:'transparent',border:'1px solid rgba(244,208,63,.5)',color:'#f4d03f',padding:'8px 16px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:'.82rem',transition:'all .2s',fontFamily:'Montserrat,sans-serif'}}
              onMouseEnter={e=>e.currentTarget.style.background='rgba(244,208,63,.1)'}
              onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
              {t.planes}
            </button>

            <button className="btn-g hide-xs" onClick={()=>navigate('/login')}
              style={{padding:'9px 16px',borderRadius:8,fontSize:'.82rem'}}>
              {t.login}
            </button>
            <button className="btn-p" onClick={()=>navigate('/registro')}
              style={{padding:'9px 18px',borderRadius:8,fontSize:'.82rem'}}>
              {t.registro}
            </button>
          </nav>
        </div>
      </header>

      {/* ── HERO ── */}
      <main style={{position:'relative',minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',textAlign:'center',padding:'5.5rem 1.25rem 4rem',overflow:'hidden'}}>
        <div className="hero-blob"/>
        <div className="hero-grid"/>

        {/* Icono flotante */}
        <div className="float fu1" style={{marginBottom:'1.25rem',position:'relative',zIndex:1}}>
          <div style={{width:108,height:108,margin:'0 auto',background:'rgba(11,70,25,.7)',borderRadius:24,display:'flex',alignItems:'center',justifyContent:'center',border:'1px solid rgba(0,229,160,.22)',boxShadow:'0 0 40px rgba(0,229,160,.12)',backdropFilter:'blur(8px)'}}>
            <img src="/logo.png" alt="logo"
              onError={e=>{e.target.style.display='none';e.target.nextSibling.style.display='inline';}}
              style={{height:72,width:'auto',objectFit:'contain',filter:'drop-shadow(0 4px 16px rgba(0,229,160,.5))'}}/>
            <span style={{display:'none',fontSize:'3rem',filter:'drop-shadow(0 0 16px rgba(0,229,160,.5))'}}>⚽</span>
          </div>

          {/* Badge */}
          <div style={{marginTop:14,display:'inline-flex',alignItems:'center',gap:8,background:'rgba(11,70,25,.8)',border:'1px solid rgba(0,229,160,.28)',padding:'6px 18px',borderRadius:100,backdropFilter:'blur(8px)'}}>
            <span style={{width:7,height:7,borderRadius:'50%',background:'#00e5a0',display:'inline-block',boxShadow:'0 0 8px #00e5a0',flexShrink:0}}/>
            <span style={{color:'#00e5a0',fontSize:'.66rem',fontWeight:800,letterSpacing:'.14em',textTransform:'uppercase'}}>{t.badge}</span>
          </div>

          {/* FixtureAR coin-flip + bandera */}
          <div translate="no" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,marginTop:14,perspective:'600px'}}>
            <div>
              {'FixtureAR'.split('').map((l,i)=>(
                <span key={i} className="c-letter" style={{animationDelay:`${i*.15}s`}}>{l}</span>
              ))}
            </div>
            <img src="https://flagcdn.com/w40/ar.png" alt="Argentina"
              style={{width:30,height:20,objectFit:'cover',borderRadius:3,border:'1px solid rgba(255,255,255,.3)',boxShadow:'0 2px 8px rgba(0,0,0,.4)',flexShrink:0}}/>
          </div>
        </div>

        {/* Título */}
        <div style={{maxWidth:800,margin:'0 auto',position:'relative',zIndex:1}}>
          <h1 className="hero-title fu2" style={{fontSize:'4.2rem',fontWeight:900,lineHeight:1.05,letterSpacing:'-.03em',marginBottom:'1.1rem',color:'white'}}>
            {t.title1}<br/>{t.title2}<span style={{color:'#00e5a0',textShadow:'0 0 28px rgba(0,229,160,.35)'}}>{t.accent}</span>
          </h1>
          <p className="hero-sub fu3" style={{fontSize:'1.05rem',color:'rgba(255,255,255,.6)',maxWidth:500,margin:'0 auto 2rem',lineHeight:1.65,fontWeight:500}}>
            {t.sub}
          </p>

          {/* CTAs */}
          <div className="cta-row fu4" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:14,flexWrap:'wrap'}}>
            <button className="btn-p" onClick={()=>navigate('/registro')}
              style={{padding:'15px 34px',borderRadius:10,fontSize:'.95rem',letterSpacing:'.04em',textTransform:'uppercase'}}>
              {t.crear}
            </button>
            <button className="btn-g" onClick={()=>setShowDemo(true)}
              style={{padding:'15px 34px',borderRadius:10,fontSize:'.95rem'}}>
              {t.demo}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="stat-row fu5" style={{display:'flex',gap:12,marginTop:'3rem',position:'relative',zIndex:1,justifyContent:'center',flexWrap:'wrap'}}>
          {[['🏆','+500','Torneos'],['⚽','48','Selecciones'],['👟','700+','Jugadores FIFA'],['📱','100%','Mobile']].map(([ic,val,lb],i)=>(
            <div className="stat-c" key={i}>
              <div style={{fontSize:'1.3rem',marginBottom:3}}>{ic}</div>
              <div style={{fontSize:'1.5rem',fontWeight:900,color:'#00e5a0',lineHeight:1}}>{val}</div>
              <div style={{fontSize:'.62rem',color:'rgba(255,255,255,.45)',fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',marginTop:3}}>{lb}</div>
            </div>
          ))}
        </div>

        {/* ── CARRUSEL ── */}
        <div style={{marginTop:'3.5rem',width:'100%',maxWidth:680,position:'relative',zIndex:1}}>
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:'1rem'}}>
            {/* Flecha prev */}
            <button onClick={prev}
              style={{width:38,height:38,borderRadius:'50%',background:'rgba(39,63,42,.45)',border:'1px solid rgba(255,255,255,.12)',color:'white',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',flexShrink:0,transition:'all .2s'}}
              onMouseEnter={e=>{e.currentTarget.style.background='#00e5a0';e.currentTarget.style.color='#021806';}}
              onMouseLeave={e=>{e.currentTarget.style.background='rgba(39,63,42,.45)';e.currentTarget.style.color='white';}}>
              ‹
            </button>

            {/* Cards */}
            <div style={{display:'flex',gap:10,flex:1,overflow:'hidden',justifyContent:'center'}}>
              {visible.map(({key,text,isCenter})=>(
                <div key={key} className={`car-card glass-card${isCenter?' center':' side'}`}
                  onClick={()=>handleFeat(key)}
                  style={{
                    flex:isCenter?'1.25':'1',
                    background:key==='planes'?'rgba(244,208,63,.1)':isCenter?'rgba(0,229,160,.1)':'rgba(255,255,255,.05)',
                    border:`1px solid ${key==='planes'?'rgba(244,208,63,.4)':isCenter?'rgba(0,229,160,.35)':'rgba(255,255,255,.09)'}`,
                    color:key==='planes'?'#f4d03f':isCenter?'#00e5a0':'rgba(255,255,255,.55)',
                  }}>
                  {key==='planes'&&<span style={{background:'#f4d03f',color:'#000',fontSize:'.55rem',fontWeight:900,padding:'1px 5px',borderRadius:4,flexShrink:0}}>PRO</span>}
                  <span style={{overflow:'hidden',textOverflow:'ellipsis'}}>{text}</span>
                </div>
              ))}
            </div>

            {/* Flecha next */}
            <button onClick={next}
              style={{width:38,height:38,borderRadius:'50%',background:'rgba(39,63,42,.45)',border:'1px solid rgba(255,255,255,.12)',color:'white',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',flexShrink:0,transition:'all .2s'}}
              onMouseEnter={e=>{e.currentTarget.style.background='#00e5a0';e.currentTarget.style.color='#021806';}}
              onMouseLeave={e=>{e.currentTarget.style.background='rgba(39,63,42,.45)';e.currentTarget.style.color='white';}}>
              ›
            </button>
          </div>

          {/* Dots */}
          <div style={{display:'flex',gap:6,justifyContent:'center'}}>
            {[0,1,2,3,4].map(i=>(
              <div key={i} onClick={()=>goTo(i)}
                style={{width:i===carIdx?20:6,height:6,borderRadius:3,background:i===carIdx?'#00e5a0':'rgba(255,255,255,.2)',cursor:'pointer',transition:'all .3s'}}/>
            ))}
          </div>
        </div>
      </main>

      {/* ── FOOTER ── */}
      <footer style={{background:'rgba(1,10,3,.85)',borderTop:'1px solid rgba(255,255,255,.06)',padding:'2rem 1.25rem'}}>
        <div style={{maxWidth:1100,margin:'0 auto',display:'flex',flexDirection:'column',alignItems:'center',gap:'1.25rem'}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <img src="/logo.png" alt="logo" onError={e=>e.target.style.display='none'}
              style={{height:24,width:'auto',objectFit:'contain',opacity:.6}}/>
            <span style={{fontWeight:800,color:'rgba(255,255,255,.45)',fontSize:'.95rem'}}>
              Fixture<span style={{color:'#00e5a0'}}>AR</span>
            </span>
            <img src="https://flagcdn.com/w40/ar.png" alt="AR"
              style={{width:20,height:13,objectFit:'cover',borderRadius:2,opacity:.5}}/>
          </div>
          <div style={{display:'flex',gap:'1.75rem',flexWrap:'wrap',justifyContent:'center'}}>
            {['Privacidad','Términos','Soporte','Contacto'].map(l=>(
              <a key={l} href="#" style={{color:'rgba(255,255,255,.3)',fontSize:'.8rem',fontWeight:600,textDecoration:'none',transition:'color .2s'}}
                onMouseEnter={e=>e.target.style.color='#00e5a0'} onMouseLeave={e=>e.target.style.color='rgba(255,255,255,.3)'}>
                {l}
              </a>
            ))}
          </div>
          <p style={{color:'rgba(255,255,255,.18)',fontSize:'.72rem'}}>© 2026 FixtureAR. Todos los derechos reservados.</p>
        </div>
      </footer>

      {/* ── MODAL DEMO ── */}
      {showDemo&&(
        <div onClick={()=>setShowDemo(false)} style={{position:'fixed',inset:0,zIndex:200,background:'rgba(2,8,12,.93)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#0d1f18',borderRadius:22,padding:'1.75rem',maxWidth:580,width:'100%',boxShadow:'0 40px 100px rgba(0,0,0,.6)',border:'1px solid rgba(0,229,160,.2)',maxHeight:'92vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.25rem'}}>
              <div>
                <div style={{fontWeight:800,fontSize:'1.1rem',color:'white',marginBottom:3}}>🎬 Demo de FixtureAR</div>
                <div style={{color:'rgba(255,255,255,.45)',fontSize:'.82rem'}}>Conocé cómo funciona en menos de 1 minuto</div>
              </div>
              <button onClick={()=>setShowDemo(false)} style={{background:'rgba(255,255,255,.12)',border:'1px solid rgba(255,255,255,.25)',color:'white',width:38,height:38,borderRadius:'50%',cursor:'pointer',fontSize:'1.1rem',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
            </div>
            <div style={{background:'#1a3a2a',borderRadius:14,overflow:'hidden',border:'1px solid rgba(0,229,160,.14)'}}>
              <div style={{background:'#0d2233',padding:'9px 14px',display:'flex',alignItems:'center',gap:8}}>
                <div style={{display:'flex',gap:5}}>
                  {['#e53935','#fb8c00','#43a047'].map((c,i)=><div key={i} style={{width:9,height:9,borderRadius:'50%',background:c}}/>)}
                </div>
                <div style={{background:'rgba(255,255,255,.07)',borderRadius:5,padding:'3px 12px',fontSize:'.7rem',color:'rgba(255,255,255,.35)',flex:1,textAlign:'center'}}>fixturear.app</div>
              </div>
              <DemoAnimacion/>
            </div>
            <button onClick={()=>{setShowDemo(false);navigate('/registro');}}
              style={{width:'100%',marginTop:'1.25rem',padding:13,background:'#00e5a0',border:'none',borderRadius:12,fontWeight:800,fontSize:'.95rem',cursor:'pointer',color:'#000'}}>
              {t.empezar}
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL FEATURE ── */}
      {showFeature&&featureContent[showFeature]&&(
        <div onClick={()=>setShowFeature(null)} style={{position:'fixed',inset:0,zIndex:200,background:'rgba(2,8,12,.93)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#0d1f18',borderRadius:22,padding:'1.75rem',maxWidth:500,width:'100%',boxShadow:'0 40px 100px rgba(0,0,0,.6)',border:'1px solid rgba(0,229,160,.2)',maxHeight:'90vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'0.85rem'}}>
              <div style={{fontWeight:800,fontSize:'1.1rem',color:'white'}}>{featureContent[showFeature].titulo}</div>
              <button onClick={()=>setShowFeature(null)} style={{background:'rgba(255,255,255,.12)',border:'1px solid rgba(255,255,255,.25)',color:'white',width:38,height:38,borderRadius:'50%',cursor:'pointer',fontSize:'1.1rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>✕</button>
            </div>
            <p style={{color:'rgba(255,255,255,.55)',fontSize:'.88rem',marginBottom:'1.25rem',lineHeight:1.6}}>{featureContent[showFeature].desc}</p>
            {featureContent[showFeature].body}
            <button onClick={()=>{setShowFeature(null);navigate('/registro');}}
              style={{width:'100%',marginTop:'1.25rem',padding:12,background:'#00e5a0',border:'none',borderRadius:12,fontWeight:800,fontSize:'.9rem',cursor:'pointer',color:'#000'}}>
              {t.empezar}
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL PLANES ── */}
      {showPlanes&&<ModalPlanes onClose={()=>setShowPlanes(false)} onRegistro={()=>{setShowPlanes(false);navigate('/registro');}}/>}
    </div>
  );
}