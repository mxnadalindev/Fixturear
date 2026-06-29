import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config';
import { useDarkMode } from '../ThemeContext';

const MENU_MANAGER = [
  { icon:'🔍', label:'Explorar Torneo',  path:'/explorar-torneo' },
  { icon:'➕', label:'Crear Torneo',      path:'/crear-torneo' },
  { icon:'🏆', label:'Mis Torneos',       path:'/mis-torneos' },
  { icon:'👟', label:'Plantel',           path:'/jugadores' },
  { icon:'🌍', label:'Mundial 2026',      path:'/mundial' },
  { icon:'⚡', label:'Crear Partido',     path:'/crear-partido' },
  { icon:'📅', label:'Mis Partidos',      path:'/mis-partidos' },
  { icon:'📊', label:'Mis Estadísticas',  path:'/estadisticas' },
  { icon:'🔔', label:'Notificaciones',    path:'/notificaciones' },
  { icon:'⚙️', label:'Configuración',     path:'/configuracion' },
];
const MENU_JUGADOR = [
  { icon:'📅', label:'Mis Partidos',      path:'/mis-partidos' },
  { icon:'⚡', label:'Crear Partido',     path:'/crear-partido' },
  { icon:'🌍', label:'Mundial 2026',      path:'/mundial' },
  { icon:'📊', label:'Estadísticas',      path:'/estadisticas' },
  { icon:'🔔', label:'Notificaciones',    path:'/notificaciones' },
  { icon:'⚙️', label:'Configuración',     path:'/configuracion' },
];

const ACCENT = '#00e5a0';
const NAV_BG = 'rgba(13,34,51,0.97)';
const SB_BG  = '#0d2233';

