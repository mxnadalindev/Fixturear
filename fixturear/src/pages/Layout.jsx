import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config';
import { useDarkMode } from '../ThemeContext';

// ── Menú completo ──────────────────────────────────────────────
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

export default function Layout({ user, rol, children }) {
  const navigate   = useNavigate();
  const location   = useLocation();
  const { darkMode } = useDarkMode();
  const [open, setOpen] = useState(false);

  const esManager = rol === 'manager';
  const items     = esManager ? MENU_MANAGER : MENU_JUGADOR;

  // Cierra sidebar al cambiar de ruta o al agrandar pantalla
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    const fn = () => { if (window.innerWidth >= 768) setOpen(false); };
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  const logout = async () => { await signOut(auth); navigate('/'); };

  // ── Paleta ────────────────────────────────────────────────────
  const navBg   = darkMode ? 'rgba(10,10,22,0.97)' : 'rgba(13,34,51,0.97)';
  const sbBg    = darkMode ? '#0a0a16' : '#0d2233';
  const accent  = '#00e5a0';

  return (
    <div style={{ minHeight:'100vh', fontFamily:"'Inter',sans-serif" }}>
      <style>{`
        /* ── Reset ── */
        *{box-sizing:border-box}
        /* ── Sidebar ── */
        #fixar-sb{
          width:200px;height:100vh;position:fixed;top:0;left:0;
          padding-top:64px;z-index:200;overflow-y:auto;
          transition:transform .28s cubic-bezier(.4,0,.2,1);
          display:flex;flex-direction:column;
        }
        /* ── Main ── */
        #fixar-main{
          margin-left:200px;
          min-height:100vh;
          padding-top:64px;
        }
        /* ── Overlay ── */
        #fixar-ov{
          display:none;position:fixed;inset:0;
          background:rgba(0,0,0,.6);z-index:190;
        }
        /* ── Navbar ── */
        #fixar-nav{
          position:fixed;top:0;left:0;right:0;height:64px;z-index:210;
          display:flex;align-items:center;justify-content:space-between;
          padding:0 1rem;
          backdrop-filter:blur(14px);
          -webkit-backdrop-filter:blur(14px);
        }
        /* ── Hamburger ── */
        #fixar-ham{
          display:none;background:transparent;border:none;
          color:white;font-size:1.5rem;cursor:pointer;
          padding:4px 8px;line-height:1;
          -webkit-tap-highlight-color:transparent;
        }
        /* ── Nav item ── */
        .fixar-ni{
          display:flex;align-items:center;gap:8px;
          padding:9px 12px;border-radius:8px;cursor:pointer;
          font-size:.78rem;font-weight:400;
          text-transform:uppercase;letter-spacing:.04em;
          color:rgba(255,255,255,.65);transition:all .15s;
        }
        .fixar-ni:active{opacity:.7}
        .fixar-ni.active{
          background:rgba(0,229,160,.15);
          color:${accent};font-weight:700;
        }
        /* ── Input anti-zoom iOS ── */
        input,select,textarea{font-size:16px!important}
        /* ── Touch targets ── */
        button{min-height:36px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}

        /* ── MOBILE ── */
        @media(max-width:767px){
          #fixar-sb{transform:translateX(-100%);}
          #fixar-sb.open{transform:translateX(0);}
          #fixar-ov.show{display:block!important;}
          #fixar-main{margin-left:0!important;}
          #fixar-ham{display:block!important;}
          #fixar-main{padding:4.5rem .85rem 2rem;}
          button{min-height:42px;}
          input,select,textarea{min-height:42px;}
        }
        @media(min-width:768px){
          #fixar-sb{transform:translateX(0)!important;}
          #fixar-main{padding:5rem 1.75rem 2.5rem;}
        }
        /* ── Safe area iPhone X+ ── */
        @supports(padding:env(safe-area-inset-top)){
          #fixar-nav{padding-top:env(safe-area-inset-top,0)}
          #fixar-nav{height:calc(64px + env(safe-area-inset-top,0))}
          #fixar-sb{padding-top:calc(64px + env(safe-area-inset-top,0))}
          #fixar-main{padding-top:calc(64px + env(safe-area-inset-top,0))}
        }
      `}</style>

      {/* ── OVERLAY ── */}
      <div id="fixar-ov" className={open ? 'show' : ''} onClick={() => setOpen(false)}/>

      {/* ── NAVBAR ── */}
      <header id="fixar-nav" style={{ background: navBg }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <button id="fixar-ham" onClick={() => setOpen(o => !o)} aria-label="Menú">
            {open ? '✕' : '☰'}
          </button>
          <span style={{ color:'white', fontWeight:900, fontSize:'1rem', cursor:'pointer' }}
            onClick={() => navigate(esManager ? '/mis-torneos' : '/mis-partidos')}>
            ⚽ Fixture<span style={{ color:accent }}>AR</span>
          </span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ color:'rgba(255,255,255,.5)', fontSize:'.75rem', display:'none' }}
            className="fixar-hide-mobile">{user?.displayName}</span>
          <button onClick={logout}
            style={{ background:'transparent', border:'1px solid rgba(255,255,255,.25)', color:'rgba(255,255,255,.75)', padding:'6px 14px', borderRadius:8, cursor:'pointer', fontSize:'.78rem', fontWeight:600 }}>
            Salir
          </button>
        </div>
      </header>

      {/* ── SIDEBAR ── */}
      <nav id="fixar-sb" className={open ? 'open' : ''} style={{ background: sbBg }}>
        {/* Avatar */}
        <div style={{ padding:'1.25rem .75rem 1rem', borderBottom:'1px solid rgba(255,255,255,.08)', textAlign:'center', marginBottom:8 }}>
          <div style={{ width:52, height:52, borderRadius:'50%', overflow:'hidden', margin:'0 auto 6px', border:`2px solid ${accent}55`, background:'#1a3a52', display:'flex', alignItems:'center', justifyContent:'center' }}>
            {user?.photoURL
              ? <img src={user.photoURL} alt="perfil" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
              : <span style={{ fontSize:'1.4rem' }}>👤</span>}
          </div>
          <div style={{ color:'rgba(255,255,255,.8)', fontSize:'.78rem', fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
            {user?.displayName || 'Usuario'}
          </div>
          <div style={{ color:accent, fontSize:'.62rem', fontWeight:700, marginTop:2, letterSpacing:'.06em', textTransform:'uppercase' }}>
            {esManager ? 'Manager' : 'Jugador'}
          </div>
        </div>

        {/* Menú */}
        <div style={{ padding:'0 .5rem', flex:1 }}>
          {items.map((item, i) => {
            const active = location.pathname === item.path;
            return (
              <div key={i} className={`fixar-ni${active ? ' active' : ''}`}
                onClick={() => navigate(item.path)}>
                <span style={{ fontSize:'.9rem' }}>{item.icon}</span>
                {item.label}
              </div>
            );
          })}
        </div>

        {/* Versión */}
        <div style={{ padding:'.75rem 1rem', color:'rgba(255,255,255,.2)', fontSize:'.6rem', textAlign:'center' }}>
          FixtureAR v1.0 · 2026
        </div>
      </nav>

      {/* ── CONTENIDO ── */}
      <main id="fixar-main">
        {children}
      </main>
    </div>
  );
}