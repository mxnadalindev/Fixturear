import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const C = {
  bg:'#0a2a1e',
  surf:'rgba(255,255,255,0.10)',
  surfH:'rgba(255,255,255,0.18)',
  border:'rgba(255,255,255,.18)',
  borderG:'rgba(255,255,255,.35)',
  primary:'#00e5a0',
  gold:'#f4d03f',
  navy:'#0d2233',
  text:'white',
  sub:'rgba(255,255,255,.75)',
};

function DemoAnimacion() {
  const [step, setStep] = useState(0);
  const steps = [
    { title:'1. Creá tu torneo', content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'white',borderRadius:12,padding:'1.25rem'}}>
          <div style={{fontWeight:700,fontSize:'.9rem',marginBottom:'1rem',color:'#0d1f18'}}>📋 Datos del torneo</div>
          {[['Nombre','Fútbol 5 Primavera'],['Deporte','Fútbol 5'],['Equipos','8 equipos'],['Sede','Club Municipal Nº15']].map(([l,v],i)=>(
            <div key={i} style={{display:'flex',justifyContent:'space-between',padding:'8px 0',borderBottom:'1px solid #e8f0ec',fontSize:'.82rem'}}>
              <span style={{color:'#94a39b'}}>{l}</span><span style={{fontWeight:600,color:'#2d7a5f'}}>{v}</span>
            </div>
          ))}
          <div style={{marginTop:'1rem',background:C.primary,borderRadius:8,padding:10,textAlign:'center',fontWeight:800,fontSize:'.85rem',color:'#0d1f18'}}>🏆 Generar Torneo</div>
        </div>
      </div>
    )},
    { title:'2. Fixture automático', content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'white',borderRadius:12,padding:'1.25rem'}}>
          <div style={{fontWeight:700,fontSize:'.9rem',marginBottom:'1rem',color:'#0d1f18'}}>🏆 Cuadro del Torneo</div>
          {[['La Plata FC','Los Halcones','2–1'],['Deportivo Sur','Estrella Roja','0–3'],['Club Norte','Barrio Unido','–––']].map(([l,v,g],i)=>(
            <div key={i} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 10px',marginBottom:6,background:'#f8faf9',borderRadius:8,fontSize:'.78rem'}}>
              <span style={{fontWeight:600}}>{l}</span>
              <span style={{background:C.primary,padding:'2px 8px',borderRadius:100,fontWeight:800,fontSize:'.72rem',color:'#0d1f18'}}>{g}</span>
              <span style={{fontWeight:600}}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    )},
    { title:'3. Compartí con un link', content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'white',borderRadius:12,padding:'1.5rem',textAlign:'center'}}>
          <div style={{fontSize:'2.5rem',marginBottom:12}}>🔗</div>
          <div style={{fontWeight:700,fontSize:'.9rem',marginBottom:8,color:'#0d1f18'}}>¡Torneo creado con éxito!</div>
          <div style={{background:'#f8faf9',border:'1px dashed #4caf87',borderRadius:8,padding:10,fontSize:'.72rem',color:'#2d7a5f',fontFamily:'monospace',marginBottom:12}}>fixturear.app/torneo/futbol5</div>
          <div style={{display:'flex',gap:8}}>
            <div style={{flex:1,background:'#e8f0ec',borderRadius:8,padding:8,fontSize:'.75rem',fontWeight:600,color:'#2d7a5f'}}>📋 Copiar</div>
            <div style={{flex:1,background:C.primary,borderRadius:8,padding:8,fontSize:'.75rem',fontWeight:800,color:'#0d1f18'}}>Ver Fixture</div>
          </div>
        </div>
      </div>
    )},
    { title:'4. ¡Campeón!', content:(
      <div style={{padding:'1.5rem'}}>
        <div style={{background:'linear-gradient(135deg,#0d1f18,#1a3a2a)',borderRadius:12,padding:'1.5rem',textAlign:'center'}}>
          <div style={{fontSize:'3rem',marginBottom:8}}>🏆</div>
          <div style={{color:C.primary,fontSize:'.72rem',fontWeight:700,letterSpacing:'.15em',textTransform:'uppercase',marginBottom:8}}>⭐ CAMPEÓN ⭐</div>
          <div style={{width:64,height:64,borderRadius:'50%',background:'#e53935',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.3rem',fontWeight:900,color:'white',margin:'0 auto 10px'}}>LPF</div>
          <div style={{color:'white',fontWeight:800,fontSize:'1.1rem'}}>La Plata FC</div>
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
            <div style={{width:7,height:7,borderRadius:'50%',background:i===step?C.primary:'rgba(255,255,255,.2)',transition:'all .3s'}}/>
            <span style={{fontSize:'.62rem',color:i===step?C.primary:'rgba(255,255,255,.3)',fontWeight:600,whiteSpace:'nowrap'}}>{s.title}</span>
          </div>
        ))}
      </div>
      <div style={{minHeight:210}}>{steps[step].content}</div>
      <div style={{height:3,background:'rgba(255,255,255,.1)'}}>
        <div style={{height:'100%',background:C.primary,width:`${((step+1)/steps.length)*100}%`,transition:'width .3s ease',borderRadius:'0 2px 2px 0'}}/>
      </div>
    </div>
  );
}