export default function Layout({ user, rol, children }) {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { darkMode } = useDarkMode();
  const [open, setOpen] = useState(false);

  const esManager = rol === 'manager';
  const items     = esManager ? MENU_MANAGER : MENU_JUGADOR;

  const bg = darkMode ? '#0d0d1a' : '#f8faf9';

  useEffect(()=>{ setOpen(false); }, [location.pathname]);
  useEffect(()=>{
    const fn = ()=>{ if(window.innerWidth >= 768) setOpen(false); };
    window.addEventListener('resize', fn);
    return ()=>window.removeEventListener('resize', fn);
  }, []);

  const logout = async ()=>{ await signOut(auth); navigate('/'); };

  return (
    <div style={{ minHeight:'100vh', background:bg, fontFamily:"'Inter',sans-serif", transition:'background 0.3s' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@700;800;900&display=swap');
        *{box-sizing:border-box}
        input,select,textarea{font-size:16px!important}
        button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}

        #fxsb{
          width:220px;height:100vh;
          position:fixed;top:0;left:0;
          padding-top:64px;z-index:200;
          overflow-y:auto;
          transition:transform .26s cubic-bezier(.4,0,.2,1);
          display:flex;flex-direction:column;
          border-right:1px solid rgba(255,255,255,.08);
        }
        #fxov{
          display:none;position:fixed;inset:0;
          background:rgba(0,0,0,.65);z-index:190;
        }
        #fxnav{
          position:fixed;top:0;left:0;right:0;height:64px;z-index:210;
          backdrop-filter:blur(16px);
          -webkit-backdrop-filter:blur(16px);
          border-bottom:1px solid rgba(255,255,255,.08);
          box-shadow:0 2px 20px rgba(0,0,0,.25);
        }
        .fxnav-inner{
          max-width:100%;height:100%;
          display:flex;align-items:center;
          justify-content:space-between;
          padding:0 1.25rem;
        }
        #fxham{
          display:none;
          background:rgba(255,255,255,.1);
          border:1px solid rgba(255,255,255,.15);
          color:white;font-size:1.2rem;
          cursor:pointer;padding:6px 10px;
          border-radius:8px;line-height:1;
          transition:background .2s;
        }
        #fxham:hover{background:rgba(255,255,255,.18)}
        .fxni{
          display:flex;align-items:center;gap:9px;
          padding:9px 12px;border-radius:8px;cursor:pointer;
          font-size:.76rem;font-weight:500;
          text-transform:uppercase;letter-spacing:.04em;
          color:rgba(255,255,255,.55);
          transition:all .15s;
          margin-bottom:2px;
        }
        .fxni:hover{background:rgba(255,255,255,.07);color:rgba(255,255,255,.9)}
        .fxni.active{background:rgba(0,229,160,.15);color:${ACCENT};font-weight:700;}
        #fxmain{margin-left:220px;min-height:100vh;padding-top:64px;background:inherit;}

        @media(max-width:767px){
          #fxsb{transform:translateX(-100%);}
          #fxsb.open{transform:translateX(0);}
          #fxov.show{display:block!important;}
          #fxmain{margin-left:0!important;padding:4.5rem .9rem 2rem;}
          #fxham{display:block!important;}
        }
        @media(min-width:768px){
          #fxsb{transform:translateX(0)!important;}
          #fxmain{padding:5rem 1.75rem 2.5rem;}
        }
        @supports(padding:env(safe-area-inset-top)){
          #fxnav{padding-top:env(safe-area-inset-top,0);height:calc(64px + env(safe-area-inset-top,0))}
          #fxsb{padding-top:calc(64px + env(safe-area-inset-top,0))}
          #fxmain{padding-top:calc(64px + env(safe-area-inset-top,0))}
        }
      `}</style>

      {/* Overlay */}
      <div id="fxov" className={open?'show':''} onClick={()=>setOpen(false)}/>

      {/* Navbar */}
      <header id="fxnav" style={{background:NAV_BG}}>
        <div className="fxnav-inner">
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <button id="fxham" onClick={()=>setOpen(o=>!o)} aria-label="Menú">
              {open?'✕':'☰'}
            </button>
            <div onClick={()=>navigate(esManager?'/mis-torneos':'/mis-partidos')}
              style={{display:'flex',alignItems:'center',gap:8,cursor:'pointer'}}>
              <img src="/logo.png" alt="FixtureAR"
                onError={e=>{e.target.style.display='none';e.target.nextSibling.style.display='inline';}}
                style={{height:30,width:'auto',objectFit:'contain',filter:'drop-shadow(0 0 8px rgba(0,229,160,.35))'}}/>
              <span style={{display:'none',fontSize:'1.2rem'}}>⚽</span>
              <span style={{color:'white',fontWeight:900,fontSize:'1rem',fontFamily:'Montserrat,sans-serif',letterSpacing:'-.01em',whiteSpace:'nowrap'}}>
                Fixture<span style={{color:ACCENT}}>AR</span>
              </span>
            </div>
          </div>

          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <span style={{color:'rgba(255,255,255,.4)',fontSize:'.75rem',fontWeight:500,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:140}}>
              {user?.displayName}
            </span>
            <span style={{
              background:esManager?'rgba(244,208,63,.12)':'rgba(0,229,160,.1)',
              border:`1px solid ${esManager?'rgba(244,208,63,.3)':'rgba(0,229,160,.25)'}`,
              color:esManager?'#f4d03f':ACCENT,
              padding:'3px 10px',borderRadius:100,
              fontSize:'.65rem',fontWeight:700,
              letterSpacing:'.06em',textTransform:'uppercase',whiteSpace:'nowrap',
            }}>
              {esManager?'⚙️ Manager':'⚽ Jugador'}
            </span>
            <button onClick={logout} style={{
              background:'transparent',
              border:'1px solid rgba(255,255,255,.18)',
              color:'rgba(255,255,255,.6)',
              padding:'6px 13px',borderRadius:8,
              cursor:'pointer',fontSize:'.76rem',fontWeight:600,
              transition:'all .2s',whiteSpace:'nowrap',fontFamily:'Inter,sans-serif',
            }}
              onMouseEnter={e=>{e.currentTarget.style.background='rgba(239,68,68,.15)';e.currentTarget.style.borderColor='rgba(239,68,68,.35)';e.currentTarget.style.color='#fca5a5';}}
              onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.borderColor='rgba(255,255,255,.18)';e.currentTarget.style.color='rgba(255,255,255,.6)';}}>
              Salir
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <nav id="fxsb" className={open?'open':''} style={{background:SB_BG}}>
        <div style={{padding:'1.25rem .75rem 1rem',borderBottom:'1px solid rgba(255,255,255,.08)',textAlign:'center',marginBottom:6}}>
          <div style={{width:50,height:50,borderRadius:'50%',overflow:'hidden',margin:'0 auto 8px',border:'2px solid rgba(0,229,160,.35)',background:'rgba(0,229,160,.1)',display:'flex',alignItems:'center',justifyContent:'center'}}>
            {user?.photoURL
              ?<img src={user.photoURL} alt="perfil" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
              :<span style={{fontSize:'1.3rem'}}>👤</span>}
          </div>
          <div style={{color:'rgba(255,255,255,.85)',fontSize:'.76rem',fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',marginBottom:3}}>
            {user?.displayName||'Usuario'}
          </div>
          <div style={{color:ACCENT,fontSize:'.6rem',fontWeight:700,letterSpacing:'.07em',textTransform:'uppercase'}}>
            {esManager?'Manager':'Jugador'}
          </div>
        </div>

        <div style={{padding:'0 .5rem',flex:1}}>
          {items.map((item,i)=>{
            const active=location.pathname===item.path;
            return(
              <div key={i} className={`fxni${active?' active':''}`} onClick={()=>navigate(item.path)}>
                <span style={{fontSize:'.88rem',flexShrink:0}}>{item.icon}</span>
                {item.label}
              </div>
            );
          })}
        </div>

        <div style={{padding:'.75rem 1rem',color:'rgba(255,255,255,.15)',fontSize:'.58rem',textAlign:'center',borderTop:'1px solid rgba(255,255,255,.06)'}}>
          FixtureAR v1.0 · 2026
        </div>
      </nav>

      {/* Contenido */}
      <main id="fxmain">
        {children}
      </main>
    </div>
  );
}
