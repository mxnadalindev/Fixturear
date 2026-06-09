import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import { useDarkMode } from '../ThemeContext';
import SimuladorPartido from './SimuladorPartido';

const MENU_MANAGER = [
  { icon:'🔍', label:'Explorar Torneo',  path:'/explorar-torneo' },
  { icon:'➕', label:'Crear Torneo',      path:'/crear-torneo' },
  { icon:'🏆', label:'Mis Torneos',       path:'/mis-torneos' },
  { icon:'👟', label:'Plantel',           path:'/jugadores' },
  { icon:'🔎', label:'Buscar Partido',    path:'/buscar-partido' },
  { icon:'⚡', label:'Crear Partido',     path:'/crear-partido' },
  { icon:'📅', label:'Mis Partidos',      path:'/mis-partidos' },
  { icon:'📊', label:'Mis Estadísticas',  path:'/estadisticas' },
  { icon:'🔔', label:'Notificaciones',    path:'/notificaciones' },
  { icon:'🌍', label:'Mundial 2026',      path:'/mundial' },
  { icon:'⚙️', label:'Configuración',     path:'/configuracion' },
];

const MENU_JUGADOR = [
  { icon:'⚡', label:'Mis Partidos',     path:'/mis-partidos' },
  { icon:'➕', label:'Crear Partido',    path:'/crear-partido' },
  { icon:'🔍', label:'Explorar Torneos', path:'/mis-torneos' },
  { icon:'📊', label:'Estadísticas',     path:'/estadisticas' },
  { icon:'🌍', label:'Mundial 2026',     path:'/mundial' },
  { icon:'⚙️', label:'Configuración',   path:'/configuracion' },
];

function poisson(lam) {
  let L=Math.exp(-lam),k=0,p=1;
  do{k++;p*=Math.random();}while(p>L);
  return k-1;
}