function ModalPlanes({ onClose, onRegistro }) {
  const planes = [
    { nombre:'Free', precio:'Gratis', color:'#4caf87', icono:'⚽', descripcion:'Para empezar a organizar sin costo.',
      features:['Hasta 3 torneos activos','Fixture automático','Link público','Tabla de posiciones','Soporte por email'], cta:'Empezar gratis', accion:onRegistro },
    { nombre:'Pro', precio:'$4.990', sub:'/mes', color:C.gold, icono:'🏆', descripcion:'Para managers que quieren más control.', destacado:true,
      features:['Torneos ilimitados','Todo lo del plan Free','Estadísticas avanzadas','Exportar fixture PDF','Logo personalizado','Soporte 24hs'], cta:'Activar Pro →', accion:onClose },
    { nombre:'Club', precio:'$12.990', sub:'/mes', color:'#8b5cf6', icono:'🏟️', descripcion:'Para clubes con múltiples torneos.',
      features:['Todo lo del plan Pro','Hasta 5 managers','Panel del club','Dominio personalizado','Integración WhatsApp','Soporte dedicado'], cta:'Contactar ventas', accion:onClose },
  ];
  return(
    <div onClick={onClose} style={{position:'fixed',inset:0,zIndex:300,background:'rgba(2,8,12,.95)',backdropFilter:'blur(12px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem',overflowY:'auto'}}>
      <div onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:900,padding:'1rem 0'}}>
        <div style={{textAlign:'center',marginBottom:'2rem',position:'relative'}}>
          <button onClick={onClose} style={{position:'absolute',right:0,top:0,background:'rgba(255,255,255,.1)',border:'1px solid rgba(255,255,255,.2)',color:'white',width:36,height:36,borderRadius:'50%',cursor:'pointer',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
          <div style={{background:'rgba(244,208,63,.12)',border:'1px solid rgba(244,208,63,.4)',color:C.gold,padding:'5px 14px',borderRadius:100,fontSize:'.72rem',fontWeight:700,letterSpacing:'.1em',display:'inline-block',marginBottom:'1rem'}}>💎 PLANES Y PRECIOS</div>
          <h2 style={{color:'white',fontWeight:900,fontSize:'1.8rem',marginBottom:6}}>Elegí el plan que mejor se adapta</h2>
          <p style={{color:C.sub,fontSize:'.9rem'}}>Sin contratos. Cancelá cuando quieras.</p>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(250px,1fr))',gap:'1.1rem'}}>
          {planes.map((p,i)=>(
            <div key={i} style={{background:p.destacado?'linear-gradient(135deg,#1a0a00,#2d1a00)':'rgba(255,255,255,.04)',borderRadius:20,border:`2px solid ${p.destacado?p.color:'rgba(255,255,255,.1)'}`,padding:'1.75rem',display:'flex',flexDirection:'column',position:'relative',boxShadow:p.destacado?`0 0 40px ${p.color}33`:'none'}}>
              {p.destacado&&<div style={{position:'absolute',top:-12,left:'50%',transform:'translateX(-50%)',background:p.color,color:'#000',padding:'3px 14px',borderRadius:100,fontSize:'.7rem',fontWeight:800,whiteSpace:'nowrap'}}>⭐ MÁS POPULAR</div>}
              <div style={{fontSize:'2rem',marginBottom:8}}>{p.icono}</div>
              <div style={{color:p.color,fontWeight:800,fontSize:'1.05rem',marginBottom:4}}>{p.nombre}</div>
              <div style={{display:'flex',alignItems:'baseline',gap:4,marginBottom:8}}>
                <span style={{color:'white',fontWeight:900,fontSize:'1.7rem'}}>{p.precio}</span>
                {p.sub&&<span style={{color:C.sub,fontSize:'.82rem'}}>{p.sub}</span>}
              </div>
              <p style={{color:C.sub,fontSize:'.8rem',marginBottom:'1rem',lineHeight:1.5}}>{p.descripcion}</p>
              <div style={{flex:1,display:'flex',flexDirection:'column',gap:7,marginBottom:'1.25rem'}}>
                {p.features.map((f,j)=>(
                  <div key={j} style={{display:'flex',alignItems:'center',gap:8,fontSize:'.8rem',color:'rgba(255,255,255,.75)'}}>
                    <span style={{color:p.color,fontWeight:700,flexShrink:0}}>✓</span>{f}
                  </div>
                ))}
              </div>
              <button onClick={p.accion} style={{padding:11,background:p.destacado?p.color:'transparent',border:`2px solid ${p.color}`,borderRadius:12,color:p.destacado?'#000':p.color,fontWeight:800,cursor:'pointer',fontSize:'.88rem',transition:'all .2s'}}
                onMouseEnter={e=>{if(!p.destacado){e.currentTarget.style.background=p.color;e.currentTarget.style.color='#000';}}}
                onMouseLeave={e=>{if(!p.destacado){e.currentTarget.style.background='transparent';e.currentTarget.style.color=p.color;}}}>
                {p.cta}
              </button>
            </div>
          ))}
        </div>
        <p style={{textAlign:'center',color:'rgba(255,255,255,.2)',fontSize:'.72rem',marginTop:'1.25rem'}}>Precios en ARS. Podés cambiar de plan en cualquier momento.</p>
      </div>
    </div>
  );
}

