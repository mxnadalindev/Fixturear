import React, { useState, useEffect } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import { useDarkMode } from '../ThemeContext';

// ── Validaciones ──────────────────────────────────────────────
function validarPaso1(form) {
  const e = {};
  if (!form.nombre.trim())        e.nombre      = 'El nombre del torneo es obligatorio.';
  else if (form.nombre.trim().length < 3) e.nombre = 'Mínimo 3 caracteres.';
  if (!form.fechaInicio)          e.fechaInicio  = 'La fecha de inicio es obligatoria.';
  else {
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    if (new Date(form.fechaInicio) < hoy) e.fechaInicio = 'La fecha no puede ser en el pasado.';
  }
  if (!form.sede.trim())          e.sede         = 'La sede es obligatoria.';
  else if (form.sede.trim().length < 4) e.sede   = 'Ingresá una sede válida.';
  return e;
}

function validarPaso2(equipos) {
  const e = {};
  const nombres = equipos.map(eq => eq.trim().toLowerCase());
  equipos.forEach((eq, i) => {
    if (!eq.trim())                     e[`equipo_${i}`] = 'Nombre obligatorio.';
    else if (eq.trim().length < 2)      e[`equipo_${i}`] = 'Mínimo 2 caracteres.';
    else if (nombres.filter(n => n === eq.trim().toLowerCase()).length > 1)
      e[`equipo_${i}`] = 'Nombre duplicado.';
  });
  return e;
}

