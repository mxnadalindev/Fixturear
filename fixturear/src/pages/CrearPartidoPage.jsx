import React, { useState, useEffect } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import { useDarkMode } from '../ThemeContext';
import { EQUIPOS_MUNDIAL } from './MundialData';
import { sanitize } from '../sanitize';

const DEPORTES_DISPONIBLES  = ['Fútbol 5', 'Fútbol 11'];
const DEPORTES_PROXIMAMENTE = ['Vóley', 'Básquet', 'Tenis', 'Pádel', 'Otro'];
const DEPORTES = [...DEPORTES_DISPONIBLES, ...DEPORTES_PROXIMAMENTE];

const DEPORTE_CONFIG = {
  'Fútbol 5':  { titulares:[5],  suplentes:[0,1,2,3,4,5],     defaultTit:5,  defaultSup:3 },
  'Fútbol 11': { titulares:[11], suplentes:[0,1,2,3,4,5,6,7], defaultTit:11, defaultSup:5 },
};

const EMPTY_FORM = {
  titulo:'', deporte:'Fútbol 5', fecha:'', hora:'', sede:'',
  titulares:5, suplentes:3, equipoLocal:'', equipoVisitante:'', descripcion:'',
    equipoLocalMundial:'', equipoVisitanteMundial:'',
};

// ── Validaciones ──────────────────────────────────────────────
function validarForm(form) {
  const e = {};
  if (!form.titulo.trim())        e.titulo = 'El título es obligatorio.';
  else if (form.titulo.trim().length < 3) e.titulo = 'Mínimo 3 caracteres.';

  if (!form.fecha)                e.fecha  = 'La fecha es obligatoria.';
  else {
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    if (new Date(form.fecha) < hoy) e.fecha = 'La fecha no puede ser en el pasado.';
  }

  if (!form.hora)                 e.hora   = 'El horario es obligatorio.';

  if (!form.sede.trim())          e.sede   = 'La sede es obligatoria.';
  else if (form.sede.trim().length < 4) e.sede = 'Ingresá una sede válida.';

  // Equipos opcionales pero si se llena uno, validar el otro
  if (form.equipoLocal.trim() && form.equipoLocal.trim() === form.equipoVisitante.trim())
    e.equipoVisitante = 'Los equipos no pueden tener el mismo nombre.';

  return e;
}

const menuItems = [
  { icon:'🔍', label:'Explorar Torneo', path:'/explorar-torneo' },
  { icon:'➕', label:'Crear Torneo',     path:'/crear-torneo' },
  { icon:'🏆', label:'Mis Torneos',      path:'/mis-torneos' },
  { icon:'👟', label:'Plantel',          path:'/jugadores' },
  { icon:'🔎', label:'Buscar Partido',   path:'/buscar-partido' },
  { icon:'⚡', label:'Crear Partido',    path:'/crear-partido' },
  { icon:'📅', label:'Mis Partidos',     path:'/mis-partidos' },
  { icon:'📊', label:'Mis Estadísticas', path:'/mis-estadisticas' },
  { icon:'🔔', label:'Notificaciones',   path:'/notificaciones' },
  { icon: '🌍', label: 'Mundial 2026', path: '/mundial' },
  { icon:'⚙️', label:'Configuración',    path:'/configuracion' },
];