function ModalAuth({ modo, onClose, onCambiarModo, navigate }) {
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [error, setError] = useState('');

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const user = cred.user;
      // Verificar si ya existe en Firestore
      const snap = await getDoc(doc(db, 'usuarios', user.uid));
      if (!snap.exists()) {
        // Primera vez — crear perfil con rol por defecto
        await setDoc(doc(db, 'usuarios', user.uid), {
          nombre: user.displayName || 'Usuario',
          email: user.email,
          rol: 'jugador',
          creadoEn: new Date(),
        });
        onClose();
        navigate('/mis-partidos');
      } else {
        const rol = snap.data().rol || 'jugador';
        onClose();
        navigate(rol === 'manager' ? '/mis-torneos' : '/mis-partidos');
      }
    } catch (err) {
      if (err.code !== 'auth/popup-closed-by-user') {
        setError('Error al iniciar con Google. Intentá de nuevo.');
      }
    }
    setLoadingGoogle(false);
  };

  return (
    <div onClick={onClose} style={{position:'fixed',inset:0,zIndex:300,background:'rgba(2,8,12,.95)',backdropFilter:'blur(14px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
      <div onClick={e=>e.stopPropagation()} style={{background:'#0a3828',borderRadius:22,padding:'2rem',maxWidth:400,width:'100%',border:'1px solid rgba(255,255,255,.2)',boxShadow:'0 40px 100px rgba(0,0,0,.7)',position:'relative'}}>
        <button onClick={onClose} style={{position:'absolute',top:14,right:14,background:'rgba(255,255,255,.1)',border:'1px solid rgba(255,255,255,.2)',color:'white',width:34,height:34,borderRadius:'50%',cursor:'pointer',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center',lineHeight:1}}>✕</button>
        <div style={{textAlign:'center',marginBottom:'1.75rem'}}>
          <div style={{fontSize:'2rem',marginBottom:8}}>⚽</div>
          <h2 style={{color:'white',fontWeight:900,fontSize:'1.4rem',marginBottom:4,fontFamily:'Montserrat,sans-serif'}}>
            {modo==='login' ? 'Bienvenido de vuelta' : 'Crear cuenta'}
          </h2>
          <p style={{color:'rgba(255,255,255,.7)',fontSize:'.83rem'}}>
            {modo==='login' ? 'Ingresá a tu cuenta de FixtureAR' : 'Empezá a organizar torneos gratis'}
          </p>
        </div>

        {error&&<div style={{background:'rgba(239,68,68,.15)',border:'1px solid rgba(239,68,68,.3)',color:'#fca5a5',borderRadius:10,padding:'10px 14px',fontSize:'.82rem',marginBottom:'1rem',textAlign:'center'}}>{error}</div>}

        {/* Botón Google — FUNCIONAL */}
        <button onClick={handleGoogle} disabled={loadingGoogle}
          style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:'13px',background:loadingGoogle?'#e0e0e0':'white',border:'none',borderRadius:12,fontWeight:700,fontSize:'.9rem',cursor:loadingGoogle?'not-allowed':'pointer',color:'#1a1a1a',marginBottom:12,transition:'all .2s',fontFamily:'Montserrat,sans-serif'}}
          onMouseEnter={e=>{if(!loadingGoogle)e.currentTarget.style.background='#f0f0f0';}}
          onMouseLeave={e=>e.currentTarget.style.background=loadingGoogle?'#e0e0e0':'white'}>
          {loadingGoogle ? (
            <span style={{display:'inline-block',animation:'spin .8s linear infinite'}}>⚽</span>
          ) : (
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.6 20H24v8h11.1C33.5 33.1 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 2.9l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-9 20-20 0-1.3-.1-2.7-.4-4z"/>
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 19 12 24 12c3 0 5.8 1.1 7.9 2.9l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.5 35.6 26.9 36 24 36c-5.1 0-9.5-3-11.1-7.4l-6.5 5C9.5 39.5 16.3 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20H24v8h11.1c-.9 2.5-2.6 4.6-4.8 6l6.2 5.2C40 35.8 44 30.3 44 24c0-1.3-.1-2.7-.4-4z"/>
            </svg>
          )}
          {loadingGoogle ? 'Conectando...' : 'Continuar con Google'}
        </button>

        <div style={{display:'flex',alignItems:'center',gap:10,margin:'16px 0'}}>
          <div style={{flex:1,height:1,background:'rgba(255,255,255,.15)'}}/>
          <span style={{color:'rgba(255,255,255,.5)',fontSize:'.72rem',fontWeight:600}}>O CON EMAIL</span>
          <div style={{flex:1,height:1,background:'rgba(255,255,255,.15)'}}/>
        </div>

        <button onClick={()=>{onClose();navigate(modo==='login'?'/login':'/registro');}}
          style={{width:'100%',padding:'13px',background:C.primary,border:'none',borderRadius:12,fontWeight:800,fontSize:'.9rem',cursor:'pointer',color:'#000',fontFamily:'Montserrat,sans-serif',transition:'all .2s'}}
          onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-1px)';e.currentTarget.style.boxShadow='0 6px 20px rgba(0,229,160,.4)';}}
          onMouseLeave={e=>{e.currentTarget.style.transform='none';e.currentTarget.style.boxShadow='none';}}>
          {modo==='login' ? 'Iniciar sesión con email →' : 'Registrarse con email →'}
        </button>

        <p style={{textAlign:'center',marginTop:'1.25rem',color:'rgba(255,255,255,.6)',fontSize:'.82rem'}}>
          {modo==='login' ? '¿No tenés cuenta? ' : '¿Ya tenés cuenta? '}
          <span onClick={onCambiarModo} style={{color:C.primary,fontWeight:700,cursor:'pointer',textDecoration:'underline'}}>
            {modo==='login' ? 'Registrate gratis' : 'Iniciar sesión'}
          </span>
        </p>
      </div>
    </div>
  );
}