export default function CrearTorneoPage({ user }) {
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();
  const bg      = darkMode ? '#0d0d1a' : '#f8faf9';
  const card    = darkMode ? '#13131f' : 'white';
  const border  = darkMode ? '#2a2a3d' : '#e8f0ec';
  const text    = darkMode ? '#f0f0ff' : '#0d1f18';
  const subtext = darkMode ? '#6b6b8a' : '#94a39b';

  const [paso,      setPaso]      = useState(1);
  const [form,      setForm]      = useState({
    nombre:'', deporte:'Fútbol 5', modalidad:'Todos contra todos',
    cantEquipos:4, fechaInicio:'', sede:'', frecuencia:'Cada 7 días'
  });
  const [equipos,   setEquipos]   = useState(Array(4).fill(''));
  const [errores,   setErrores]   = useState({});
  const [touched,   setTouched]   = useState({});
  const [touchedEq, setTouchedEq] = useState({});
  const [cargando,  setCargando]  = useState(false);
  const [exito,     setExito]     = useState(false);
  const [linkTorneo,setLinkTorneo]= useState('');

  // Validar paso 1 en tiempo real
  useEffect(() => {
    if (Object.keys(touched).length === 0) return;
    const errs = validarPaso1(form);
    const visibles = {};
    Object.keys(touched).forEach(k => { visibles[k] = errs[k]; });
    setErrores(visibles);
  }, [form, touched]);

  const handle = e => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (name === 'cantEquipos') {
      setEquipos(Array(parseInt(value)).fill(''));
      setTouchedEq({});
    }
  };

  const handleBlur = campo => setTouched(prev => ({ ...prev, [campo]: true }));

  const handleEquipoChange = (i, val) => {
    const c = [...equipos]; c[i] = val; setEquipos(c);
  };
  const handleEquipoBlur = i => setTouchedEq(prev => ({ ...prev, [i]: true }));

  // Validar equipos en tiempo real
  const erroresEq = validarPaso2(equipos);

  const irPaso2 = () => {
    setTouched({ nombre:true, fechaInicio:true, sede:true });
    const errs = validarPaso1(form);
    setErrores(errs);
    if (Object.keys(errs).length === 0) setPaso(2);
  };

  const guardar = async () => {
    // Marcar todos los equipos como tocados
    const allTouched = {};
    equipos.forEach((_, i) => { allTouched[i] = true; });
    setTouchedEq(allTouched);
    if (Object.keys(erroresEq).length > 0) return;
    setCargando(true);
    try {
      const rounds = generarFixture(equipos);
      const roundsParaFirestore = rounds.map(ronda => ({ partidos: ronda }));
      const docRef = await addDoc(collection(db, 'torneos'), {
        ...form, equipos, rounds: roundsParaFirestore,
        uid: user.uid, estado: 'Activo', creadoEn: new Date()
      });
      setLinkTorneo(`${window.location.origin}/torneo/${docRef.id}`);
      setExito(true);
    } catch (err) {
      setErrores({ global: 'Hubo un error al guardar. Intentá de nuevo.' });
      console.error(err);
    }
    setCargando(false);
  };

  function generarFixture(eqs) {
    const rounds = []; let ronda = [...eqs];
    while (ronda.length > 1) {
      const partidos = [];
      for (let i = 0; i < ronda.length; i += 2)
        if (ronda[i+1]) partidos.push({ local:ronda[i], visita:ronda[i+1], golLocal:null, golVisita:null });
      rounds.push(partidos);
      ronda = partidos.map(p => p.local);
    }
    return rounds;
  }

  const inputBase = (campo, val) => ({
    width:'100%', padding:'12px 14px', borderRadius:'10px',
    border:`1.5px solid ${errores[campo] ? '#ef4444' : touched[campo] && !errores[campo] && val ? '#00e5a0' : border}`,
    fontSize:'0.95rem', fontFamily:'sans-serif', outline:'none',
    boxSizing:'border-box', background: darkMode ? '#1a1a2e' : 'white',
    color: text, transition:'border-color 0.2s',
  });

  const inputEqBase = (i) => ({
    ...inputBase('', equipos[i]),
    border:`1.5px solid ${erroresEq[`equipo_${i}`] && touchedEq[i] ? '#ef4444' : touchedEq[i] && !erroresEq[`equipo_${i}`] ? '#00e5a0' : border}`,
    marginBottom:0,
  });

  const labelStyle = {
    fontSize:'0.8rem', fontWeight:600, textTransform:'uppercase',
    color:subtext, display:'block', marginBottom:'6px',
  };

  // Progreso paso 1
  const campo1 = ['nombre','fechaInicio','sede'];
  const completosPaso1 = campo1.filter(c => !validarPaso1(form)[c]).length;

  // Progreso paso 2
  const completosEq = equipos.filter((eq,i) => !erroresEq[`equipo_${i}`] && eq.trim()).length;

  if (exito) return (
    <div style={{ minHeight:'100vh', background:bg, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ background:card, borderRadius:'24px', padding:'3rem', maxWidth:'480px', width:'100%', textAlign:'center', boxShadow:'0 8px 40px rgba(0,0,0,0.15)', border:`1px solid ${border}` }}>
        <div style={{ width:'80px', height:'80px', borderRadius:'50%', background:'rgba(0,229,160,0.15)', border:'3px solid #00e5a0', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.2rem', margin:'0 auto 1.5rem' }}>🏆</div>
        <h2 style={{ fontWeight:800, fontSize:'1.5rem', marginBottom:'8px', color:text }}>¡Torneo creado con éxito!</h2>
        <p style={{ color:subtext, fontSize:'0.9rem', marginBottom:'6px' }}>
          <strong style={{ color:text }}>{form.nombre}</strong> · {form.deporte} · {equipos.length} equipos
        </p>
        <p style={{ color:subtext, fontSize:'0.85rem', marginBottom:'1.25rem' }}>📅 {form.fechaInicio} · 📍 {form.sede}</p>
        <div style={{ background:darkMode?'#1a1a2e':'#f8faf9', border:'1px dashed #4caf87', borderRadius:'10px', padding:'12px 16px', fontSize:'0.82rem', color:'#2d7a5f', fontFamily:'monospace', marginBottom:'1.5rem', wordBreak:'break-all' }}>
          {linkTorneo}
        </div>
        <div style={{ display:'flex', gap:'12px', justifyContent:'center' }}>
          <button onClick={() => navigate('/mis-torneos')} style={{ padding:'12px 24px', border:'2px solid #4caf87', background:'transparent', color:'#4caf87', borderRadius:'10px', fontWeight:700, cursor:'pointer' }}>Ver Mis Torneos</button>
          <button onClick={() => { setExito(false); setPaso(1); setForm({ nombre:'', deporte:'Fútbol 5', modalidad:'Todos contra todos', cantEquipos:4, fechaInicio:'', sede:'', frecuencia:'Cada 7 días' }); setEquipos(Array(4).fill('')); setErrores({}); setTouched({}); }}
            style={{ padding:'12px 24px', background:'#00e5a0', border:'none', borderRadius:'10px', fontWeight:700, cursor:'pointer', color:'#0d2233' }}>Crear otro</button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:bg, paddingTop:'64px', transition:'background 0.3s' }}>
      <div style={{ position:'fixed', top:0, left:0, right:0, height:'64px', background:darkMode?'rgba(13,13,26,0.97)':'rgba(13,34,51,0.95)', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 2rem', zIndex:100 }}>
        <span style={{ color:'white', fontWeight:800, fontSize:'1.2rem' }}>⚽ FixtureAR</span>
        <button onClick={() => navigate('/mis-torneos')} style={{ background:'transparent', border:'1px solid rgba(255,255,255,0.3)', color:'white', padding:'8px 16px', borderRadius:'8px', cursor:'pointer', fontSize:'0.85rem' }}>← Mis Torneos</button>
      </div>

      <div style={{ maxWidth:'700px', margin:'0 auto', padding:'2rem' }}>
        <div style={{ marginBottom:'1.5rem' }}>
          <h1 style={{ fontWeight:800, fontSize:'1.8rem', marginBottom:'4px', color:text }}>Crear Torneo</h1>
          <p style={{ color:subtext, fontSize:'0.9rem' }}>Paso {paso} de 2 — {paso===1 ? 'Datos generales' : 'Equipos participantes'}</p>
        </div>

        {/* Progreso */}
        <div style={{ marginBottom:'2rem' }}>
          <div style={{ display:'flex', gap:'8px', marginBottom:'8px' }}>
            {[1,2].map(s => (
              <div key={s} style={{ flex:1, height:'5px', borderRadius:'3px', background: s<paso ? '#00e5a0' : s===paso ? '#3b82f6' : border, transition:'background 0.3s', overflow:'hidden', position:'relative' }}>
                {s === paso && (
                  <div style={{ position:'absolute', top:0, left:0, height:'100%', background:'#00e5a0', borderRadius:'3px', transition:'width 0.4s',
                    width: paso===1 ? `${(completosPaso1/3)*100}%` : `${(completosEq/equipos.length)*100}%` }}/>
                )}
              </div>
            ))}
          </div>
          <div style={{ display:'flex', gap:'8px' }}>
            {['📋 Datos', '👥 Equipos'].map((label, i) => (
              <div key={i} style={{ flex:1, fontSize:'0.72rem', fontWeight:600, color: i+1 <= paso ? (i+1 < paso ? '#00e5a0' : text) : subtext, textTransform:'uppercase', letterSpacing:'0.04em' }}>
                {i+1 < paso ? '✓ ' : ''}{label}
              </div>
            ))}
          </div>
        </div>

        <div style={{ background:card, borderRadius:'16px', border:`1px solid ${border}`, overflow:'hidden' }}>
          <div style={{ padding:'1.5rem 2rem', borderBottom:`1px solid ${border}`, fontWeight:700, fontSize:'1.1rem', color:text }}>
            {paso===1 ? '📋 Datos del torneo' : '👥 Equipos participantes'}
          </div>
          <div style={{ padding:'2rem' }}>

            {errores.global && (
              <div style={{ background:'rgba(229,57,53,0.08)', border:'1px solid rgba(229,57,53,0.3)', color:'#c62828', padding:'10px 14px', borderRadius:'8px', fontSize:'0.85rem', marginBottom:'1rem' }}>
                ⚠️ {errores.global}
              </div>
            )}

            {paso===1 && (
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>

                {/* Nombre */}
                <div style={{ gridColumn:'span 2' }}>
                  <label style={labelStyle}>Nombre del torneo *</label>
                  <input style={inputBase('nombre', form.nombre)} name="nombre"
                    placeholder="Ej: Fútbol 5 Primavera 2025"
                    value={form.nombre} onChange={handle} onBlur={() => handleBlur('nombre')}/>
                  {errores.nombre
                    ? <div style={{ color:'#ef4444', fontSize:'0.78rem', marginTop:'4px' }}>⚠ {errores.nombre}</div>
                    : touched.nombre && form.nombre && <div style={{ color:'#00e5a0', fontSize:'0.78rem', marginTop:'4px' }}>✓ OK</div>}
                </div>

                {/* Deporte */}
                <div>
                  <label style={labelStyle}>Deporte</label>
                  <select style={inputBase('deporte', form.deporte)} name="deporte" value={form.deporte} onChange={handle}>
                    {['Fútbol 5','Fútbol 11','Vóley','Básquet','Tenis','Pádel'].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>

                {/* Modalidad */}
                <div>
                  <label style={labelStyle}>Modalidad</label>
                  <select style={inputBase('modalidad', form.modalidad)} name="modalidad" value={form.modalidad} onChange={handle}>
                    <option>Todos contra todos</option>
                    <option>Eliminación directa</option>
                  </select>
                </div>

                {/* Cantidad equipos */}
                <div>
                  <label style={labelStyle}>Cantidad de equipos</label>
                  <select style={inputBase('cantEquipos', form.cantEquipos)} name="cantEquipos" value={form.cantEquipos} onChange={handle}>
                    {[2,4,6,8,10,12,14,16,18,20,24,28,32,36].map(n => <option key={n} value={n}>{n} equipos</option>)}
                  </select>
                </div>

                {/* Fecha */}
                <div>
                  <label style={labelStyle}>Fecha de inicio *</label>
                  <input style={inputBase('fechaInicio', form.fechaInicio)} name="fechaInicio"
                    type="date" value={form.fechaInicio} onChange={handle} onBlur={() => handleBlur('fechaInicio')}
                    min={new Date().toISOString().split('T')[0]}/>
                  {errores.fechaInicio
                    ? <div style={{ color:'#ef4444', fontSize:'0.78rem', marginTop:'4px' }}>⚠ {errores.fechaInicio}</div>
                    : touched.fechaInicio && form.fechaInicio && <div style={{ color:'#00e5a0', fontSize:'0.78rem', marginTop:'4px' }}>✓ OK</div>}
                </div>

                {/* Sede */}
                <div style={{ gridColumn:'span 2' }}>
                  <label style={labelStyle}>Sede principal *</label>
                  <input style={inputBase('sede', form.sede)} name="sede"
                    placeholder="Ej: Club Municipal Nº15, Cancha Sportivo..."
                    value={form.sede} onChange={handle} onBlur={() => handleBlur('sede')}/>
                  {errores.sede
                    ? <div style={{ color:'#ef4444', fontSize:'0.78rem', marginTop:'4px' }}>⚠ {errores.sede}</div>
                    : touched.sede && form.sede && <div style={{ color:'#00e5a0', fontSize:'0.78rem', marginTop:'4px' }}>✓ OK</div>}
                </div>
              </div>
            )}

            {paso===2 && (
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'4px' }}>
                  <p style={{ color:subtext, fontSize:'0.9rem' }}>Ingresá el nombre de cada equipo:</p>
                  <span style={{ fontSize:'0.78rem', fontWeight:700, color: completosEq===equipos.length?'#00e5a0':'#94a39b' }}>
                    {completosEq}/{equipos.length} completados
                  </span>
                </div>
                {equipos.map((eq, i) => (
                  <div key={i}>
                    <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                      <div style={{ width:'28px', height:'28px', borderRadius:'50%', background: touchedEq[i] && !erroresEq[`equipo_${i}`] && eq.trim() ? '#00e5a0' : '#4caf87', color:'white', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.75rem', fontWeight:700, flexShrink:0, transition:'background 0.2s' }}>
                        {touchedEq[i] && !erroresEq[`equipo_${i}`] && eq.trim() ? '✓' : i+1}
                      </div>
                      <input style={inputEqBase(i)}
                        placeholder={`Nombre del equipo ${i+1}`}
                        value={eq}
                        onChange={e => handleEquipoChange(i, e.target.value)}
                        onBlur={() => handleEquipoBlur(i)}/>
                    </div>
                    {touchedEq[i] && erroresEq[`equipo_${i}`] && (
                      <div style={{ color:'#ef4444', fontSize:'0.75rem', marginTop:'3px', marginLeft:'38px' }}>⚠ {erroresEq[`equipo_${i}`]}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ padding:'1.25rem 2rem', borderTop:`1px solid ${border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <div style={{ fontSize:'0.78rem', color:subtext }}>
              {paso===1 ? `${completosPaso1}/3 campos completos` : `${completosEq}/${equipos.length} equipos listos`}
            </div>
            <div style={{ display:'flex', gap:'12px' }}>
              {paso>1 && <button onClick={() => setPaso(1)} style={{ padding:'10px 24px', border:'2px solid #4caf87', background:'transparent', color:'#4caf87', borderRadius:'10px', fontWeight:700, cursor:'pointer' }}>← Volver</button>}
              <button onClick={paso===1 ? irPaso2 : guardar} disabled={cargando}
                style={{ padding:'10px 28px', background:cargando?'#94a39b':'#00e5a0', border:'none', borderRadius:'10px', fontWeight:700, cursor:cargando?'not-allowed':'pointer', color:'#0d2233', fontSize:'0.95rem' }}>
                {cargando ? '⏳ Guardando...' : paso===1 ? 'Siguiente →' : '🏆 Generar Torneo'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}