export default function MisPartidosPage({ user, rol }) {
  const [partidos,    setPartidos]    = useState([]);
  const [cargando,    setCargando]    = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const esManager = rol === 'manager';
  const { darkMode } = useDarkMode();
  const bg      = darkMode ? '#0d0d1a' : '#f8faf9';
  const card    = darkMode ? '#13131f' : 'white';
  const border  = darkMode ? '#2a2a3d' : '#e8f0ec';
  const text    = darkMode ? '#f0f0ff' : '#0d1f18';
  const subtext = darkMode ? '#6b6b8a' : '#94a39b';
  const navBg   = darkMode ? 'rgba(13,13,26,0.97)' : 'rgba(13,34,51,0.97)';

  // Modales
  const [modalJugar,   setModalJugar]   = useState(null); // simulador con cancha
  const [modalSimular, setModalSimular] = useState(null); // simulación rápida (legacy)
  const [resultSimul,  setResultSimul]  = useState(null);
  const [modalEditar,  setModalEditar]  = useState(null);
  const [formEditar,   setFormEditar]   = useState({});
  const [guardando,    setGuardando]    = useState(false);

  useEffect(() => {
    const fn = () => { if (window.innerWidth >= 768) setSidebarOpen(false); };
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  useEffect(() => { cargar(); }, [user]);

  const cargar = async () => {
    setCargando(true);
    try {
      const q = query(collection(db, 'partidos'), where('uid', '==', user.uid));
      const snap = await getDocs(q);
      setPartidos(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(e) { console.error(e); }
    setCargando(false);
  };

  const handleLogout = async () => { await signOut(auth); navigate('/'); };

  // ── Guardar resultado del SimuladorPartido ───────────────────
  const guardarDesdeSimulador = async ({ g1, g2 }) => {
    if (!modalJugar) return;
    try {
      await updateDoc(doc(db, 'partidos', modalJugar.id), {
        golesLocal: g1, golesVisitante: g2, estado: 'Finalizado',
      });
      setPartidos(prev => prev.map(p => p.id === modalJugar.id
        ? { ...p, golesLocal:g1, golesVisitante:g2, estado:'Finalizado' }
        : p
      ));
    } catch(e) { console.error(e); }
  };

  // ── Simular rápido ───────────────────────────────────────────
  const simularPartido = (p) => {
    const g1 = poisson(1.5);
    const g2 = poisson(1.5);
    setResultSimul({ g1, g2, local: p.equipoLocal||'Equipo Local', visita: p.equipoVisitante||'Equipo Visitante' });
    setModalSimular(p);
  };

  const confirmarSimulacion = async () => {
    if (!modalSimular || !resultSimul) return;
    try {
      await updateDoc(doc(db, 'partidos', modalSimular.id), {
        golesLocal: resultSimul.g1, golesVisitante: resultSimul.g2, estado: 'Finalizado',
      });
      setPartidos(prev => prev.map(p => p.id===modalSimular.id
        ? { ...p, golesLocal:resultSimul.g1, golesVisitante:resultSimul.g2, estado:'Finalizado' }
        : p
      ));
    } catch(e) { console.error(e); }
    setModalSimular(null);
    setResultSimul(null);
  };

  // ── Editar partido ───────────────────────────────────────────
  const abrirEditar = (p) => {
    setFormEditar({
      titulo:p.titulo||'', fecha:p.fecha||'', hora:p.hora||'', sede:p.sede||'',
      equipoLocal:p.equipoLocal||'', equipoVisitante:p.equipoVisitante||'', descripcion:p.descripcion||'',
    });
    setModalEditar(p);
  };

  const guardarEdicion = async () => {
    if (!modalEditar || !formEditar.titulo.trim()) return;
    setGuardando(true);
    try {
      await updateDoc(doc(db, 'partidos', modalEditar.id), {
        titulo:formEditar.titulo.trim(), fecha:formEditar.fecha, hora:formEditar.hora,
        sede:formEditar.sede.trim(), equipoLocal:formEditar.equipoLocal.trim()||'Equipo Local',
        equipoVisitante:formEditar.equipoVisitante.trim()||'Equipo Visitante',
        descripcion:formEditar.descripcion.trim(),
      });
      setPartidos(prev => prev.map(p => p.id===modalEditar.id ? { ...p, ...formEditar } : p));
      setModalEditar(null);
    } catch(e) { console.error(e); }
    setGuardando(false);
  };

  // ── Cancelar partido ─────────────────────────────────────────
  const cancelarPartido = async (p) => {
    if (!window.confirm(`¿Cancelar el partido "${p.titulo}"?`)) return;
    try {
      await updateDoc(doc(db, 'partidos', p.id), { estado: 'Cancelado' });
      setPartidos(prev => prev.map(pp => pp.id===p.id ? { ...pp, estado:'Cancelado' } : pp));
    } catch(e) { console.error(e); }
  };

  const sidebarWidth = '220px';
  const items = esManager ? MENU_MANAGER : MENU_JUGADOR;

  const inputSt = {
    width:'100%', padding:'10px 12px', borderRadius:'9px',
    border:`1.5px solid ${border}`, fontSize:'16px',
    background:card, color:text, outline:'none',
    fontFamily:'sans-serif', boxSizing:'border-box',
  };
  const labelSt = {
    fontSize:'0.72rem', fontWeight:700, textTransform:'uppercase',
    color:subtext, display:'block', marginBottom:'5px', letterSpacing:'0.06em',
  };

  const activos = partidos.filter(p => p.estado !== 'Cancelado' && p.estado !== 'Finalizado');
  const otros   = partidos.filter(p => p.estado === 'Cancelado' || p.estado === 'Finalizado');

  return (
    <div translate="no" style={{ minHeight:'100vh', background:bg, fontFamily:'sans-serif', transition:'background 0.3s' }}>
      <style>{`
        @media(min-width:768px){
          .sb-panel{transform:translateX(0)!important}
          .sb-overlay{display:none!important}
          .mp-main{margin-left:${sidebarWidth}!important}
          .mp-ham{display:none!important}
        }
        @media(max-width:767px){
          .mp-main{margin-left:0!important;padding:1rem!important;padding-top:5rem!important}
        }
        .sb-panel{
          width:${sidebarWidth};min-height:calc(100vh - 64px);
          background:${darkMode?'#0a0a16':'#0d2233'};
          position:fixed;top:64px;left:0;
          padding:1.5rem 0.75rem;display:flex;flex-direction:column;gap:4px;
          z-index:160;transform:translateX(-100%);transition:transform 0.25s ease;
          overflow-y:auto;
        }
        .mp-ham{background:transparent;border:none;color:white;font-size:1.4rem;cursor:pointer;display:block;padding:4px 8px}
        .p-card{background:${card};border-radius:14px;border:1px solid ${border};padding:1rem 1.1rem;margin-bottom:10px;transition:box-shadow 0.2s}
        .p-card:hover{box-shadow:0 4px 20px rgba(0,0,0,0.08)}
        .p-card.cancelado{opacity:0.55}
        .action-btn{padding:6px 12px;border-radius:8px;font-size:0.75rem;font-weight:700;cursor:pointer;border:none;transition:all 0.15s;min-height:36px}
        .stats-g{display:grid;grid-template-columns:repeat(3,1fr);gap:0.75rem;margin-bottom:1.5rem}
        @media(max-width:500px){.stats-g{grid-template-columns:repeat(2,1fr)}.action-row{flex-wrap:wrap;gap:6px!important}}
        .modal-bg{position:fixed;inset:0;background:rgba(0,0,0,0.65);display:flex;align-items:flex-end;justify-content:center;z-index:300;padding:0}
        @media(min-width:480px){.modal-bg{align-items:center;padding:1rem}}
        .modal-box{background:${card};border-radius:20px 20px 0 0;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;box-shadow:0 -8px 40px rgba(0,0,0,0.3)}
        @media(min-width:480px){.modal-box{border-radius:20px}}
      `}</style>

      {/* Navbar */}
      <div style={{ position:'fixed',top:0,left:0,right:0,height:64,background:navBg,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 1.1rem',zIndex:100,backdropFilter:'blur(12px)' }}>
        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
          <button className="mp-ham" onClick={()=>setSidebarOpen(o=>!o)}>☰</button>
          <span style={{ color:'white',fontWeight:800,fontSize:'1rem' }}>⚽ FixtureAR</span>
        </div>
        <div style={{ display:'flex',alignItems:'center',gap:8 }}>
          <button onClick={handleLogout} style={{ background:'transparent',border:'1px solid rgba(255,255,255,0.3)',color:'white',padding:'6px 12px',borderRadius:'8px',cursor:'pointer',fontSize:'0.78rem' }}>Salir</button>
        </div>
      </div>

      {/* Overlay sidebar */}
      {sidebarOpen && <div className="sb-overlay" style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.55)',zIndex:155,display:'block' }} onClick={()=>setSidebarOpen(false)}/>}

      {/* Sidebar */}
      <div className={`sb-panel${sidebarOpen?' open':''}`} style={{ transform: sidebarOpen ? 'translateX(0)' : undefined }}>
        <div style={{ display:'flex',flexDirection:'column',alignItems:'center',marginBottom:'1.25rem',paddingBottom:'1rem',borderBottom:`1px solid ${darkMode?'#2a2a3d':'rgba(255,255,255,0.1)'}` }}>
          <div style={{ width:52,height:52,borderRadius:'50%',overflow:'hidden',marginBottom:'0.4rem',border:'2px solid rgba(0,229,160,0.5)',background:'#1a3a52',display:'flex',alignItems:'center',justifyContent:'center' }}>
            {user?.photoURL ? <img src={user.photoURL} alt="perfil" style={{ width:'100%',height:'100%',objectFit:'cover' }}/> : <span style={{ fontSize:'1.5rem' }}>👤</span>}
          </div>
          <span style={{ color:'rgba(255,255,255,0.85)',fontSize:'0.78rem',fontWeight:600,textAlign:'center' }}>{user?.displayName||'Usuario'}</span>
          <span style={{ color:'#00e5a0',fontSize:'0.65rem',marginTop:2,textTransform:'uppercase',letterSpacing:'0.06em' }}>{esManager?'Manager':'Jugador'}</span>
        </div>
        {items.map((item,i) => {
          const isActive = window.location.pathname === item.path;
          return (
            <div key={i} onClick={()=>{ navigate(item.path); setSidebarOpen(false); }}
              style={{ display:'flex',alignItems:'center',gap:8,padding:'9px 12px',borderRadius:8,color:isActive?'#00e5a0':'rgba(255,255,255,0.65)',cursor:'pointer',fontSize:'0.78rem',fontWeight:isActive?700:400,background:isActive?'rgba(0,229,160,0.15)':'transparent',textTransform:'uppercase',letterSpacing:'0.04em',transition:'background 0.15s' }}>
              <span style={{ fontSize:'0.88rem' }}>{item.icon}</span>{item.label}
            </div>
          );
        })}
      </div>

      {/* Contenido */}
      <main className="mp-main" style={{ marginLeft:sidebarWidth,padding:'5.5rem 1.5rem 2rem',transition:'margin 0.25s' }}>

        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'0.75rem',marginBottom:'1.5rem' }}>
          <div>
            <h1 style={{ fontWeight:900,fontSize:'1.5rem',color:text,marginBottom:3 }}>Mis Partidos</h1>
            <p style={{ color:subtext,fontSize:'0.85rem' }}>Tus encuentros creados y próximos partidos</p>
          </div>
          <button onClick={()=>navigate('/crear-partido')}
            style={{ background:'#00e5a0',border:'none',padding:'10px 18px',borderRadius:10,fontWeight:800,cursor:'pointer',fontSize:'0.85rem',color:'#000',whiteSpace:'nowrap' }}>
            + Crear Partido
          </button>
        </div>

        {/* Stats */}
        <div className="stats-g">
          {[
            { label:'Total',    value:partidos.length,                                                  icon:'⚽' },
            { label:'Activos',  value:activos.length,                                                   icon:'📅' },
            { label:'Deportes', value:[...new Set(partidos.map(p=>p.deporte))].filter(Boolean).length,  icon:'🏅' },
          ].map((s,i) => (
            <div key={i} style={{ background:card,borderRadius:14,padding:'0.9rem 1rem',border:`1px solid ${border}` }}>
              <div style={{ fontSize:'1.2rem' }}>{s.icon}</div>
              <div style={{ fontWeight:900,fontSize:'1.5rem',color:'#00e5a0' }}>{s.value}</div>
              <div style={{ fontSize:'0.68rem',color:subtext,textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:600 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Lista */}
        {cargando ? (
          <p style={{ color:subtext }}>Cargando partidos...</p>
        ) : partidos.length === 0 ? (
          <div style={{ background:card,borderRadius:20,border:`1px solid ${border}`,textAlign:'center',padding:'3.5rem 1.5rem' }}>
            <div style={{ fontSize:'3.5rem',marginBottom:'1rem' }}>📭</div>
            <h3 style={{ fontWeight:800,fontSize:'1.2rem',color:text,marginBottom:8 }}>No tenés partidos todavía</h3>
            <p style={{ color:subtext,marginBottom:'1.5rem',fontSize:'0.88rem',maxWidth:320,margin:'0 auto 1.5rem' }}>
              Creá tu primer partido rápido para empezar a organizar tus encuentros.
            </p>
            <button onClick={()=>navigate('/crear-partido')}
              style={{ background:'#00e5a0',border:'none',padding:'12px 28px',borderRadius:12,fontWeight:800,cursor:'pointer',color:'#000',fontSize:'0.95rem' }}>
              ⚡ Crear primer partido
            </button>
          </div>
        ) : (
          <div>
            {activos.length > 0 && (
              <>
                <div style={{ fontSize:'0.72rem',fontWeight:700,color:subtext,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:'0.75rem' }}>
                  Programados ({activos.length})
                </div>
                {activos.map(p => (
                  <PartidoCard key={p.id} p={p} text={text} subtext={subtext} card={card} border={border}
                    onJugar={()=>setModalJugar(p)}
                    onSimular={()=>simularPartido(p)}
                    onEditar={()=>abrirEditar(p)}
                    onCancelar={()=>cancelarPartido(p)}
                  />
                ))}
              </>
            )}
            {otros.length > 0 && (
              <>
                <div style={{ fontSize:'0.72rem',fontWeight:700,color:subtext,textTransform:'uppercase',letterSpacing:'0.08em',marginBottom:'0.75rem',marginTop:activos.length?'1.5rem':0 }}>
                  Historial ({otros.length})
                </div>
                {otros.map(p => (
                  <PartidoCard key={p.id} p={p} text={text} subtext={subtext} card={card} border={border}
                    onEditar={()=>abrirEditar(p)}
                    historial
                  />
                ))}
              </>
            )}
          </div>
        )}
      </main>

      {/* ── SIMULADOR CON CANCHA ── */}
      {modalJugar && (
        <SimuladorPartido
          partido={modalJugar}
          onClose={()=>setModalJugar(null)}
          onGuardar={guardarDesdeSimulador}
        />
      )}

      {/* ── MODAL SIMULAR RÁPIDO ── */}
      {modalSimular && (
        <div className="modal-bg" onClick={()=>{ setModalSimular(null); setResultSimul(null); }}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div style={{ padding:'1.25rem 1.5rem',borderBottom:`1px solid ${border}`,display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <span style={{ fontWeight:800,fontSize:'1rem',color:text }}>⚡ Resultado rápido</span>
              <button onClick={()=>{ setModalSimular(null); setResultSimul(null); }} style={{ background:'none',border:'none',fontSize:'1.3rem',cursor:'pointer',color:subtext }}>×</button>
            </div>
            <div style={{ padding:'1.5rem' }}>
              {resultSimul ? (
                <div style={{ textAlign:'center' }}>
                  <div style={{ background:'rgba(0,229,160,0.06)',border:'1px solid rgba(0,229,160,0.2)',borderRadius:16,padding:'1.5rem',marginBottom:'1.25rem' }}>
                    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:'1.5rem' }}>
                      <div style={{ textAlign:'center',flex:1 }}>
                        <div style={{ fontSize:'1.5rem',marginBottom:4 }}>🏟️</div>
                        <div style={{ color:text,fontWeight:700,fontSize:'0.9rem' }}>{resultSimul.local}</div>
                      </div>
                      <div style={{ textAlign:'center' }}>
                        <div style={{ fontFamily:'monospace',fontWeight:900,fontSize:'2.2rem',color:'#00e5a0',background:'rgba(0,229,160,0.1)',padding:'8px 20px',borderRadius:12,border:'1px solid rgba(0,229,160,0.3)' }}>
                          {resultSimul.g1} – {resultSimul.g2}
                        </div>
                        <div style={{ color:subtext,fontSize:'0.7rem',marginTop:6,fontWeight:600 }}>
                          {resultSimul.g1>resultSimul.g2?`${resultSimul.local} gana`:resultSimul.g2>resultSimul.g1?`${resultSimul.visita} gana`:'Empate'}
                        </div>
                      </div>
                      <div style={{ textAlign:'center',flex:1 }}>
                        <div style={{ fontSize:'1.5rem',marginBottom:4 }}>✈️</div>
                        <div style={{ color:text,fontWeight:700,fontSize:'0.9rem' }}>{resultSimul.visita}</div>
                      </div>
                    </div>
                  </div>
                  <div style={{ display:'flex',gap:10 }}>
                    <button onClick={()=>setResultSimul(null)} style={{ flex:1,padding:11,border:`1.5px solid ${border}`,background:'transparent',color:subtext,borderRadius:10,fontWeight:700,cursor:'pointer',fontSize:'0.88rem' }}>
                      🔄 Re-simular
                    </button>
                    <button onClick={confirmarSimulacion} style={{ flex:2,padding:11,background:'#00e5a0',border:'none',borderRadius:10,fontWeight:700,cursor:'pointer',color:'#0d2233',fontSize:'0.88rem' }}>
                      ✅ Confirmar
                    </button>
                  </div>
                </div>
              ) : (
                <button onClick={()=>simularPartido(modalSimular)} style={{ width:'100%',padding:14,background:'#00e5a0',border:'none',borderRadius:12,fontWeight:800,cursor:'pointer',color:'#0d2233',fontSize:'1rem' }}>
                  ⚡ Simular ahora
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL EDITAR ── */}
      {modalEditar && (
        <div className="modal-bg" onClick={()=>setModalEditar(null)}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div style={{ display:'flex',justifyContent:'center',padding:'10px 0 0' }}>
              <div style={{ width:36,height:4,borderRadius:2,background:border }}/>
            </div>
            <div style={{ padding:'1rem 1.5rem',borderBottom:`1px solid ${border}`,display:'flex',justifyContent:'space-between',alignItems:'center' }}>
              <span style={{ fontWeight:800,fontSize:'1rem',color:text }}>✏️ Editar Partido</span>
              <button onClick={()=>setModalEditar(null)} style={{ background:'none',border:'none',fontSize:'1.3rem',cursor:'pointer',color:subtext }}>×</button>
            </div>
            <div style={{ padding:'1.25rem 1.5rem',display:'flex',flexDirection:'column',gap:'1rem' }}>
              <div>
                <label style={labelSt}>Título *</label>
                <input style={inputSt} value={formEditar.titulo} onChange={e=>setFormEditar({...formEditar,titulo:e.target.value})}
                  onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor=border}/>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.75rem' }}>
                <div>
                  <label style={labelSt}>Fecha</label>
                  <input style={inputSt} type="date" value={formEditar.fecha} onChange={e=>setFormEditar({...formEditar,fecha:e.target.value})}/>
                </div>
                <div>
                  <label style={labelSt}>Horario</label>
                  <input style={inputSt} type="time" value={formEditar.hora} onChange={e=>setFormEditar({...formEditar,hora:e.target.value})}/>
                </div>
              </div>
              <div>
                <label style={labelSt}>Sede</label>
                <input style={inputSt} placeholder="Ej: Club Municipal..." value={formEditar.sede} onChange={e=>setFormEditar({...formEditar,sede:e.target.value})}
                  onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor=border}/>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.75rem' }}>
                <div>
                  <label style={labelSt}>Equipo local</label>
                  <input style={inputSt} value={formEditar.equipoLocal} onChange={e=>setFormEditar({...formEditar,equipoLocal:e.target.value})}/>
                </div>
                <div>
                  <label style={labelSt}>Equipo visitante</label>
                  <input style={inputSt} value={formEditar.equipoVisitante} onChange={e=>setFormEditar({...formEditar,equipoVisitante:e.target.value})}/>
                </div>
              </div>
            </div>
            <div style={{ padding:'1rem 1.5rem',borderTop:`1px solid ${border}`,display:'flex',gap:10 }}>
              <button onClick={()=>setModalEditar(null)} style={{ flex:1,padding:11,border:`1.5px solid ${border}`,background:'transparent',color:subtext,borderRadius:10,fontWeight:700,cursor:'pointer' }}>Cancelar</button>
              <button onClick={guardarEdicion} disabled={guardando} style={{ flex:2,padding:11,background:guardando?'#94a39b':'#00e5a0',border:'none',borderRadius:10,fontWeight:700,cursor:guardando?'not-allowed':'pointer',color:'#0d2233' }}>
                {guardando?'Guardando...':'💾 Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tarjeta de partido ────────────────────────────────────────
function PartidoCard({ p, text, subtext, card, border, onJugar, onSimular, onEditar, onCancelar, historial }) {
  const estado = p.estado || 'Programado';
  const estadoColor = estado==='Cancelado'?'#ef4444':estado==='Finalizado'?'#3b82f6':'#00e5a0';
  const hayResultado = p.golesLocal !== undefined && p.golesLocal !== null;

  return (
    <div className={`p-card${estado==='Cancelado'?' cancelado':''}`}>
      <div style={{ display:'flex',alignItems:'flex-start',gap:10,marginBottom:8 }}>
        <div style={{ flex:1,minWidth:0 }}>
          <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:4,flexWrap:'wrap' }}>
            <span style={{ fontWeight:700,fontSize:'0.92rem',color:text,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:200 }}>{p.titulo}</span>
            <span style={{ background:estadoColor+'22',color:estadoColor,padding:'2px 8px',borderRadius:6,fontSize:'0.68rem',fontWeight:700 }}>{estado}</span>
            {p.deporte && <span style={{ background:'rgba(0,229,160,0.1)',color:'#00e5a0',padding:'2px 8px',borderRadius:6,fontSize:'0.68rem',fontWeight:700 }}>{p.deporte}</span>}
          </div>
          <div style={{ color:subtext,fontSize:'0.78rem',display:'flex',gap:10,flexWrap:'wrap' }}>
            {p.fecha&&<span>📅 {p.fecha}</span>}
            {p.hora&&<span>⏰ {p.hora}</span>}
            {p.sede&&<span>📍 {p.sede}</span>}
          </div>
        </div>
        {hayResultado && (
          <div style={{ background:'rgba(59,130,246,0.1)',border:'1px solid rgba(59,130,246,0.3)',borderRadius:10,padding:'6px 12px',textAlign:'center',flexShrink:0 }}>
            <div style={{ fontWeight:900,fontSize:'1.1rem',color:'#60a5fa',fontFamily:'monospace' }}>
              {p.golesLocal} – {p.golesVisitante}
            </div>
            <div style={{ fontSize:'0.6rem',color:subtext,fontWeight:600 }}>RESULTADO</div>
          </div>
        )}
      </div>

      {(p.equipoLocal||p.equipoVisitante) && (
        <div style={{ display:'flex',alignItems:'center',gap:8,marginBottom:10,padding:'7px 10px',background:'rgba(0,229,160,0.04)',borderRadius:8,border:'1px solid rgba(0,229,160,0.1)' }}>
          <span style={{ flex:1,textAlign:'right',color:text,fontSize:'0.82rem',fontWeight:600 }}>{p.equipoLocal||'Local'}</span>
          <span style={{ color:subtext,fontWeight:700,fontSize:'0.75rem' }}>vs</span>
          <span style={{ flex:1,color:text,fontSize:'0.82rem',fontWeight:600 }}>{p.equipoVisitante||'Visitante'}</span>
        </div>
      )}

      {!historial && (
        <div className="action-row" style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
          <button className="action-btn" onClick={onJugar}
            style={{ background:'linear-gradient(135deg,rgba(0,229,160,0.2),rgba(0,229,160,0.1))',color:'#00e5a0',border:'1px solid rgba(0,229,160,0.4)',flex:2,minWidth:100 }}>
            ⚽ Jugar partido
          </button>
          <button className="action-btn" onClick={onSimular}
            style={{ background:'rgba(0,229,160,0.08)',color:'#00e5a0',border:'1px solid rgba(0,229,160,0.2)',flex:1,minWidth:70 }}>
            ⚡ Resultado
          </button>
          <button className="action-btn" onClick={onEditar}
            style={{ background:'rgba(59,130,246,0.1)',color:'#60a5fa',border:'1px solid rgba(59,130,246,0.25)',flex:1,minWidth:70 }}>
            ✏️
          </button>
          <button className="action-btn" onClick={onCancelar}
            style={{ background:'rgba(239,68,68,0.08)',color:'#f87171',border:'1px solid rgba(239,68,68,0.2)',flex:1,minWidth:70 }}>
            ✕
          </button>
        </div>
      )}
      {historial && (
        <div style={{ display:'flex',gap:8 }}>
          <button className="action-btn" onClick={onEditar}
            style={{ background:'rgba(59,130,246,0.08)',color:'#60a5fa',border:'1px solid rgba(59,130,246,0.2)' }}>
            ✏️ Editar
          </button>
        </div>
      )}
    </div>
  );
}