const featureContent = {
  fixture:{ titulo:'⚡ Fixtures automáticos', desc:'Ingresás los equipos y FixtureAR genera automáticamente todos los cruces.',
    body:<div style={{background:'#122018',borderRadius:14,padding:'1.25rem'}}>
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
    body:<div style={{background:'#122018',borderRadius:14,padding:'1.5rem'}}>
      <div style={{background:'rgba(0,0,0,.3)',borderRadius:10,padding:'12px 16px',fontFamily:'monospace',fontSize:'.82rem',color:'#4caf87',marginBottom:'1rem'}}>fixturear.app/torneo/futbol5-primavera</div>
      <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
        {['📋 Copiar link','💬 WhatsApp','📸 Instagram','✉️ Email'].map((b,i)=>(
          <div key={i} style={{background:'rgba(255,255,255,.07)',border:'1px solid rgba(255,255,255,.12)',borderRadius:8,padding:'8px 12px',fontSize:'.75rem',color:'rgba(255,255,255,.65)',cursor:'pointer'}}>{b}</div>
        ))}
      </div>
    </div>},
  fechas:{ titulo:'📅 Fechas y horarios', desc:'Definí el calendario con fechas, horarios y sede para cada partido.',
    body:<div style={{background:'#122018',borderRadius:14,padding:'1.25rem'}}>
      {[['Sáb 25 Oct','19:30','La Plata FC','Halcones','Cancha Nº3'],['Dom 26 Oct','18:00','Deportivo Sur','Norte FC','Club Municipal']].map(([f,h,l,v,s],i)=>(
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
    body:<div style={{background:'#122018',borderRadius:14,overflow:'hidden'}}>
      <div style={{display:'grid',gridTemplateColumns:'1.5rem 1fr repeat(4,1.8rem)',padding:'8px 12px',fontSize:'.65rem',fontWeight:700,color:'#94a39b',textTransform:'uppercase',letterSpacing:'.06em',borderBottom:'1px solid rgba(255,255,255,.08)'}}>
        <span>#</span><span>Equipo</span><span>PJ</span><span>G</span><span>P</span><span style={{color:'#00e5a0'}}>Pts</span>
      </div>
      {[['La Plata FC',4,3,0,10],['Dep. Sur',4,3,1,9],['Estrella',4,2,1,7],['Halcones',4,1,2,4]].map(([n,pj,g,p,pts],i)=>(
        <div key={i} style={{display:'grid',gridTemplateColumns:'1.5rem 1fr repeat(4,1.8rem)',padding:'9px 12px',fontSize:'.8rem',borderBottom:'1px solid rgba(255,255,255,.05)',background:i===0?'rgba(0,229,160,.06)':'transparent',alignItems:'center'}}>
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
       sub:'Crie torneios em minutos, gere o fixture automaticamente e compartilhe de qualquer dispositivo.',
       crear:'Criar torneio', demo:'Ver demo', planes:'💎 Planos', login:'Entrar', registro:'Cadastrar', empezar:'🚀 Começar grátis',
       feats:['⚡ Fixtures automáticos','🔗 Compartilhe com link','📅 Datas e horários','📊 Tabela de classificação','💎 Ver planos'] },
};
const FEAT_KEYS = ['fixture','link','fechas','tabla','planes'];

export default function HomePage() {
  const navigate = useNavigate();
  const [scrolled,    setScrolled]    = useState(false);
  const [showDemo,    setShowDemo]    = useState(false);
  const [showPlanes,  setShowPlanes]  = useState(false);
  const [showFeature, setShowFeature] = useState(null);
  const [showAuth,    setShowAuth]    = useState(null);
  const [lang,        setLang]        = useState('es');
  const [showLang,    setShowLang]    = useState(false);
  const [carIdx,      setCarIdx]      = useState(0);
  const [isMobile,    setIsMobile]    = useState(window.innerWidth < 768);
  const autoRef = useRef(null);
  const t = LANGS[lang];

  useEffect(()=>{
    const onScroll = ()=>setScrolled(window.scrollY>20);
    const onResize = ()=>setIsMobile(window.innerWidth<768);
    window.addEventListener('scroll', onScroll);
    window.addEventListener('resize', onResize);
    return()=>{ window.removeEventListener('scroll',onScroll); window.removeEventListener('resize',onResize); };
  },[]);

  useEffect(()=>{
    if(!showLang) return;
    const fn=()=>setShowLang(false);
    setTimeout(()=>document.addEventListener('click',fn),0);
    return()=>document.removeEventListener('click',fn);
  },[showLang]);

  const resetAuto=()=>{ clearInterval(autoRef.current); autoRef.current=setInterval(()=>setCarIdx(i=>(i+1)%5),3500); };
  useEffect(()=>{ resetAuto(); return()=>clearInterval(autoRef.current); },[]);
  const goTo=(i)=>{ setCarIdx(i); resetAuto(); };
  const prev=()=>goTo((carIdx-1+5)%5);
  const next=()=>goTo((carIdx+1)%5);
  const handleFeat=(key)=>{ if(key==='planes'){ setShowPlanes(true); return; } setShowFeature(key); };
  const visible=[0,1,2].map(i=>({ key:FEAT_KEYS[(carIdx+i)%5], text:t.feats[(carIdx+i)%5], isCenter:i===1 }));

  return(
    <div style={{minHeight:'100vh',background:'linear-gradient(150deg, #2ecfa0 0%, #1aab8a 12%, #0d9e82 25%, #0d8a7a 38%, #0a6e72 52%, #0a4e6a 65%, #0d3358 78%, #0d2233 100%)',color:'white',fontFamily:"'Montserrat',sans-serif",overflowX:'hidden'}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        button,input{font-size:16px!important;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
        .c-letter{display:inline-block;font-size:2rem;font-weight:900;animation:coinFlip 3.2s ease-in-out infinite;transform-style:preserve-3d}
        @keyframes coinFlip{
          0%{transform:perspective(500px) rotateY(0deg);color:white}
          28%{transform:perspective(500px) rotateY(90deg);color:transparent}
          50%{transform:perspective(500px) rotateY(180deg);color:#00e5a0}
          78%{transform:perspective(500px) rotateY(270deg);color:transparent}
          100%{transform:perspective(500px) rotateY(360deg);color:white}
        }
        .hero-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);background-size:60px 60px;pointer-events:none;mask-image:radial-gradient(ellipse 80% 60% at 50% 0%,black,transparent);-webkit-mask-image:radial-gradient(ellipse 80% 60% at 50% 0%,black,transparent)}
        .hero-blob{position:absolute;top:-80px;left:50%;transform:translateX(-50%);width:100%;height:500px;background:radial-gradient(circle,rgba(255,255,255,.08) 0%,transparent 70%);pointer-events:none}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        .float{animation:float 4s ease-in-out infinite}
        @keyframes fadeUp{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
        .fu1{animation:fadeUp .6s ease forwards}
        .fu2{animation:fadeUp .6s .1s ease forwards;opacity:0}
        .fu3{animation:fadeUp .6s .2s ease forwards;opacity:0}
        .fu4{animation:fadeUp .6s .3s ease forwards;opacity:0}
        .fu5{animation:fadeUp .6s .4s ease forwards;opacity:0}
        .stat-c{background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);border-radius:16px;padding:18px 28px;text-align:center;flex:1;min-width:120px;backdrop-filter:blur(8px)}
        .car-card{border-radius:14px;padding:12px 16px;display:flex;align-items:center;gap:8px;cursor:pointer;transition:all .25s;white-space:nowrap;font-size:.84rem;font-weight:500;justify-content:center;overflow:hidden;backdrop-filter:blur(8px)}
        .car-card.center{transform:scale(1.05);opacity:1;font-weight:700}
        .car-card.side{transform:scale(.94);opacity:.45}
        @media(max-width:640px){
          .hero-title{font-size:2.5rem!important}
          .cta-row{flex-direction:column;align-items:stretch}
          .cta-row button{width:100%!important}
          .stat-row{flex-wrap:wrap}
          .stat-c{min-width:calc(50% - 6px)}
          .hide-sm{display:none!important}
          .c-letter{font-size:1.6rem!important}
        }
        @media(max-width:380px){.hero-title{font-size:2rem!important}}
      `}</style>

      {/* ══════════ NAVBAR — ancho completo ══════════ */}
      <header style={{
        position:'fixed',top:0,left:0,right:0,zIndex:50,height:64,
        background: scrolled ? 'rgba(13,34,51,.97)' : 'rgba(10,42,30,.75)',
        backdropFilter:'blur(16px)',
        WebkitBackdropFilter:'blur(16px)',
        borderBottom:'1px solid rgba(255,255,255,.06)',
        boxShadow: scrolled ? '0 4px 24px rgba(0,0,0,.4)' : 'none',
        transition:'all .3s',
      }}>
        {/* ↓ width:100% + padding lateral — sin maxWidth ni margin auto */}
        <div style={{
          width:'100%',
          height:'100%',
          padding:'0 2.5rem',
          display:'flex',
          alignItems:'center',
          justifyContent:'space-between',
        }}>
          {/* Logo */}
          <div onClick={()=>navigate('/')} style={{display:'flex',alignItems:'center',gap:10,cursor:'pointer',flexShrink:0}}>
            <img src="/logo.png" alt="FixtureAR"
              onError={e=>{e.target.style.display='none';e.target.nextSibling.style.display='flex';}}
              style={{height:44,width:'auto',objectFit:'contain',filter:'drop-shadow(0 0 10px rgba(255,255,255,.3))'}}/>
            <span style={{display:'none',width:44,height:44,background:'rgba(255,255,255,.15)',borderRadius:10,alignItems:'center',justifyContent:'center',fontSize:'1.4rem'}}>⚽</span>
            <span style={{fontSize:'1.45rem',fontWeight:900,letterSpacing:'-.02em',color:'white',whiteSpace:'nowrap'}}>
              Fixture<span style={{color:C.primary}}>AR</span>
            </span>
            <img src="https://flagcdn.com/w40/ar.png" alt="AR"
              style={{width:22,height:15,objectFit:'cover',borderRadius:3,border:'1px solid rgba(255,255,255,.3)',opacity:.9}}/>
          </div>

          {/* Botones */}
          <div style={{display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
            {/* Idioma */}
            <div style={{position:'relative'}} onClick={e=>e.stopPropagation()}>
              <button onClick={()=>setShowLang(v=>!v)}
                style={{background:'rgba(255,255,255,.06)',border:'1px solid rgba(255,255,255,.12)',color:'white',padding:'6px 10px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:'.78rem',display:'flex',alignItems:'center',gap:6,fontFamily:'Montserrat,sans-serif'}}>
                <img src={FLAG_IMGS[lang]} alt={lang} style={{height:12,width:'auto',borderRadius:2}}/>
                {t.label} <span style={{fontSize:'.5rem',opacity:.4}}>▾</span>
              </button>
              {showLang&&(
                <div style={{position:'absolute',top:'calc(100% + 6px)',right:0,background:'#0d4a3a',border:'1px solid rgba(255,255,255,.2)',borderRadius:10,overflow:'hidden',boxShadow:'0 12px 40px rgba(0,0,0,.4)',zIndex:60,minWidth:130}}>
                  {Object.entries(LANGS).map(([k])=>(
                    <div key={k} onClick={()=>{ setLang(k); setShowLang(false); }}
                      style={{display:'flex',alignItems:'center',gap:8,padding:'9px 14px',cursor:'pointer',color:lang===k?C.primary:'rgba(255,255,255,.65)',fontSize:'.84rem',background:lang===k?'rgba(0,229,160,.08)':'transparent',fontWeight:lang===k?700:400}}
                      onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.05)'}
                      onMouseLeave={e=>e.currentTarget.style.background=lang===k?'rgba(0,229,160,.08)':'transparent'}>
                      <img src={FLAG_IMGS[k]} alt={k} style={{height:12,width:'auto',borderRadius:2}}/>
                      {k==='es'?'Español':k==='en'?'English':'Português'}
                      {lang===k&&<span style={{marginLeft:'auto',fontSize:'.65rem'}}>✓</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
            {!isMobile&&(
              <button onClick={()=>setShowPlanes(true)}
                style={{background:'transparent',border:'1px solid rgba(244,208,63,.4)',color:C.gold,padding:'7px 13px',borderRadius:8,cursor:'pointer',fontWeight:700,fontSize:'.8rem',fontFamily:'Montserrat,sans-serif',whiteSpace:'nowrap',transition:'background .2s'}}
                onMouseEnter={e=>e.currentTarget.style.background='rgba(244,208,63,.1)'}
                onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                {t.planes}
              </button>
            )}
            {!isMobile&&(
              <button onClick={()=>setShowAuth('login')}
                style={{background:'rgba(255,255,255,.06)',border:'1px solid rgba(255,255,255,.15)',color:'white',fontWeight:700,padding:'8px 14px',borderRadius:8,fontSize:'.8rem',cursor:'pointer',fontFamily:'Montserrat,sans-serif',whiteSpace:'nowrap',transition:'background .2s'}}
                onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.11)'}
                onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.06)'}>
                {t.login}
              </button>
            )}
            <button onClick={()=>setShowAuth('registro')}
              style={{background:C.primary,color:'#021806',fontWeight:900,padding:'8px 16px',borderRadius:8,fontSize:'.8rem',border:'none',cursor:'pointer',fontFamily:'Montserrat,sans-serif',whiteSpace:'nowrap',boxShadow:'0 4px 16px rgba(0,229,160,.25)',transition:'all .2s'}}
              onMouseEnter={e=>{ e.currentTarget.style.transform='translateY(-1px)'; e.currentTarget.style.boxShadow='0 6px 22px rgba(0,229,160,.4)'; }}
              onMouseLeave={e=>{ e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 4px 16px rgba(0,229,160,.25)'; }}>
              {t.registro}
            </button>
          </div>
        </div>
      </header>

      {/* ══════════ HERO — ancho completo ══════════ */}
      <main style={{position:'relative',minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',textAlign:'center',padding:'5.5rem 4% 4rem',overflow:'hidden'}}>
        <div className="hero-blob"/>
        <div className="hero-grid"/>

        {/* Logo flotante */}
        <div className="float fu1" style={{marginBottom:'1.25rem',position:'relative',zIndex:1}}>
          <div style={{width:120,height:120,margin:'0 auto',background:'rgba(255,255,255,.12)',borderRadius:26,display:'flex',alignItems:'center',justifyContent:'center',border:'1px solid rgba(255,255,255,.25)',boxShadow:'0 0 40px rgba(255,255,255,.1)',backdropFilter:'blur(8px)'}}>
            <img src="/logo.png" alt="logo"
              onError={e=>{ e.target.style.display='none'; e.target.nextSibling.style.display='block'; }}
              style={{height:84,width:'auto',objectFit:'contain',filter:'drop-shadow(0 4px 16px rgba(255,255,255,.3))'}}/>
            <span style={{display:'none',fontSize:'3.2rem'}}>⚽</span>
          </div>
          <div style={{marginTop:12,display:'inline-flex',alignItems:'center',gap:7,background:'rgba(255,255,255,.12)',border:'1px solid rgba(255,255,255,.25)',padding:'5px 16px',borderRadius:100,backdropFilter:'blur(8px)'}}>
            <span style={{width:6,height:6,borderRadius:'50%',background:C.primary,display:'inline-block',boxShadow:`0 0 6px ${C.primary}`,flexShrink:0}}/>
            <span style={{color:'white',fontSize:'.64rem',fontWeight:800,letterSpacing:'.14em',textTransform:'uppercase'}}>{t.badge}</span>
          </div>
          <div translate="no" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,marginTop:12}}>
            <div>{'FixtureAR'.split('').map((l,i)=>(<span key={i} className="c-letter" style={{animationDelay:`${i*.15}s`}}>{l}</span>))}</div>
            <img src="https://flagcdn.com/w40/ar.png" alt="Argentina"
              style={{width:28,height:19,objectFit:'cover',borderRadius:3,border:'1px solid rgba(255,255,255,.22)',flexShrink:0}}/>
          </div>
        </div>

        {/* Título — más ancho */}
        <div style={{width:'100%',maxWidth:900,margin:'0 auto',position:'relative',zIndex:1}}>
          <h1 className="hero-title fu2" style={{fontSize:'4.5rem',fontWeight:900,lineHeight:1.05,letterSpacing:'-.03em',marginBottom:'1rem',color:'white'}}>
            {t.title1}<br/>{t.title2}<span style={{color:C.primary,textShadow:'0 0 24px rgba(0,229,160,.28)'}}>{t.accent}</span>
          </h1>
          <p className="fu3" style={{fontSize:'1.1rem',color:C.sub,maxWidth:560,margin:'0 auto 1.75rem',lineHeight:1.7,fontWeight:500}}>{t.sub}</p>
          <div className="cta-row fu4" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:12,flexWrap:'wrap'}}>
            <button onClick={()=>setShowAuth('registro')}
              style={{padding:'15px 36px',borderRadius:10,fontSize:'1rem',letterSpacing:'.04em',textTransform:'uppercase',background:C.primary,color:'#021806',fontWeight:900,border:'none',cursor:'pointer',boxShadow:'0 4px 18px rgba(0,229,160,.3)',transition:'all .2s',fontFamily:'Montserrat,sans-serif'}}
              onMouseEnter={e=>{ e.currentTarget.style.transform='translateY(-2px)'; e.currentTarget.style.boxShadow='0 8px 28px rgba(0,229,160,.45)'; }}
              onMouseLeave={e=>{ e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 4px 18px rgba(0,229,160,.3)'; }}>
              {t.crear}
            </button>
            <button onClick={()=>setShowDemo(true)}
              style={{padding:'15px 36px',borderRadius:10,fontSize:'1rem',background:'rgba(255,255,255,.06)',border:'1px solid rgba(255,255,255,.16)',color:'white',fontWeight:700,cursor:'pointer',fontFamily:'Montserrat,sans-serif',transition:'all .2s'}}
              onMouseEnter={e=>e.currentTarget.style.background='rgba(255,255,255,.1)'}
              onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.06)'}>
              {t.demo}
            </button>
          </div>
        </div>

        {/* Stats — más anchas */}
        <div className="stat-row fu5" style={{display:'flex',gap:12,marginTop:'3rem',position:'relative',zIndex:1,justifyContent:'center',flexWrap:'wrap',width:'100%',maxWidth:900}}>
          {[['🏆','+500','Torneos'],['⚽','48','Selecciones'],['👟','700+','Jugadores FIFA'],['📱','100%','Mobile']].map(([ic,val,lb],i)=>(
            <div className="stat-c" key={i}>
              <div style={{fontSize:'1.4rem',marginBottom:4}}>{ic}</div>
              <div style={{fontSize:'1.6rem',fontWeight:900,color:C.primary,lineHeight:1}}>{val}</div>
              <div style={{fontSize:'.65rem',color:'rgba(255,255,255,.35)',fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',marginTop:4}}>{lb}</div>
            </div>
          ))}
        </div>

        {/* Carousel — más ancho */}
        <div style={{marginTop:'3rem',width:'100%',maxWidth:900,position:'relative',zIndex:1}}>
          <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:'1rem'}}>
            <button onClick={prev}
              style={{width:36,height:36,borderRadius:'50%',background:'rgba(255,255,255,.15)',border:'1px solid rgba(255,255,255,.25)',color:'white',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',flexShrink:0,transition:'all .2s'}}
              onMouseEnter={e=>{ e.currentTarget.style.background=C.primary; e.currentTarget.style.color='#021806'; }}
              onMouseLeave={e=>{ e.currentTarget.style.background='rgba(255,255,255,.15)'; e.currentTarget.style.color='white'; }}>‹</button>
            <div style={{display:'flex',gap:8,flex:1,overflow:'hidden',justifyContent:'center'}}>
              {visible.map(({key,text,isCenter})=>(
                <div key={key}
                  className={`car-card${isCenter?' center':' side'}`}
                  onClick={()=>handleFeat(key)}
                  style={{
                    flex:isCenter?'1.2':'1',
                    background:key==='planes'?'rgba(244,208,63,.15)':isCenter?'rgba(255,255,255,.18)':'rgba(255,255,255,.08)',
                    border:`1px solid ${key==='planes'?'rgba(244,208,63,.4)':isCenter?'rgba(255,255,255,.4)':'rgba(255,255,255,.15)'}`,
                    color:key==='planes'?C.gold:isCenter?'white':'rgba(255,255,255,.6)',
                  }}>
                  {key==='planes'&&<span style={{background:C.gold,color:'#000',fontSize:'.52rem',fontWeight:900,padding:'1px 5px',borderRadius:3,flexShrink:0}}>PRO</span>}
                  <span style={{overflow:'hidden',textOverflow:'ellipsis'}}>{text}</span>
                </div>
              ))}
            </div>
            <button onClick={next}
              style={{width:36,height:36,borderRadius:'50%',background:'rgba(255,255,255,.15)',border:'1px solid rgba(255,255,255,.25)',color:'white',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',flexShrink:0,transition:'all .2s'}}
              onMouseEnter={e=>{ e.currentTarget.style.background=C.primary; e.currentTarget.style.color='#021806'; }}
              onMouseLeave={e=>{ e.currentTarget.style.background='rgba(255,255,255,.15)'; e.currentTarget.style.color='white'; }}>›</button>
          </div>
          <div style={{display:'flex',gap:5,justifyContent:'center'}}>
            {[0,1,2,3,4].map(i=>(<div key={i} onClick={()=>goTo(i)} style={{width:i===carIdx?18:5,height:5,borderRadius:3,background:i===carIdx?C.primary:'rgba(255,255,255,.12)',cursor:'pointer',transition:'all .3s'}}/>))}
          </div>
        </div>
      </main>

      {/* ══════════ FOOTER ══════════ */}
      <footer style={{background:'rgba(13,34,51,.9)',borderTop:'1px solid rgba(255,255,255,.15)',padding:'1.75rem 2.5rem'}}>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:'1rem'}}>
          <div style={{display:'flex',alignItems:'center',gap:7}}>
            <img src="/logo.png" alt="logo" onError={e=>e.target.style.display='none'} style={{height:22,width:'auto',objectFit:'contain',opacity:.45}}/>
            <span style={{fontWeight:800,color:'rgba(255,255,255,.35)',fontSize:'.9rem'}}>Fixture<span style={{color:C.primary}}>AR</span></span>
            <img src="https://flagcdn.com/w40/ar.png" alt="AR" style={{width:18,height:12,objectFit:'cover',borderRadius:2,opacity:.35}}/>
          </div>
          <div style={{display:'flex',gap:'1.5rem',flexWrap:'wrap',justifyContent:'center'}}>
            {['Privacidad','Términos','Soporte','Contacto'].map(l=>(
              <a key={l} href="#" style={{color:'rgba(255,255,255,.22)',fontSize:'.78rem',fontWeight:600,textDecoration:'none',transition:'color .2s'}}
                onMouseEnter={e=>e.target.style.color=C.primary}
                onMouseLeave={e=>e.target.style.color='rgba(255,255,255,.22)'}>{l}</a>
            ))}
          </div>
          <p style={{color:'rgba(255,255,255,.12)',fontSize:'.7rem'}}>© 2026 FixtureAR. Todos los derechos reservados.</p>
        </div>
      </footer>

      {showAuth&&<ModalAuth modo={showAuth} onClose={()=>setShowAuth(null)} onCambiarModo={()=>setShowAuth(m=>m==='login'?'registro':'login')} navigate={navigate}/>}

      {showDemo&&(
        <div onClick={()=>setShowDemo(false)} style={{position:'fixed',inset:0,zIndex:200,background:'rgba(2,8,12,.93)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#0a1c10',borderRadius:22,padding:'1.75rem',maxWidth:560,width:'100%',boxShadow:'0 40px 100px rgba(0,0,0,.6)',border:'1px solid rgba(0,229,160,.15)',maxHeight:'92vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.25rem'}}>
              <div>
                <div style={{fontWeight:800,fontSize:'1.1rem',color:'white',marginBottom:2}}>🎬 Demo de FixtureAR</div>
                <div style={{color:C.sub,fontSize:'.8rem'}}>Conocé cómo funciona en menos de 1 minuto</div>
              </div>
              <button onClick={()=>setShowDemo(false)} style={{background:'rgba(255,255,255,.08)',border:'1px solid rgba(255,255,255,.15)',color:'white',width:36,height:36,borderRadius:'50%',cursor:'pointer',fontSize:'1.1rem',display:'flex',alignItems:'center',justifyContent:'center'}}>✕</button>
            </div>
            <div style={{background:'#122018',borderRadius:14,overflow:'hidden',border:'1px solid rgba(0,229,160,.1)'}}>
              <div style={{background:'#071410',padding:'8px 12px',display:'flex',alignItems:'center',gap:7}}>
                <div style={{display:'flex',gap:4}}>{['#e53935','#fb8c00','#43a047'].map((c,i)=><div key={i} style={{width:8,height:8,borderRadius:'50%',background:c}}/>)}</div>
                <div style={{background:'rgba(255,255,255,.05)',borderRadius:4,padding:'2px 10px',fontSize:'.68rem',color:'rgba(255,255,255,.28)',flex:1,textAlign:'center'}}>fixturear.app</div>
              </div>
              <DemoAnimacion/>
            </div>
            <button onClick={()=>{ setShowDemo(false); setShowAuth('registro'); }}
              style={{width:'100%',marginTop:'1.25rem',padding:12,background:C.primary,border:'none',borderRadius:12,fontWeight:800,fontSize:'.92rem',cursor:'pointer',color:'#000',fontFamily:'Montserrat,sans-serif'}}>
              {t.empezar}
            </button>
          </div>
        </div>
      )}

      {showFeature&&featureContent[showFeature]&&(
        <div onClick={()=>setShowFeature(null)} style={{position:'fixed',inset:0,zIndex:200,background:'rgba(2,8,12,.93)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#0a1c10',borderRadius:22,padding:'1.75rem',maxWidth:480,width:'100%',boxShadow:'0 40px 100px rgba(0,0,0,.6)',border:'1px solid rgba(0,229,160,.15)',maxHeight:'90vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'.75rem'}}>
              <div style={{fontWeight:800,fontSize:'1.1rem',color:'white'}}>{featureContent[showFeature].titulo}</div>
              <button onClick={()=>setShowFeature(null)} style={{background:'rgba(255,255,255,.08)',border:'1px solid rgba(255,255,255,.15)',color:'white',width:36,height:36,borderRadius:'50%',cursor:'pointer',fontSize:'1.1rem',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>✕</button>
            </div>
            <p style={{color:C.sub,fontSize:'.86rem',marginBottom:'1.25rem',lineHeight:1.6}}>{featureContent[showFeature].desc}</p>
            {featureContent[showFeature].body}
            <button onClick={()=>{ setShowFeature(null); setShowAuth('registro'); }}
              style={{width:'100%',marginTop:'1.25rem',padding:12,background:C.primary,border:'none',borderRadius:12,fontWeight:800,fontSize:'.9rem',cursor:'pointer',color:'#000',fontFamily:'Montserrat,sans-serif'}}>
              {t.empezar}
            </button>
          </div>
        </div>
      )}

      {showPlanes&&<ModalPlanes onClose={()=>setShowPlanes(false)} onRegistro={()=>{ setShowPlanes(false); setShowAuth('registro'); }}/>}
    </div>
  );
}