function ModalProximamente({ deporte, onClose }) {
  return (
    <div onClick={onClose} style={{ position:'fixed', inset:0, background:'rgba(13,34,51,0.6)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:300, padding:'1rem' }}>
      <div onClick={e => e.stopPropagation()} style={{ background:'white', borderRadius:'24px', padding:'2.5rem 2rem', maxWidth:'380px', width:'100%', textAlign:'center', boxShadow:'0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ fontSize:'4rem', marginBottom:'1rem' }}>👷</div>
        <h3 style={{ fontWeight:800, fontSize:'1.2rem', color:'#0d2233', marginBottom:'8px' }}>{deporte}</h3>
        <p style={{ color:'#94a39b', fontSize:'0.95rem', lineHeight:1.6, marginBottom:'1.75rem' }}>Estamos trabajando para mejorar tu experiencia 🚀</p>
        <button onClick={onClose} style={{ padding:'12px 32px', background:'#0d2233', border:'none', borderRadius:'12px', color:'#00e5a0', fontWeight:700, cursor:'pointer', fontSize:'0.95rem' }}>Entendido</button>
      </div>
    </div>
  );
}

export default function CrearPartidoPage({ user, rol }) {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { darkMode } = useDarkMode();
  const bg      = darkMode ? '#0d0d1a'  : '#f8faf9';
  const card    = darkMode ? '#13131f'  : 'white';
  const border  = darkMode ? '#2a2a3d'  : '#e8f0ec';
  const text    = darkMode ? '#f0f0ff'  : '#0d1f18';
  const subtext = darkMode ? '#6b6b8a'  : '#94a39b';
  const navBg   = darkMode ? 'rgba(13,13,26,0.97)' : 'rgba(13,34,51,0.97)';
  const sidebarBg = darkMode ? '#0a0a16' : '#0d2233';

  const [form,         setForm]         = useState(EMPTY_FORM);
  const [errores,      setErrores]      = useState({});
  const [touched,      setTouched]      = useState({});
  const [cargando,     setCargando]     = useState(false);
  const [exito,        setExito]        = useState(false);
  const [modalDeporte, setModalDeporte] = useState(null);

  // Validar en tiempo real solo campos tocados
  useEffect(() => {
    const handleResize = () => { if (window.innerWidth >= 768) setSidebarOpen(false); };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (Object.keys(touched).length === 0) return;
    const errs = validarForm(form);
    const visibles = {};
    Object.keys(touched).forEach(k => { visibles[k] = errs[k]; });
    setErrores(visibles);
  }, [form, touched]);

  const handleBlur  = campo => setTouched(prev => ({ ...prev, [campo]: true }));
  const esDisponible = d => DEPORTES_DISPONIBLES.includes(d);

  const handleDeporte = d => {
    if (!esDisponible(d)) { setModalDeporte(d); return; }
    const cfg = DEPORTE_CONFIG[d];
    setForm(f => ({ ...f, deporte:d, titulares:cfg.defaultTit, suplentes:cfg.defaultSup }));
  };

  const guardar = async () => {
    setTouched({ titulo:true, fecha:true, hora:true, sede:true, equipoLocal:true, equipoVisitante:true });
    const errs = validarForm(form);
    setErrores(errs);
    if (Object.keys(errs).length > 0) return;
    setCargando(true);
    try {
      await addDoc(collection(db, 'partidos'), {
        titulo:          form.titulo.trim(),
        deporte:         form.deporte,
        fecha:           form.fecha,
        hora:            form.hora,
        sede:            form.sede.trim(),
        titulares:       form.titulares,
        suplentes:       form.suplentes,
        jugadores:       form.titulares + form.suplentes,
        equipoLocal:     form.equipoLocal.trim()     || 'Equipo Local',
        equipoVisitante: form.equipoVisitante.trim() || 'Equipo Visitante',
        equipoLocalMundial:     form.equipoLocalMundial     || null,
        equipoVisitanteMundial: form.equipoVisitanteMundial || null,
        descripcion:     form.descripcion.trim(),
        uid:             user.uid,
        tipo:            'rapido',
        estado:          'Programado',
        creadoEn:        new Date(),
      });
      setExito(true);
    } catch (e) {
      setErrores({ global:'Error al guardar el partido. Intentá de nuevo.' });
      console.error(e);
    }
    setCargando(false);
  };

  const inputBase = (campo, val) => ({
    width:'100%', padding:'12px 14px', borderRadius:'10px',
    border:`1.5px solid ${errores[campo] ? '#ef4444' : touched[campo] && !errores[campo] && val ? '#00e5a0' : border}`,
    fontSize:'0.95rem', fontFamily:'sans-serif', outline:'none',
    boxSizing:'border-box', background:card, color:text, transition:'border-color 0.2s',
  });

  const FieldMsg = ({ campo, val }) => {
    if (errores[campo])                     return <div style={{ color:'#ef4444', fontSize:'0.78rem', marginTop:'4px' }}>⚠ {errores[campo]}</div>;
    if (touched[campo] && !errores[campo] && val) return <div style={{ color:'#00e5a0', fontSize:'0.78rem', marginTop:'4px' }}>✓ OK</div>;
    return null;
  };

  const labelStyle = { fontSize:'0.78rem', fontWeight:700, textTransform:'uppercase', color:subtext, display:'block', marginBottom:'6px', letterSpacing:'0.04em' };

  // Campos obligatorios completos
  const camposOk = ['titulo','fecha','hora','sede'].filter(c => !validarForm(form)[c]).length;

  if (exito) return (
    <div style={{ minHeight:'100vh', background:bg, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ background:card, borderRadius:'24px', padding:'3rem', maxWidth:'440px', width:'100%', textAlign:'center', boxShadow:'0 8px 40px rgba(0,0,0,0.15)', border:`1px solid ${border}` }}>
        <div style={{ width:'72px', height:'72px', borderRadius:'50%', background:'rgba(0,229,160,0.15)', border:'2px solid #00e5a0', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2rem', margin:'0 auto 1.5rem' }}>⚡</div>
        <h2 style={{ fontWeight:800, fontSize:'1.5rem', marginBottom:'8px', color:text }}>¡Partido creado!</h2>
        <p style={{ color:subtext, fontSize:'0.9rem', marginBottom:'4px' }}><strong style={{ color:text }}>{form.titulo}</strong></p>
        <p style={{ color:subtext, fontSize:'0.85rem', marginBottom:'4px' }}>{form.deporte} · {form.titulares} titulares + {form.suplentes} suplentes</p>
        <p style={{ color:subtext, fontSize:'0.85rem', marginBottom:'2rem' }}>📅 {form.fecha} · ⏰ {form.hora} · 📍 {form.sede}</p>
        <div style={{ display:'flex', gap:'12px', justifyContent:'center' }}>
          <button onClick={() => navigate('/mis-partidos')} style={{ padding:'12px 22px', border:'1.5px solid #4caf87', background:'transparent', color:'#4caf87', borderRadius:'10px', fontWeight:700, cursor:'pointer' }}>Ver Mis Partidos</button>
          <button onClick={() => { setExito(false); setForm(EMPTY_FORM); setErrores({}); setTouched({}); }} style={{ padding:'12px 22px', background:'#00e5a0', border:'none', borderRadius:'10px', fontWeight:700, cursor:'pointer', color:'#0d2233' }}>Crear otro</button>
        </div>
      </div>
    </div>
  );

  const cfg = DEPORTE_CONFIG[form.deporte];

  return (
    <div translate="no" style={{ minHeight:'100vh', background:bg, transition:'background 0.3s' }}>

      <style>{`
        @media(max-width:767px){
          .fp-sb-crpar{transform:translateX(-100%);}
          .fp-sb-crpar.open{transform:translateX(0)!important;}
          .fp-ov-crpar{display:block!important;}
          .fp-mn-crpar{margin-left:0!important;padding-left:1rem!important;padding-right:1rem!important;padding-top:4.5rem!important;}
          .fp-hm-crpar{display:block!important;}
          .fp-desk-crpar{display:none!important;}
        }
        @media(min-width:768px){
          .fp-sb-crpar{transform:translateX(0)!important;}
          .fp-ov-crpar{display:none!important;}
          .fp-mn-crpar{margin-left:200px!important;}
          .fp-hm-crpar{display:none!important;}
        }
        .fp-sb-crpar{
          width:200px;min-height:calc(100vh - 64px);position:fixed;top:64px;left:0;
          padding:1.5rem 0.75rem;display:flex;flex-direction:column;gap:4px;
          z-index:160;overflow-y:auto;transition:transform 0.25s ease;
        }
        .fp-ov-crpar{position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:155;display:none;}
        .fp-mn-crpar{flex:1;margin-left:200px;padding:2rem;min-width:0;transition:margin 0.25s;}
        .fp-hm-crpar{display:none;background:transparent;border:none;color:white;font-size:1.4rem;cursor:pointer;padding:4px 8px;}
`}</style>

      {/* Navbar */}
      <div style={{ position:'fixed', top:0, left:0, right:0, height:'64px', background:navBg, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 1.25rem', zIndex:100 }}>
        <span style={{ color:'white', fontWeight:800, fontSize:'1.1rem' }}>⚽ FixtureAR</span>
        <button onClick={() => navigate('/mis-partidos')} style={{ background:'transparent', border:'1px solid rgba(255,255,255,0.25)', color:'white', padding:'8px 14px', borderRadius:'8px', cursor:'pointer', fontSize:'0.85rem' }}>← Mis Partidos</button>
      </div>

      <div style={{ display:'flex', paddingTop:'64px' }}>

        {/* Sidebar */}
        <div style={{ width:'200px', minHeight:'calc(100vh - 64px)', background:sidebarBg, position:'fixed', top:'64px', left:0, padding:'1.5rem 0.75rem', display:'flex', flexDirection:'column', gap:'4px' }}>
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', marginBottom:'1.25rem', paddingBottom:'1rem', borderBottom:'1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ width:'64px', height:'64px', borderRadius:'50%', overflow:'hidden', marginBottom:'0.5rem', border:'2px solid rgba(0,229,160,0.5)', background:'#1a3a52', display:'flex', alignItems:'center', justifyContent:'center' }}>
              {user?.photoURL ? <img src={user.photoURL} alt="perfil" style={{ width:'100%', height:'100%', objectFit:'cover' }}/> : <span style={{ fontSize:'1.8rem' }}>👤</span>}
            </div>
            <span style={{ color:'rgba(255,255,255,0.85)', fontSize:'0.8rem', fontWeight:600, textAlign:'center' }}>{user?.displayName || 'Usuario'}</span>
            <span style={{ color:'rgba(255,255,255,0.4)', fontSize:'0.7rem', marginTop:'2px', textTransform:'uppercase' }}>{rol === 'manager' ? 'Manager' : 'Jugador'}</span>
          </div>
          {menuItems.map((item, i) => {
            const isActive = window.location.pathname === item.path;
            return (
              <div key={i} onClick={() => navigate(item.path)}
                style={{ display:'flex', alignItems:'center', gap:'8px', padding:'9px 12px', borderRadius:'8px', color:isActive?'#00e5a0':'rgba(255,255,255,0.7)', cursor:'pointer', fontSize:'0.8rem', fontWeight:isActive?700:400, background:isActive?'rgba(0,229,160,0.15)':'transparent', textTransform:'uppercase', letterSpacing:'0.04em', transition:'background 0.15s' }}>
                <span style={{ fontSize:'0.9rem' }}>{item.icon}</span>{item.label}
              </div>
            );
          })}
        </div>

        {/* Contenido */}
        <main style={{ flex:1, marginLeft:'200px', padding:'2rem', minWidth:0 }}>

          <div style={{ marginBottom:'1.5rem' }}>
            <h1 style={{ fontWeight:800, fontSize:'1.8rem', color:text, marginBottom:'4px' }}>⚡ Crear Partido Rápido</h1>
            <p style={{ color:subtext, fontSize:'0.9rem' }}>Un encuentro informal sin necesidad de crear un torneo</p>
          </div>

          {/* Indicador de progreso */}
          <div style={{ marginBottom:'1.5rem', display:'flex', alignItems:'center', gap:'10px' }}>
            {['Título','Fecha','Hora','Sede'].map((label, i) => {
              const campos = ['titulo','fecha','hora','sede'];
              const ok = !validarForm(form)[campos[i]];
              return (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:'5px', padding:'5px 10px', borderRadius:'20px', background: ok ? 'rgba(0,229,160,0.1)' : (darkMode?'#1a1a2e':'#f8faf9'), border:`1px solid ${ok?'rgba(0,229,160,0.3)':border}`, fontSize:'0.72rem', fontWeight:600, color: ok?'#00e5a0':subtext, transition:'all 0.2s' }}>
                  {ok ? '✓' : '○'} {label}
                </div>
              );
            })}
            <span style={{ fontSize:'0.72rem', color:subtext, marginLeft:'auto' }}>{camposOk}/4 obligatorios</span>
          </div>

          <div style={{ background:card, borderRadius:'16px', border:`1px solid ${border}`, overflow:'hidden' }}>

            {/* Sección 1 */}
            <div style={{ padding:'1.25rem 1.75rem', borderBottom:`1px solid ${border}`, fontWeight:700, fontSize:'1rem', color:text }}>
              📋 Información del partido
            </div>
            <div style={{ padding:'1.75rem', display:'flex', flexDirection:'column', gap:'1rem' }}>

              {errores.global && (
                <div style={{ background:'rgba(229,57,53,0.08)', border:'1px solid rgba(229,57,53,0.3)', color:'#c62828', padding:'10px 14px', borderRadius:'8px', fontSize:'0.85rem' }}>
                  ⚠️ {errores.global}
                </div>
              )}

              {/* Título */}
              <div>
                <label style={labelStyle}>Título del partido *</label>
                <input style={inputBase('titulo', form.titulo)} placeholder="Ej: Clásico del martes, Picado en el club..."
                  value={form.titulo} onChange={e => setForm({...form, titulo:e.target.value})}
                  onBlur={() => handleBlur('titulo')}/>
                <FieldMsg campo="titulo" val={form.titulo}/>
              </div>

              {/* Deporte */}
              <div>
                <label style={labelStyle}>Deporte</label>
                <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
                  {DEPORTES.map(d => {
                    const disponible = esDisponible(d);
                    const sel = form.deporte === d;
                    return (
                      <button key={d} onClick={() => handleDeporte(d)}
                        style={{ padding:'8px 16px', borderRadius:'8px', fontSize:'0.82rem', fontWeight:600, cursor:'pointer', position:'relative',
                          border: sel ? '2px solid #00e5a0' : `1.5px solid ${border}`,
                          background: sel ? 'rgba(0,229,160,0.08)' : disponible ? card : (darkMode?'#1a1a2e':'#f8faf9'),
                          color: sel ? '#0d7a5f' : disponible ? subtext : '#c8d4cf',
                          opacity: disponible ? 1 : 0.7 }}>
                        {d}
                        {!disponible && <span style={{ position:'absolute', top:'-6px', right:'-6px', background:'#f59e0b', color:'white', fontSize:'0.55rem', fontWeight:800, padding:'1px 4px', borderRadius:'6px', lineHeight:1.4 }}>PRONTO</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fecha y hora */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                <div>
                  <label style={labelStyle}>Fecha *</label>
                  <input style={inputBase('fecha', form.fecha)} type="date" value={form.fecha}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setForm({...form, fecha:e.target.value})}
                    onBlur={() => handleBlur('fecha')}/>
                  <FieldMsg campo="fecha" val={form.fecha}/>
                </div>
                <div>
                  <label style={labelStyle}>Horario *</label>
                  <input style={inputBase('hora', form.hora)} type="time" value={form.hora}
                    onChange={e => setForm({...form, hora:e.target.value})}
                    onBlur={() => handleBlur('hora')}/>
                  <FieldMsg campo="hora" val={form.hora}/>
                </div>
              </div>

              {/* Sede */}
              <div>
                <label style={labelStyle}>Sede / Lugar *</label>
                <input style={inputBase('sede', form.sede)} placeholder="Ej: Cancha de Sportivo, Club Municipal..."
                  value={form.sede} onChange={e => setForm({...form, sede:e.target.value})}
                  onBlur={() => handleBlur('sede')}/>
                <FieldMsg campo="sede" val={form.sede}/>
              </div>

              {/* Titulares y suplentes */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                <div>
                  <label style={labelStyle}>
                    Titulares por equipo
                    <span style={{ marginLeft:'6px', background:'rgba(0,229,160,0.12)', color:'#00a870', padding:'1px 6px', borderRadius:'6px', fontSize:'0.68rem', fontWeight:800 }}>{form.deporte}</span>
                  </label>
                  <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
                    {cfg.titulares.map(n => (
                      <button key={n} onClick={() => setForm({...form, titulares:n})}
                        style={{ width:'44px', height:'44px', borderRadius:'8px', fontSize:'0.95rem', fontWeight:800, cursor:'pointer',
                          border:form.titulares===n?'2px solid #00e5a0':`1.5px solid ${border}`,
                          background:form.titulares===n?'rgba(0,229,160,0.08)':card,
                          color:form.titulares===n?'#0d7a5f':subtext }}>{n}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label style={labelStyle}>Suplentes por equipo</label>
                  <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
                    {cfg.suplentes.map(n => (
                      <button key={n} onClick={() => setForm({...form, suplentes:n})}
                        style={{ width:'44px', height:'44px', borderRadius:'8px', fontSize:'0.95rem', fontWeight:800, cursor:'pointer',
                          border:form.suplentes===n?'2px solid #3b82f6':`1.5px solid ${border}`,
                          background:form.suplentes===n?'rgba(59,130,246,0.08)':card,
                          color:form.suplentes===n?'#1d4ed8':subtext }}>{n}</button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Resumen */}
              <div style={{ background:'rgba(0,229,160,0.06)', border:'1px solid rgba(0,229,160,0.2)', borderRadius:'10px', padding:'10px 14px', display:'flex', gap:'20px', flexWrap:'wrap' }}>
                <span style={{ fontSize:'0.85rem', color:text }}>⚽ <strong>{form.titulares}</strong> titulares × 2 = <strong>{form.titulares*2}</strong> jugadores</span>
                <span style={{ fontSize:'0.85rem', color:subtext }}>🔄 <strong>{form.suplentes}</strong> suplentes × 2 = <strong>{form.suplentes*2}</strong></span>
                <span style={{ fontSize:'0.85rem', color:text, fontWeight:700 }}>Total: <strong>{(form.titulares+form.suplentes)*2}</strong> personas</span>
              </div>
            </div>

            {/* Sección 2: Equipos opcionales */}
            <div style={{ padding:'1.25rem 1.75rem', borderTop:`1px solid ${border}`, borderBottom:`1px solid ${border}`, fontWeight:700, fontSize:'1rem', color:text, display:'flex', alignItems:'center', gap:'8px' }}>
              👥 Equipos <span style={{ fontSize:'0.72rem', fontWeight:400, color:subtext }}>(opcional)</span>
            </div>
            <div style={{ padding:'1.75rem', display:'grid', gridTemplateColumns:'1fr auto 1fr', gap:'1rem', alignItems:'start' }}>
              <div>
                <label style={labelStyle}>Equipo local</label>
                <div style={{display:'flex',gap:8,marginBottom:4}}>
                  <input style={{...inputBase('equipoLocal', form.equipoLocal),flex:1}} placeholder="Ej: Los Guerreros"
                    value={form.equipoLocal} onChange={e => setForm({...form, equipoLocal:e.target.value})}
                    onBlur={() => handleBlur('equipoLocal')}/>
                  <button type="button" onClick={()=>setForm({...form,showPickerA:!form.showPickerA})}
                    style={{flexShrink:0,padding:'0 12px',borderRadius:9,border:`1.5px solid ${darkMode?'#2a2a3d':'#e8f0ec'}`,background:'transparent',cursor:'pointer',fontSize:'.8rem',color:'#00e5a0',fontWeight:700,whiteSpace:'nowrap'}}>
                    🌍 Mundial
                  </button>
                </div>
                {form.showPickerA && (
                  <div style={{background:darkMode?'#0d0d1a':'white',border:`1px solid ${darkMode?'#2a2a3d':'#e8f0ec'}`,borderRadius:10,marginBottom:8,maxHeight:220,overflowY:'auto'}}>
                    <input placeholder="Buscar selección..." value={form.searchA||''} onChange={e=>setForm({...form,searchA:e.target.value})}
                      style={{width:'100%',padding:'8px 12px',border:'none',borderBottom:`1px solid ${darkMode?'#2a2a3d':'#e8f0ec'}`,background:'transparent',color:darkMode?'#f0f0ff':'#0d1f18',fontSize:'14px',outline:'none',boxSizing:'border-box'}}/>
                    {EQUIPOS_MUNDIAL.filter(eq=>!form.searchA||eq.nombre.toLowerCase().includes((form.searchA||'').toLowerCase())).map(eq=>(
                      <div key={eq.codigo} onClick={()=>setForm({...form,equipoLocal:eq.nombre,equipoLocalMundial:eq.codigo,showPickerA:false,searchA:''})}
                        style={{display:'flex',alignItems:'center',gap:10,padding:'9px 14px',cursor:'pointer',background:form.equipoLocalMundial===eq.codigo?'rgba(0,229,160,.1)':'transparent',borderBottom:`1px solid ${darkMode?'rgba(255,255,255,.05)':'#f5f5f5'}`}}>
                        <span style={{fontSize:'1.1rem'}}>{eq.bandera}</span>
                        <span style={{color:darkMode?'#f0f0ff':'#0d1f18',fontSize:'.85rem',fontWeight:600}}>{eq.nombre}</span>
                        <span style={{color:'#94a39b',fontSize:'.7rem',marginLeft:'auto'}}>G-{eq.grupo}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ textAlign:'center', fontWeight:800, color:subtext, paddingTop:'28px' }}>vs</div>
              <div>
                <label style={labelStyle}>Equipo visitante</label>
                <div style={{display:'flex',gap:8,marginBottom:4}}>
                  <input style={{...inputBase('equipoVisitante', form.equipoVisitante),flex:1}} placeholder="Ej: Los Cracks"
                    value={form.equipoVisitante} onChange={e => setForm({...form, equipoVisitante:e.target.value})}
                    onBlur={() => handleBlur('equipoVisitante')}/>
                  <button type="button" onClick={()=>setForm({...form,showPickerB:!form.showPickerB})}
                    style={{flexShrink:0,padding:'0 12px',borderRadius:9,border:`1.5px solid ${darkMode?'#2a2a3d':'#e8f0ec'}`,background:'transparent',cursor:'pointer',fontSize:'.8rem',color:'#00e5a0',fontWeight:700,whiteSpace:'nowrap'}}>
                    🌍 Mundial
                  </button>
                </div>
                {form.showPickerB && (
                  <div style={{background:darkMode?'#0d0d1a':'white',border:`1px solid ${darkMode?'#2a2a3d':'#e8f0ec'}`,borderRadius:10,marginBottom:8,maxHeight:220,overflowY:'auto'}}>
                    <input placeholder="Buscar selección..." value={form.searchB||''} onChange={e=>setForm({...form,searchB:e.target.value})}
                      style={{width:'100%',padding:'8px 12px',border:'none',borderBottom:`1px solid ${darkMode?'#2a2a3d':'#e8f0ec'}`,background:'transparent',color:darkMode?'#f0f0ff':'#0d1f18',fontSize:'14px',outline:'none',boxSizing:'border-box'}}/>
                    {EQUIPOS_MUNDIAL.filter(eq=>!form.searchB||eq.nombre.toLowerCase().includes((form.searchB||'').toLowerCase())).map(eq=>(
                      <div key={eq.codigo} onClick={()=>setForm({...form,equipoVisitante:eq.nombre,equipoVisitanteMundial:eq.codigo,showPickerB:false,searchB:''})}
                        style={{display:'flex',alignItems:'center',gap:10,padding:'9px 14px',cursor:'pointer',background:form.equipoVisitanteMundial===eq.codigo?'rgba(0,229,160,.1)':'transparent',borderBottom:`1px solid ${darkMode?'rgba(255,255,255,.05)':'#f5f5f5'}`}}>
                        <span style={{fontSize:'1.1rem'}}>{eq.bandera}</span>
                        <span style={{color:darkMode?'#f0f0ff':'#0d1f18',fontSize:'.85rem',fontWeight:600}}>{eq.nombre}</span>
                        <span style={{color:'#94a39b',fontSize:'.7rem',marginLeft:'auto'}}>G-{eq.grupo}</span>
                      </div>
                    ))}
                  </div>
                )}
                <FieldMsg campo="equipoVisitante" val={form.equipoVisitante}/>
              </div>
            </div>

            {/* Sección 3: Descripción */}
            <div style={{ padding:'0 1.75rem 1.75rem' }}>
              <label style={labelStyle}>Descripción / Notas <span style={{ fontWeight:400, textTransform:'none', letterSpacing:0 }}>(opcional)</span></label>
              <textarea placeholder="Ej: Traer pechera, botines con tapones cortos, agua..." rows={3}
                value={form.descripcion} onChange={e => setForm({...form, descripcion:e.target.value})}
                style={{ ...inputBase('descripcion', null), resize:'vertical', minHeight:'80px' }}/>
              {form.descripcion.length > 0 && (
                <div style={{ fontSize:'0.72rem', color:subtext, marginTop:'3px', textAlign:'right' }}>{form.descripcion.length} caracteres</div>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding:'1.25rem 1.75rem', borderTop:`1px solid ${border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ fontSize:'0.78rem', color: camposOk===4?'#00e5a0':subtext, fontWeight:600 }}>
                {camposOk === 4 ? '✅ Todo listo para crear' : `⚠ Faltan ${4-camposOk} campos obligatorios`}
              </span>
              <div style={{ display:'flex', gap:'12px' }}>
                <button onClick={() => navigate('/mis-partidos')} style={{ padding:'11px 22px', border:`1.5px solid ${border}`, background:'transparent', color:subtext, borderRadius:'10px', fontWeight:700, cursor:'pointer' }}>Cancelar</button>
                <button onClick={guardar} disabled={cargando}
                  style={{ padding:'11px 26px', background:cargando?'#94a39b':'#00e5a0', border:'none', borderRadius:'10px', fontWeight:800, cursor:cargando?'not-allowed':'pointer', color:'#0d2233', fontSize:'0.95rem' }}>
                  {cargando ? '⏳ Guardando...' : '⚡ Crear Partido'}
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {modalDeporte && <ModalProximamente deporte={modalDeporte} onClose={() => setModalDeporte(null)} />}
    </div>
  );
}