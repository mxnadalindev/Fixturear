import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, query, where, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import { useDarkMode } from '../ThemeContext';
import Layout from './Layout';
import { EQUIPOS_MUNDIAL } from './MundialData';

const POSICIONES = [
  { label: 'Arquero',            abrev: 'ARQ', color: '#f59e0b' },
  { label: 'Defensor Central',   abrev: 'DFC', color: '#3b82f6' },
  { label: 'Lateral Derecho',    abrev: 'LD',  color: '#3b82f6' },
  { label: 'Lateral Izquierdo',  abrev: 'LI',  color: '#3b82f6' },
  { label: 'Mediocampista',      abrev: 'MCD', color: '#8b5cf6' },
  { label: 'Volante Ofensivo',   abrev: 'VOL', color: '#8b5cf6' },
  { label: 'Extremo Derecho',    abrev: 'ED',  color: '#10b981' },
  { label: 'Extremo Izquierdo',  abrev: 'EI',  color: '#10b981' },
  { label: 'Delantero Centro',   abrev: 'DC',  color: '#ef4444' },
  { label: 'Segunda Punta',      abrev: 'SP',  color: '#ef4444' },
];

const ATRIBUTOS = [
  { key: 'vel', label: 'VEL', color: '#f59e0b' },
  { key: 'tir', label: 'TIR', color: '#ef4444' },
  { key: 'pas', label: 'PAS', color: '#3b82f6' },
  { key: 'reg', label: 'REG', color: '#8b5cf6' },
  { key: 'def', label: 'DEF', color: '#10b981' },
  { key: 'fis', label: 'FIS', color: '#f97316' },
];

const EMPTY_ATTRS = { vel: 70, tir: 70, pas: 70, reg: 70, def: 70, fis: 70 };

function calcMedia(attrs) {
  if (!attrs) return null;
  const vals = Object.values(attrs).map(Number).filter(v => !isNaN(v));
  if (!vals.length) return null;
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

function colorMedia(m) {
  if (!m) return '#94a39b';
  if (m >= 85) return '#00e5a0';
  if (m >= 75) return '#3b82f6';
  if (m >= 65) return '#f59e0b';
  return '#ef4444';
}

const getCategoria = (pos) => {
  if (pos === 'Arquero') return 'GK';
  if (['Defensor Central','Lateral Derecho','Lateral Izquierdo'].includes(pos)) return 'DEF';
  if (['Mediocampista','Mediocampista Defensivo','Volante Derecho','Volante Central','Volante Izquierdo','Volante Ofensivo'].includes(pos)) return 'MID';
  return 'FWD';
};

const FORMATIONS = {
  '4-3-3': { label: '4-3-3', desc: 'Clásico ofensivo', slots: [{ x:50,y:84,cat:'GK' },{ x:80,y:68,cat:'DEF' },{ x:62,y:66,cat:'DEF' },{ x:38,y:66,cat:'DEF' },{ x:20,y:68,cat:'DEF' },{ x:72,y:46,cat:'MID' },{ x:50,y:44,cat:'MID' },{ x:28,y:46,cat:'MID' },{ x:78,y:20,cat:'FWD' },{ x:50,y:12,cat:'FWD' },{ x:22,y:20,cat:'FWD' }] },
  '4-4-2': { label: '4-4-2', desc: 'Equilibrado', slots: [{ x:50,y:84,cat:'GK' },{ x:80,y:68,cat:'DEF' },{ x:62,y:66,cat:'DEF' },{ x:38,y:66,cat:'DEF' },{ x:20,y:68,cat:'DEF' },{ x:78,y:48,cat:'MID' },{ x:58,y:46,cat:'MID' },{ x:42,y:46,cat:'MID' },{ x:22,y:48,cat:'MID' },{ x:62,y:16,cat:'FWD' },{ x:38,y:16,cat:'FWD' }] },
  '4-2-3-1': { label: '4-2-3-1', desc: 'Control del medio', slots: [{ x:50,y:84,cat:'GK' },{ x:80,y:68,cat:'DEF' },{ x:62,y:66,cat:'DEF' },{ x:38,y:66,cat:'DEF' },{ x:20,y:68,cat:'DEF' },{ x:62,y:56,cat:'MID' },{ x:38,y:56,cat:'MID' },{ x:74,y:38,cat:'MID' },{ x:50,y:36,cat:'MID' },{ x:26,y:38,cat:'MID' },{ x:50,y:13,cat:'FWD' }] },
  '3-5-2': { label: '3-5-2', desc: 'Mediocampo amplio', slots: [{ x:50,y:84,cat:'GK' },{ x:68,y:68,cat:'DEF' },{ x:50,y:66,cat:'DEF' },{ x:32,y:68,cat:'DEF' },{ x:82,y:50,cat:'MID' },{ x:65,y:48,cat:'MID' },{ x:50,y:46,cat:'MID' },{ x:35,y:48,cat:'MID' },{ x:18,y:50,cat:'MID' },{ x:62,y:16,cat:'FWD' },{ x:38,y:16,cat:'FWD' }] },
  '3-4-3': { label: '3-4-3', desc: 'Ultra ofensivo', slots: [{ x:50,y:84,cat:'GK' },{ x:68,y:68,cat:'DEF' },{ x:50,y:66,cat:'DEF' },{ x:32,y:68,cat:'DEF' },{ x:78,y:50,cat:'MID' },{ x:58,y:48,cat:'MID' },{ x:42,y:48,cat:'MID' },{ x:22,y:50,cat:'MID' },{ x:76,y:20,cat:'FWD' },{ x:50,y:13,cat:'FWD' },{ x:24,y:20,cat:'FWD' }] },
  '5-3-2': { label: '5-3-2', desc: 'Defensivo sólido', slots: [{ x:50,y:84,cat:'GK' },{ x:86,y:64,cat:'DEF' },{ x:68,y:68,cat:'DEF' },{ x:50,y:66,cat:'DEF' },{ x:32,y:68,cat:'DEF' },{ x:14,y:64,cat:'DEF' },{ x:65,y:48,cat:'MID' },{ x:50,y:46,cat:'MID' },{ x:35,y:48,cat:'MID' },{ x:62,y:16,cat:'FWD' },{ x:38,y:16,cat:'FWD' }] },
};

function assignPlayersToSlots(titulares, formKey) {
  const formation = FORMATIONS[formKey];
  if (!formation || titulares.length === 0) return [];
  const cats = { GK:[], DEF:[], MID:[], FWD:[] };
  titulares.forEach(p => { cats[getCategoria(p.posicion)].push(p); });
  const pool = [...titulares];
  const usado = new Set();
  const take = (cat) => {
    const idx = cats[cat].findIndex(p => !usado.has(p.id));
    if (idx >= 0) { usado.add(cats[cat][idx].id); return cats[cat][idx]; }
    const fb = pool.find(p => !usado.has(p.id));
    if (fb) { usado.add(fb.id); return fb; }
    return null;
  };
  return formation.slots.map((slot, i) => ({ ...slot, slotIdx:i, player:take(slot.cat) })).filter(s => s.player !== null);
}

function CanchaFormacion({ titularesData, formacion }) {
  const W=300, H=450, pad=18;
  const fw=W-pad*2, fh=H-pad*2;
  const asignados = assignPlayersToSlots(titularesData, formacion);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width:'100%', maxWidth:'340px', display:'block', margin:'0 auto', borderRadius:'12px', boxShadow:'0 8px 32px rgba(0,0,0,0.3)' }}>
      <rect width={W} height={H} fill="#1e7a34" rx="10"/>
      {Array.from({length:8}).map((_,i)=><rect key={i} x={pad} y={pad+i*fh/8} width={fw} height={fh/8} fill={i%2===0?'#1e7a34':'#1a6e2e'}/>)}
      <rect x={pad} y={pad} width={fw} height={fh} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2"/>
      <line x1={pad} y1={H/2} x2={W-pad} y2={H/2} stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <circle cx={W/2} cy={H/2} r={40} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <circle cx={W/2} cy={H/2} r={3} fill="rgba(255,255,255,0.75)"/>
      <rect x={pad+fw*0.2} y={pad} width={fw*0.6} height={fh*0.16} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <rect x={pad+fw*0.33} y={pad} width={fw*0.34} height={fh*0.07} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <rect x={pad+fw*0.38} y={pad-10} width={fw*0.24} height={12} fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.85)" strokeWidth="2" rx="2"/>
      <circle cx={W/2} cy={pad+fh*0.12} r={3} fill="rgba(255,255,255,0.75)"/>
      <path d={`M ${pad+fw*0.2} ${pad+fh*0.16} A 40 40 0 0 0 ${pad+fw*0.8} ${pad+fh*0.16}`} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <rect x={pad+fw*0.2} y={pad+fh*0.84} width={fw*0.6} height={fh*0.16} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <rect x={pad+fw*0.33} y={pad+fh*0.93} width={fw*0.34} height={fh*0.07} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      <rect x={pad+fw*0.38} y={pad+fh} width={fw*0.24} height={12} fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.85)" strokeWidth="2" rx="2"/>
      <circle cx={W/2} cy={pad+fh*0.88} r={3} fill="rgba(255,255,255,0.75)"/>
      <path d={`M ${pad+fw*0.2} ${pad+fh*0.84} A 40 40 0 0 1 ${pad+fw*0.8} ${pad+fh*0.84}`} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="1.5"/>
      {asignados.map((slot,i)=>{
        const {player,x,y}=slot;
        const px=pad+(x/100)*fw, py=pad+(y/100)*fh;
        const color=POSICIONES.find(p=>p.label===player.posicion)?.color||'#64748b';
        const nombre=player.nombre.split(' ')[0].slice(0,9).toUpperCase();
        return <g key={i}><circle cx={px+1} cy={py+2} r={18} fill="rgba(0,0,0,0.3)"/><circle cx={px} cy={py} r={18} fill={color} stroke="white" strokeWidth="2.5"/><text x={px} y={py+1} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="900" fill="white" fontFamily="sans-serif">{player.dorsal}</text><rect x={px-24} y={py+20} width={48} height={14} fill="rgba(0,0,0,0.72)" rx="4"/><text x={px} y={py+27.5} textAnchor="middle" dominantBaseline="middle" fontSize="7.5" fontWeight="700" fill="white" fontFamily="sans-serif">{nombre}</text></g>;
      })}
      {titularesData.length===0&&<text x={W/2} y={H/2} textAnchor="middle" dominantBaseline="middle" fontSize="13" fill="rgba(255,255,255,0.4)" fontFamily="sans-serif">Seleccioná jugadores →</text>}
    </svg>
  );
}

const EMPTY_FORM = { nombre:'', posicion:POSICIONES[0].label, dorsal:'', ...EMPTY_ATTRS };
const MENU_ITEMS = [
  { icon:'🔍', label:'Explorar Torneo', path:'/explorar-torneo' },
  { icon:'➕', label:'Crear Torneo',    path:'/crear-torneo'    },
  { icon:'🏆', label:'Mis Torneos',     path:'/mis-torneos'     },
  { icon:'👟', label:'Plantel',         path:'/jugadores'       },
  { icon:'🔎', label:'Buscar Partido',  path:'/buscar-partido'  },
  { icon:'⚡', label:'Crear Partido',   path:'/crear-partido'   },
  { icon:'📅', label:'Mis Partidos',    path:'/mis-partidos'    },
  { icon:'📊', label:'Mis Estadísticas',path:'/mis-estadisticas'},
  { icon:'🔔', label:'Notificaciones',  path:'/notificaciones'  },
  { icon: '🌍', label: 'Mundial 2026', path: '/mundial' },
  { icon:'⚙️', label:'Configuración',   path:'/configuracion'   },
];

// ── Tab Mundial (acordeón por selección) ─────────────────────
function TabMundial({ equipos, jugadores, user, db, cargarJugadores, card, border, text, subtext, darkMode }) {
  const [abierto, setAbierto] = React.useState(null);
  const [busqueda, setBusqueda] = React.useState('');
  const [agregando, setAgregando] = React.useState({});

  const filtrados = busqueda.trim()
    ? equipos.filter(eq =>
        eq.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
        eq.grupo.toLowerCase().includes(busqueda.toLowerCase()) ||
        eq.continente?.toLowerCase().includes(busqueda.toLowerCase())
      )
    : equipos;

  const agregarJugador = async (j, eq) => {
    const key = `${eq.codigo}_${j.dorsal}`;
    setAgregando(prev => ({ ...prev, [key]: true }));
    try {
      const { addDoc, collection } = await import('firebase/firestore');
      await addDoc(collection(db, 'jugadores'), {
        nombre: j.nombre, posicion: j.posicion, dorsal: j.dorsal,
        uid: user.uid, atributos: j.atributos,
        deMundial: true, equipoMundial: eq.nombre, creadoEn: new Date()
      });
      await cargarJugadores();
    } catch(e) { console.error(e); }
    setAgregando(prev => ({ ...prev, [key]: false }));
  };

  const yaEsta = (j) => jugadores.some(jj => jj.nombre === j.nombre && jj.uid === user.uid);

  const inputSt = {
    width: '100%', padding: '10px 14px 10px 38px',
    borderRadius: 10, border: `1.5px solid ${border}`,
    background: card, color: text, fontSize: '16px',
    outline: 'none', fontFamily: 'sans-serif', boxSizing: 'border-box',
  };

  return (
    <div>
      {/* Buscador */}
      <div style={{ marginBottom: '1rem', position: 'relative' }}>
        <span style={{ position:'absolute', left:12, top:'50%', transform:'translateY(-50%)', color:subtext, fontSize:'1rem' }}>🔍</span>
        <input
          style={inputSt}
          placeholder="Buscar selección, grupo o continente..."
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
        />
      </div>

      <p style={{ color:subtext, fontSize:'0.8rem', marginBottom:'1rem' }}>
        {filtrados.length} selecciones · Tocá para ver los jugadores · ➕ para agregar al plantel
      </p>

      {/* Lista acordeón */}
      <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
        {filtrados.map(eq => {
          const open = abierto === eq.codigo;
          const importados = eq.jugadores.filter(j => yaEsta(j)).length;
          return (
            <div key={eq.codigo} style={{ background:card, borderRadius:12, border:`1px solid ${open?'rgba(0,229,160,.4)':border}`, overflow:'hidden', transition:'border-color .2s' }}>
              {/* Header del país — clickeable */}
              <button
                onClick={() => setAbierto(open ? null : eq.codigo)}
                style={{
                  width:'100%', display:'flex', alignItems:'center', gap:10,
                  padding:'11px 14px', background:'transparent', border:'none',
                  cursor:'pointer', textAlign:'left',
                }}
              >
                {/* Bandera real via CDN */}
                <img
                  src={`https://flagcdn.com/w40/${getFlagCode(eq.codigo)}.png`}
                  alt={eq.nombre}
                  onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='inline'; }}
                  style={{ width:32, height:21, objectFit:'cover', borderRadius:4, border:'1px solid rgba(0,0,0,.15)', flexShrink:0 }}
                />
                <span style={{ display:'none', fontSize:'1.2rem' }}>{eq.bandera}</span>

                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, color:text, fontSize:'0.88rem', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{eq.nombre}</div>
                  <div style={{ display:'flex', gap:8, marginTop:2 }}>
                    <span style={{ color:subtext, fontSize:'0.65rem', fontWeight:600 }}>Grupo {eq.grupo}</span>
                    {eq.continente && <span style={{ color:subtext, fontSize:'0.65rem' }}>· {eq.continente}</span>}
                  </div>
                </div>

                <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                  {importados > 0 && (
                    <span style={{ background:'rgba(0,229,160,.12)', color:'#00e5a0', padding:'2px 8px', borderRadius:20, fontSize:'0.65rem', fontWeight:700 }}>
                      {importados} en plantel
                    </span>
                  )}
                  <span style={{ color:subtext, fontSize:'0.72rem' }}>{eq.jugadores.length} jug.</span>
                  <span style={{ color:open?'#00e5a0':subtext, fontSize:'1rem', transition:'transform .2s', transform:open?'rotate(180deg)':'rotate(0)' }}>▾</span>
                </div>
              </button>

              {/* Jugadores expandibles */}
              {open && (
                <div style={{ borderTop:`1px solid ${border}`, padding:'8px' }}>
                  <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
                    {eq.jugadores.map((j, ji) => {
                      const media = Math.round(Object.values(j.atributos).reduce((a,b)=>a+b,0)/6);
                      const key = `${eq.codigo}_${j.dorsal}`;
                      const agregado = yaEsta(j);
                      const cargando = agregando[key];
                      const mediaColor = media >= 85 ? '#00e5a0' : media >= 75 ? '#60a5fa' : media >= 65 ? '#f5c518' : '#f87171';
                      return (
                        <div key={ji} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 10px', borderRadius:8, background:darkMode?'rgba(0,229,160,.04)':'#f8faf9', border:`1px solid ${darkMode?'rgba(0,229,160,.08)':'#e8f0ec'}` }}>
                          {/* Dorsal */}
                          <div style={{ width:26, height:26, borderRadius:6, background:'#0d2233', color:'#00e5a0', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.68rem', fontWeight:900, flexShrink:0 }}>
                            {j.dorsal}
                          </div>
                          {/* Nombre y posición */}
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ color:text, fontWeight:600, fontSize:'0.82rem', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{j.nombre}</div>
                            <div style={{ color:subtext, fontSize:'0.62rem', marginTop:1 }}>{j.posicion}</div>
                          </div>
                          {/* Media */}
                          <div style={{ background:`${mediaColor}22`, color:mediaColor, borderRadius:6, padding:'3px 8px', fontWeight:800, fontSize:'0.75rem', flexShrink:0, minWidth:28, textAlign:'center' }}>
                            {media}
                          </div>
                          {/* Botón agregar */}
                          {agregado ? (
                            <span style={{ color:'#00e5a0', fontSize:'0.75rem', fontWeight:700, flexShrink:0, width:28, textAlign:'center' }}>✓</span>
                          ) : (
                            <button
                              onClick={() => agregarJugador(j, eq)}
                              disabled={cargando}
                              title="Agregar al plantel"
                              style={{ width:28, height:28, borderRadius:7, background:cargando?'rgba(0,229,160,.2)':'#00e5a0', border:'none', cursor:cargando?'wait':'pointer', color:cargando?'#00e5a0':'#000', fontWeight:900, fontSize:'0.85rem', flexShrink:0, display:'flex', alignItems:'center', justifyContent:'center', transition:'background .15s' }}>
                              {cargando ? '…' : '+'}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Mapeo de código de equipo a ISO de bandera
function getFlagCode(cod) {
  const m = {
    ARG:'ar',BRA:'br',URU:'uy',COL:'co',ECU:'ec',PAR:'py',VEN:'ve',
    USA:'us',MEX:'mx',CAN:'ca',CRC:'cr',HON:'hn',
    FRA:'fr',ESP:'es',ENG:'gb-eng',GER:'de',POR:'pt',NED:'nl',BEL:'be',
    CRO:'hr',SUI:'ch',AUT:'at',TUR:'tr',SRB:'rs',SCO:'gb-sct',DEN:'dk',
    POL:'pl',UKR:'ua',HUN:'hu',
    MAR:'ma',SEN:'sn',NGA:'ng',RSA:'za',ALG:'dz',CMR:'cm',
    EGY:'eg',TUN:'tn',COD:'cd',GHA:'gh',
    JPN:'jp',KOR:'kr',IRN:'ir',AUS:'au',KSA:'sa',QAT:'qa',IRQ:'iq',JOR:'jo',NZL:'nz',
  };
  return m[cod] || 'un';
}

export default function JugadoresPage({ user }) {
  const navigate = useNavigate();

  // ── Paleta dark mode ─────────────────────────────────────────
  const { darkMode } = useDarkMode();
  const bg        = darkMode ? '#0d0d1a'  : '#f8faf9';
  const card      = darkMode ? '#13131f'  : 'white';
  const border    = darkMode ? '#2a2a3d'  : '#e8f0ec';
  const text      = darkMode ? '#f0f0ff'  : '#0d1f18';
  const subtext   = darkMode ? '#6b6b8a'  : '#94a39b';
  const navBg     = darkMode ? 'rgba(13,13,26,0.97)' : 'rgba(13,34,51,0.97)';
  const sidebarBg = darkMode ? '#0a0a16' : '#0d2233';

  const [tab,           setTab]           = useState('plantel');
  const [jugadores,     setJugadores]     = useState([]);
  const [form,          setForm]          = useState(EMPTY_FORM);
  const [editId,        setEditId]        = useState(null);
  const [error,         setError]         = useState('');
  const [cargando,      setCargando]      = useState(false);
  const [cargandoLista, setCargandoLista] = useState(true);
  const [filtro,        setFiltro]        = useState('Todos');
  const [busqueda,      setBusqueda]      = useState('');
  const [modalAbierto,  setModalAbierto]  = useState(false);
  const [titulares,     setTitulares]     = useState([]);
  const [formacion,     setFormacion]     = useState('4-3-3');
  const [hoverId,       setHoverId]       = useState(null);
  const [focusedField,  setFocusedField]  = useState(null);
  const [sidebarOpen,   setSidebarOpen]   = useState(false);

  // Cerrar sidebar al agrandar pantalla
  useEffect(() => {
    const fn = () => { if (window.innerWidth >= 768) setSidebarOpen(false); };
    window.addEventListener('resize', fn);
    return () => window.removeEventListener('resize', fn);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { cargarJugadores(); }, []);

  const cargarJugadores = async () => {
    setCargandoLista(true);
    try {
      const q = query(collection(db,'jugadores'), where('uid','==',user.uid));
      const snap = await getDocs(q);
      setJugadores(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(e) { console.error(e); }
    setCargandoLista(false);
  };

  // ── Validaciones modal ───────────────────────────────────────
  const [erroresModal, setErroresModal] = useState({});
  const [touchedModal, setTouchedModal] = useState({});

  const validarCamposModal = (f, id) => {
    const e = {};
    if (!f.nombre.trim())               e.nombre = 'El nombre es obligatorio.';
    else if (f.nombre.trim().length < 2) e.nombre = 'Mínimo 2 caracteres.';
    const d = parseInt(f.dorsal);
    if (!f.dorsal)                      e.dorsal = 'El dorsal es obligatorio.';
    else if (isNaN(d) || d < 1 || d > 99) e.dorsal = 'Debe ser un número entre 1 y 99.';
    else if (jugadores.find(j => j.dorsal === d && j.id !== id)) e.dorsal = `El dorsal ${d} ya está en uso.`;
    return e;
  };

  useEffect(() => {
    if (!modalAbierto || Object.keys(touchedModal).length === 0) return;
    const errs = validarCamposModal(form, editId);
    const visibles = {};
    Object.keys(touchedModal).forEach(k => { visibles[k] = errs[k]; });
    setErroresModal(visibles);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, touchedModal]);

  const handleBlurModal = campo => setTouchedModal(prev => ({ ...prev, [campo]: true }));

  const validar = () => {
    setTouchedModal({ nombre: true, dorsal: true });
    const errs = validarCamposModal(form, editId);
    setErroresModal(errs);
    return Object.keys(errs).length === 0;
  };

  const guardar = async () => {
    if (!validar()) return;
    setCargando(true);
    try {
      const atributos = { vel:parseInt(form.vel)||70, tir:parseInt(form.tir)||70, pas:parseInt(form.pas)||70, reg:parseInt(form.reg)||70, def:parseInt(form.def)||70, fis:parseInt(form.fis)||70 };
      const datos = { nombre:form.nombre.trim(), posicion:form.posicion, dorsal:parseInt(form.dorsal), uid:user.uid, atributos };
      if (editId) await updateDoc(doc(db,'jugadores',editId), datos);
      else await addDoc(collection(db,'jugadores'), { ...datos, creadoEn:new Date() });
      cerrarModal();
      await cargarJugadores();
    } catch(e) { setError('Error al guardar.'); console.error(e); }
    setCargando(false);
  };

  const eliminar = async (id) => {
    if (!window.confirm('¿Eliminar este jugador?')) return;
    await deleteDoc(doc(db,'jugadores',id));
    setJugadores(prev => prev.filter(j => j.id!==id));
    setTitulares(prev => prev.filter(t => t!==id));
  };

  const abrirNuevo  = () => { setForm(EMPTY_FORM); setEditId(null); setError(''); setErroresModal({}); setTouchedModal({}); setModalAbierto(true); };
  const abrirEditar = (j) => { setForm({ nombre:j.nombre, posicion:j.posicion, dorsal:String(j.dorsal), ...(j.atributos||EMPTY_ATTRS) }); setEditId(j.id); setError(''); setErroresModal({}); setTouchedModal({}); setModalAbierto(true); };
  const cerrarModal = () => { setModalAbierto(false); setForm(EMPTY_FORM); setEditId(null); setError(''); setErroresModal({}); setTouchedModal({}); };

  const toggleTitular = (id) => {
    if (titulares.includes(id)) { setTitulares(prev => prev.filter(t => t!==id)); return; }
    if (titulares.length >= 11) { alert('Ya tenés 11 jugadores seleccionados.'); return; }
    setTitulares(prev => [...prev, id]);
  };

  const compartirWhatsApp = () => {
    const td = jugadores.filter(j => titulares.includes(j.id)).sort((a,b) => a.dorsal-b.dorsal);
    const gk  = td.filter(p => p.posicion==='Arquero');
    const def = td.filter(p => ['Lateral Derecho','Lateral Izquierdo','Defensor Central'].includes(p.posicion));
    const mid = td.filter(p => ['Mediocampista','Mediocampista Defensivo','Volante Derecho','Volante Central','Volante Izquierdo','Volante Ofensivo'].includes(p.posicion));
    const att = td.filter(p => ['Extremo Derecho','Extremo Izquierdo','Delantero Centro','Segunda Punta'].includes(p.posicion));
    const lines = [`⚽ *EQUIPO TITULAR* ⚽`,`📋 Formación: ${formacion}`,``];
    const sec = (icon,title,players) => { if (!players.length) return; lines.push(`${icon} *${title}*`); players.forEach(p => lines.push(`  • #${p.dorsal} ${p.nombre} — ${p.posicion}`)); lines.push(``); };
    sec('🧤','ARQUERO',gk); sec('🛡️','DEFENSA',def); sec('⚙️','MEDIOCAMPO',mid); sec('🚀','ATAQUE',att);
    lines.push('_Enviado desde FixtureAR ⚡_');
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
  };

  const jugadoresFiltrados = jugadores
    .filter(j => filtro==='Todos' || j.posicion===filtro)
    .filter(j => j.nombre.toLowerCase().includes(busqueda.toLowerCase()))
    .sort((a,b) => a.dorsal-b.dorsal);

  const titularesData = jugadores.filter(j => titulares.includes(j.id));
  const posColor = pos => POSICIONES.find(p => p.label===pos)?.color ?? '#94a39b';
  const posAbrev = pos => POSICIONES.find(p => p.label===pos)?.abrev ?? '??';
  const mediaActual = calcMedia({ vel:form.vel, tir:form.tir, pas:form.pas, reg:form.reg, def:form.def, fis:form.fis });

  const inputStyle = { width:'100%', padding:'12px 14px', borderRadius:'10px', border:`1.5px solid ${border}`, fontSize:'0.95rem', fontFamily:'sans-serif', outline:'none', boxSizing:'border-box' };

  return (
    <div translate="no" style={{ minHeight:'100vh', background:bg, transition:'background 0.3s' }}>

      {/* ── CSS responsive ── */}
      <style>{`
        @media (min-width: 768px) {
          .jugadores-sidebar   { transform: translateX(0) !important; }
          .jugadores-overlay   { display: none !important; }
          .jugadores-main      { margin-left: 200px !important; padding: 2rem !important; }
          .jugadores-hamburger { display: none !important; }
          .formation-grid      { grid-template-columns: 1fr 1fr !important; }
          .player-attrs        { display: flex !important; }
          .attrs-stacked       { display: none !important; }
        }
        @media (max-width: 767px) {
          .jugadores-main      { margin-left: 0 !important; padding: 1rem !important; padding-top: 4.5rem !important; }
          .formation-grid      { grid-template-columns: 1fr !important; }
          .player-attrs        { display: none !important; }
          .attrs-stacked       { display: flex !important; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
          .player-card-actions { flex-direction: column !important; }
        }
        .jugadores-sidebar {
          width: 200px; min-height: calc(100vh - 64px);
          background: var(--sidebar-bg, #0d2233); position: fixed; top: 64px; left: 0;
          padding: 1.5rem 0.75rem; display: flex; flex-direction: column; gap: 4px;
          z-index: 160; transform: translateX(-100%); transition: transform 0.25s ease;
          overflow-y: auto;
        }
        .jugadores-overlay {
          position: fixed; inset: 0; background: rgba(0,0,0,0.55);
          z-index: 155; display: none;
        }
        .jugadores-main {
          flex: 1; margin-left: 200px; padding: 2rem;
          padding-top: 80px;
        }
        .jugadores-hamburger {
          background: transparent; border: none; color: white;
          font-size: 1.4rem; cursor: pointer; padding: 4px 8px; line-height: 1;
          display: block;
        }
        .filter-scroll {
          display: flex; gap: 8px; overflow-x: auto;
          padding-bottom: 4px; -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }
        .filter-scroll::-webkit-scrollbar { display: none; }
        .filter-btn { flex-shrink: 0; }
      `}</style>

      {/* Navbar */}
      <div style={{ position:'fixed', top:0, left:0, right:0, height:'64px', background:navBg, display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 1rem', zIndex:100 }}>
        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
          <button className="jugadores-hamburger" onClick={() => setSidebarOpen(o => !o)}>☰</button>
          <span style={{ color:'white', fontWeight:800, fontSize:'1.1rem' }}>⚽ FixtureAR</span>
        </div>
        <div style={{ display:'flex', gap:'8px' }}>
          <button onClick={() => navigate('/mis-torneos')} style={{ background:'transparent', border:'1px solid rgba(255,255,255,0.25)', color:'white', padding:'7px 12px', borderRadius:'8px', cursor:'pointer', fontSize:'0.8rem' }}>← Torneos</button>
          <button onClick={abrirNuevo} style={{ background:'#00e5a0', border:'none', color:'#0d2233', padding:'7px 14px', borderRadius:'8px', cursor:'pointer', fontSize:'0.8rem', fontWeight:700 }}>+ Jugador</button>
        </div>
      </div>

      {/* Overlay mobile */}
      {sidebarOpen && <div className="jugadores-overlay" style={{ display:'block' }} onClick={() => setSidebarOpen(false)} />}

      {/* Sidebar */}
      <div className="jugadores-sidebar" style={{ transform: sidebarOpen ? 'translateX(0)' : undefined, background: sidebarBg }}>
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', marginBottom:'1.25rem', paddingBottom:'1rem', borderBottom:'1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ width:'56px', height:'56px', borderRadius:'50%', overflow:'hidden', marginBottom:'0.5rem', border:'2px solid rgba(0,229,160,0.5)', background:'#1a3a52', display:'flex', alignItems:'center', justifyContent:'center' }}>
            {user?.photoURL ? <img src={user.photoURL} alt="perfil" style={{ width:'100%', height:'100%', objectFit:'cover' }}/> : <span style={{ fontSize:'1.6rem' }}>👤</span>}
          </div>
          <span style={{ color:'rgba(255,255,255,0.85)', fontSize:'0.78rem', fontWeight:600, textAlign:'center' }}>{user?.displayName||'Manager'}</span>
          <span style={{ color:'rgba(255,255,255,0.4)', fontSize:'0.68rem', marginTop:'2px' }}>MANAGER</span>
        </div>
        {MENU_ITEMS.map((item,i) => {
          const isActive = window.location.pathname===item.path;
          return (
            <div key={i} onClick={() => { navigate(item.path); setSidebarOpen(false); }}
              style={{ display:'flex', alignItems:'center', gap:'8px', padding:'9px 12px', borderRadius:'8px', color:isActive?'#00e5a0':'rgba(255,255,255,0.7)', cursor:'pointer', fontSize:'0.78rem', fontWeight:isActive?700:400, background:isActive?'rgba(0,229,160,0.15)':'transparent', textTransform:'uppercase', letterSpacing:'0.04em' }}>
              <span style={{ fontSize:'0.88rem' }}>{item.icon}</span>{item.label}
            </div>
          );
        })}
      </div>

      {/* Main */}
      <main className="jugadores-main">

        <div style={{ marginBottom:'1.25rem' }}>
          <h1 style={{ fontWeight:800, fontSize:'1.6rem', marginBottom:'4px', color:text }}>👟 Plantel</h1>
          <p style={{ color:'#94a39b', fontSize:'0.85rem' }}>{jugadores.length} jugador{jugadores.length!==1?'es':''} registrado{jugadores.length!==1?'s':''}</p>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:'8px', marginBottom:'1.25rem' }}>
          {[{key:'plantel',label:'👥 Plantel'},{key:'formacion',label:'🟢 Formación'},{key:'mundial',label:'🌍 Mundial'}].map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{ padding:'9px 18px', borderRadius:'10px', fontWeight:700, cursor:'pointer', fontSize:'0.85rem', transition:'all 0.15s', background:tab===t.key?'#0d2233':card, color:tab===t.key?'#00e5a0':subtext, boxShadow:tab===t.key?'0 4px 12px rgba(13,34,51,0.2)':'none', border:tab===t.key?'none':`1px solid ${border}`, flexShrink:0 }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── TAB PLANTEL ── */}
        {tab==='plantel' && (
          <>
            {/* Búsqueda */}
            <input placeholder="🔍  Buscar jugador..." value={busqueda} onChange={e => setBusqueda(e.target.value)}
              onFocus={() => setFocusedField('busqueda')} onBlur={() => setFocusedField(null)}
              style={{ ...inputStyle, marginBottom:'10px', borderColor:focusedField==='busqueda'?'#00e5a0':border, background:card, color:text }}
            />
            {/* Filtros scrollables */}
            <div className="filter-scroll" style={{ marginBottom:'1.25rem' }}>
              {['Todos',...POSICIONES.map(p=>p.label)].map(pos => (
                <button key={pos} className="filter-btn" onClick={() => setFiltro(pos)}
                  style={{ padding:'7px 12px', borderRadius:'8px', fontSize:'0.75rem', fontWeight:600, cursor:'pointer', background:filtro===pos?'#0d2233':card, color:filtro===pos?'#00e5a0':subtext, border:filtro===pos?'1.5px solid #0d2233':`1.5px solid ${border}` }}>
                  {pos==='Todos'?'Todos':POSICIONES.find(p=>p.label===pos)?.abrev}
                </button>
              ))}
            </div>

            {cargandoLista ? (
              <div style={{ textAlign:'center', padding:'4rem', color:subtext }}>Cargando plantel...</div>
            ) : jugadoresFiltrados.length===0 ? (
              <div style={{ background:card, borderRadius:'16px', border:`1px solid ${border}`, padding:'3rem', textAlign:'center' }}>
                <div style={{ fontSize:'2.5rem', marginBottom:'1rem' }}>👤</div>
                <p style={{ color:subtext, fontWeight:600 }}>{jugadores.length===0?'¡Agregá el primer jugador!':'No hay resultados.'}</p>
              </div>
            ) : (
              <div style={{ display:'grid', gap:'10px' }}>
                {jugadoresFiltrados.map(j => {
                  const media = calcMedia(j.atributos);
                  return (
                    <div key={j.id} style={{ background:card, borderRadius:'14px', border:`1px solid ${border}`, padding:'0.875rem 1rem' }}>
                      {/* Fila superior */}
                      <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                        {/* Dorsal */}
                        <div style={{ width:'46px', height:'46px', borderRadius:'10px', background:'#0d2233', color:'#00e5a0', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:900, fontSize:'1.2rem', flexShrink:0 }}>{j.dorsal}</div>
                        {/* Nombre + pos */}
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ fontWeight:700, fontSize:'0.95rem', marginBottom:'2px', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', color:text }}>{j.nombre}</div>
                          <div style={{ display:'flex', alignItems:'center', gap:'5px' }}>
                            <span style={{ background:posColor(j.posicion)+'22', color:posColor(j.posicion), padding:'2px 8px', borderRadius:'20px', fontSize:'0.72rem', fontWeight:700 }}>{posAbrev(j.posicion)}</span>
                            <span style={{ color:subtext, fontSize:'0.75rem' }}>{j.posicion}</span>
                          </div>
                        </div>
                        {/* Media */}
                        {media && (
                          <div style={{ background:colorMedia(media), borderRadius:'8px', padding:'4px 8px', textAlign:'center', flexShrink:0 }}>
                            <div style={{ fontSize:'0.55rem', fontWeight:700, color:'white', opacity:0.85, lineHeight:1 }}>MED</div>
                            <div style={{ fontSize:'0.85rem', fontWeight:900, color:'white', lineHeight:1.3 }}>{media}</div>
                          </div>
                        )}
                        {/* Botones desktop */}
                        <div className="player-attrs" style={{ gap:'6px', flexShrink:0 }}>
                          <button onClick={() => abrirEditar(j)} style={{ padding:'6px 12px', border:'1.5px solid #4caf87', background:'transparent', color:'#4caf87', borderRadius:'8px', fontWeight:700, cursor:'pointer', fontSize:'0.78rem' }}>Editar</button>
                          <button onClick={() => eliminar(j.id)} style={{ padding:'6px 12px', border:'1.5px solid #fca5a5', background:'transparent', color:'#ef4444', borderRadius:'8px', fontWeight:700, cursor:'pointer', fontSize:'0.78rem' }}>Eliminar</button>
                        </div>
                      </div>

                      {/* Atributos desktop — fila */}
                      {j.atributos && (
                        <div className="player-attrs" style={{ marginTop:'8px', gap:'4px', alignItems:'center' }}>
                          {ATRIBUTOS.map(a => (
                            <div key={a.key} style={{ background:a.color+'12', border:`1px solid ${a.color}33`, borderRadius:'6px', padding:'3px 6px', textAlign:'center', minWidth:'34px' }}>
                              <div style={{ fontSize:'0.58rem', fontWeight:700, color:a.color, lineHeight:1 }}>{a.label}</div>
                              <div style={{ fontSize:'0.8rem', fontWeight:900, color:text, lineHeight:1.3 }}>{j.atributos[a.key]}</div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Atributos mobile — stacked + botones */}
                      <div className="attrs-stacked" style={{ display:'none' }}>
                        {j.atributos && ATRIBUTOS.map(a => (
                          <div key={a.key} style={{ background:a.color+'12', border:`1px solid ${a.color}33`, borderRadius:'6px', padding:'2px 6px', textAlign:'center' }}>
                            <div style={{ fontSize:'0.55rem', fontWeight:700, color:a.color, lineHeight:1 }}>{a.label}</div>
                            <div style={{ fontSize:'0.78rem', fontWeight:900, color:text, lineHeight:1.3 }}>{j.atributos[a.key]}</div>
                          </div>
                        ))}
                      </div>
                      {/* Botones mobile */}
                      <div className="attrs-stacked" style={{ display:'none', marginTop:'8px', gap:'8px' }}>
                        <button onClick={() => abrirEditar(j)} style={{ flex:1, padding:'8px', border:'1.5px solid #4caf87', background:'transparent', color:'#4caf87', borderRadius:'8px', fontWeight:700, cursor:'pointer', fontSize:'0.82rem' }}>Editar</button>
                        <button onClick={() => eliminar(j.id)} style={{ flex:1, padding:'8px', border:'1.5px solid #fca5a5', background:'transparent', color:'#ef4444', borderRadius:'8px', fontWeight:700, cursor:'pointer', fontSize:'0.82rem' }}>Eliminar</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── TAB MUNDIAL ── */}
      {tab==='mundial' && (
        <TabMundial
          equipos={EQUIPOS_MUNDIAL}
          jugadores={jugadores}
          user={user}
          db={db}
          cargarJugadores={cargarJugadores}
          card={card}
          border={border}
          text={text}
          subtext={subtext}
          darkMode={darkMode}
        />
      )}

      {/* ── TAB FORMACIÓN ── */}}
        {tab==='formacion' && (
          <div className="formation-grid" style={{ display:'grid', gap:'1.25rem', alignItems:'start' }}>

            {/* Izquierda */}
            <div>
              {/* Selector formación */}
              <div style={{ background:card, borderRadius:'16px', border:`1px solid ${border}`, padding:'1rem', marginBottom:'1rem' }}>
                <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:'0.875rem', color:text }}>🗂️ Formación táctica</div>
                <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'6px' }}>
                  {Object.entries(FORMATIONS).map(([key,f]) => (
                    <button key={key} onClick={() => setFormacion(key)}
                      style={{ padding:'8px 6px', borderRadius:'10px', cursor:'pointer', border:formacion===key?'2px solid #00e5a0':`1.5px solid ${border}`, background:formacion===key?'rgba(0,229,160,0.08)':card, textAlign:'center' }}>
                      <div style={{ fontWeight:800, fontSize:'0.9rem', color:formacion===key?'#00e5a0':text }}>{f.label}</div>
                      <div style={{ fontSize:'0.62rem', color:subtext, marginTop:'1px' }}>{f.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Lista titulares */}
              <div style={{ background:card, borderRadius:'16px', border:`1px solid ${border}`, overflow:'hidden', marginBottom:'1rem' }}>
                <div style={{ padding:'0.875rem 1rem', borderBottom:`1px solid ${border}`, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <div>
                    <div style={{ fontWeight:700, fontSize:'0.95rem', color:text }}>Seleccionar titulares</div>
                    <div style={{ color:subtext, fontSize:'0.78rem', marginTop:'2px' }}>{titulares.length}/11 seleccionados</div>
                  </div>
                  {titulares.length>0 && <button onClick={() => setTitulares([])} style={{ background:'transparent', border:'1px solid #e8f0ec', borderRadius:'8px', padding:'4px 10px', cursor:'pointer', color:'#94a39b', fontSize:'0.75rem', fontWeight:600 }}>Limpiar</button>}
                </div>
                {jugadores.length===0 ? (
                  <div style={{ padding:'2rem', textAlign:'center', color:'#94a39b' }}>Agregá jugadores en la pestaña Plantel.</div>
                ) : (
                  <div style={{ maxHeight:'300px', overflowY:'auto', WebkitOverflowScrolling:'touch' }}>
                    {jugadores.sort((a,b) => a.dorsal-b.dorsal).map(j => {
                      const esTitular = titulares.includes(j.id);
                      const color = posColor(j.posicion);
                      const isHovered = hoverId===j.id;
                      const media = calcMedia(j.atributos);
                      return (
                        <div key={j.id} onClick={() => toggleTitular(j.id)}
                          onMouseEnter={() => setHoverId(j.id)} onMouseLeave={() => setHoverId(null)}
                          style={{ display:'flex', alignItems:'center', gap:'10px', padding:'10px 1rem', borderBottom:`1px solid ${border}`, cursor:'pointer', background:esTitular?'rgba(0,229,160,0.06)':isHovered?(darkMode?'#1a1a2e':card):card, transition:'background 0.15s' }}>
                          <div style={{ width:'22px', height:'22px', borderRadius:'50%', border:esTitular?'none':'2px solid #e8f0ec', background:esTitular?'#00e5a0':'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                            {esTitular && <span style={{ color:'#0d2233', fontSize:'0.68rem', fontWeight:900 }}>✓</span>}
                          </div>
                          <div style={{ width:'30px', height:'30px', borderRadius:'7px', background:esTitular?'#0d2233':'#f0f4f2', color:esTitular?'#00e5a0':'#94a39b', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:900, fontSize:'0.85rem', flexShrink:0 }}>{j.dorsal}</div>
                          <div style={{ flex:1, minWidth:0 }}>
                            <div style={{ fontWeight:esTitular?700:500, fontSize:'0.85rem', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', color:text }}>{j.nombre}</div>
                            <div style={{ display:'flex', alignItems:'center', gap:'5px' }}>
                              <span style={{ background:color+'20', color:color, padding:'1px 6px', borderRadius:'10px', fontSize:'0.68rem', fontWeight:700 }}>{posAbrev(j.posicion)}</span>
                              {media && <span style={{ fontSize:'0.68rem', fontWeight:800, color:colorMedia(media) }}>★ {media}</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* WhatsApp */}
              <button onClick={compartirWhatsApp} disabled={titulares.length!==11}
                style={{ width:'100%', padding:'13px', background:titulares.length===11?'#25d366':(darkMode?'#1a1a2e':'#e8f0ec'), border:'none', borderRadius:'12px', fontWeight:800, cursor:titulares.length===11?'pointer':'not-allowed', color:titulares.length===11?'white':subtext, fontSize:'0.9rem', display:'flex', alignItems:'center', justifyContent:'center', gap:'8px' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/></svg>
                {titulares.length===11?'Compartir por WhatsApp':`Seleccioná ${11-titulares.length} más`}
              </button>
            </div>

            {/* Derecha: cancha */}
            <div>
              <div style={{ background:card, borderRadius:'16px', border:`1px solid ${border}`, padding:'1rem', marginBottom:'1rem' }}>
                <div style={{ fontWeight:700, fontSize:'0.95rem', marginBottom:'0.875rem', display:'flex', justifyContent:'space-between', color:text, alignItems:'center' }}>
                  <span>🟢 {formacion}</span>
                  <span style={{ fontSize:'0.75rem', color:subtext, fontWeight:400 }}>{titulares.length}/11</span>
                </div>
                <CanchaFormacion titularesData={titularesData} formacion={formacion}/>
              </div>
              <div style={{ background:card, borderRadius:'14px', border:`1px solid ${border}`, padding:'0.875rem 1rem' }}>
                <div style={{ fontSize:'0.7rem', fontWeight:700, textTransform:'uppercase', color:subtext, marginBottom:'8px', letterSpacing:'0.05em' }}>Colores por posición</div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'5px' }}>
                  {[{color:'#f59e0b',label:'Arquero'},{color:'#3b82f6',label:'Defensa'},{color:'#8b5cf6',label:'Mediocampo'},{color:'#10b981',label:'Extremos'},{color:'#ef4444',label:'Ataque'}].map((l,i)=>(
                    <div key={i} style={{ display:'flex', alignItems:'center', gap:'5px' }}>
                      <div style={{ width:'9px', height:'9px', borderRadius:'50%', background:l.color, flexShrink:0 }}/>
                      <span style={{ fontSize:'0.75rem', color:subtext }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal */}
      {modalAbierto && (
        <div onClick={cerrarModal} style={{ position:'fixed', inset:0, background:'rgba(13,34,51,0.55)', display:'flex', alignItems:'flex-end', justifyContent:'center', zIndex:200, padding:'0' }}>
          <div key="modal-content" onClick={e => e.stopPropagation()}
            style={{ background:card, borderRadius:'20px 20px 0 0', width:'100%', maxWidth:'560px', maxHeight:'92vh', overflow:'hidden', boxShadow:'0 -8px 40px rgba(0,0,0,0.2)', display:'flex', flexDirection:'column' }}>

            {/* Handle mobile */}
            <div style={{ display:'flex', justifyContent:'center', padding:'10px 0 0' }}>
              <div style={{ width:'36px', height:'4px', borderRadius:'2px', background:border }}/>
            </div>

            {/* Header */}
            <div style={{ padding:'0.875rem 1.25rem', borderBottom:`1px solid ${border}`, display:'flex', justifyContent:'space-between', alignItems:'center', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                <span style={{ fontWeight:800, fontSize:'1rem', color:text }}>{editId?'✏️ Editar jugador':'➕ Nuevo jugador'}</span>
                {mediaActual && (
                  <span style={{ fontWeight:900, fontSize:'0.95rem', color:colorMedia(mediaActual), background:colorMedia(mediaActual)+'18', padding:'2px 10px', borderRadius:'8px' }}>★ {mediaActual}</span>
                )}
              </div>
              <button onClick={cerrarModal} style={{ background:'none', border:'none', fontSize:'1.3rem', cursor:'pointer', color:'#94a39b', lineHeight:1 }}>×</button>
            </div>

            {/* Body */}
            <div style={{ padding:'1.25rem', display:'flex', flexDirection:'column', gap:'1rem', overflowY:'auto', flex:1, WebkitOverflowScrolling:'touch' }}>

              {error && !erroresModal.nombre && !erroresModal.dorsal && (
                <div style={{ background:'rgba(229,57,53,0.08)', border:'1px solid rgba(229,57,53,0.3)', color:'#c62828', padding:'10px 14px', borderRadius:'8px', fontSize:'0.85rem' }}>⚠️ {error}</div>
              )}

              {/* Nombre */}
              <div>
                <label style={{ fontSize:'0.75rem', fontWeight:700, textTransform:'uppercase', color:subtext, display:'block', marginBottom:'6px' }}>Nombre completo *</label>
                <input
                  style={{ ...inputStyle, borderColor: erroresModal.nombre ? '#ef4444' : touchedModal.nombre && !erroresModal.nombre && form.nombre ? '#00e5a0' : border, background:card, color:text }}
                  placeholder="Ej: Juan Pérez"
                  value={form.nombre}
                  onChange={e => setForm({...form, nombre:e.target.value})}
                  onBlur={() => handleBlurModal('nombre')}/>
                {erroresModal.nombre
                  ? <div style={{ color:'#ef4444', fontSize:'0.78rem', marginTop:'4px' }}>⚠ {erroresModal.nombre}</div>
                  : touchedModal.nombre && !erroresModal.nombre && form.nombre
                    ? <div style={{ color:'#00e5a0', fontSize:'0.78rem', marginTop:'4px' }}>✓ OK</div>
                    : null}
              </div>

              {/* Dorsal */}
              <div>
                <label style={{ fontSize:'0.75rem', fontWeight:700, textTransform:'uppercase', color:subtext, display:'block', marginBottom:'6px' }}>Dorsal *</label>
                <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                  <input
                    style={{ ...inputStyle, maxWidth:'110px', borderColor: erroresModal.dorsal ? '#ef4444' : touchedModal.dorsal && !erroresModal.dorsal && form.dorsal ? '#00e5a0' : border, background:card, color:text }}
                    placeholder="10" type="number" min="1" max="99"
                    value={form.dorsal}
                    onChange={e => setForm({...form, dorsal:e.target.value})}
                    onBlur={() => handleBlurModal('dorsal')}/>
                  {touchedModal.dorsal && !erroresModal.dorsal && form.dorsal && (
                    <span style={{ color:'#00e5a0', fontSize:'0.85rem', fontWeight:700 }}>✓</span>
                  )}
                </div>
                {erroresModal.dorsal && (
                  <div style={{ color:'#ef4444', fontSize:'0.78rem', marginTop:'4px' }}>⚠ {erroresModal.dorsal}</div>
                )}
              </div>

              {/* Posición */}
              <div>
                <label style={{ fontSize:'0.75rem', fontWeight:700, textTransform:'uppercase', color:subtext, display:'block', marginBottom:'6px' }}>Posición *</label>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'7px' }}>
                  {POSICIONES.map(p => (
                    <button key={p.label} onClick={() => setForm({...form,posicion:p.label})}
                      style={{ padding:'9px 10px', borderRadius:'10px', textAlign:'left', cursor:'pointer', border:form.posicion===p.label?`2px solid ${p.color}`:`1.5px solid ${border}`, background:form.posicion===p.label?p.color+'15':card }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'7px' }}>
                        <span style={{ background:p.color+'25', color:p.color, padding:'2px 6px', borderRadius:'6px', fontSize:'0.68rem', fontWeight:800 }}>{p.abrev}</span>
                        <span style={{ fontSize:'0.78rem', fontWeight:600, color:text }}>{p.label}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Atributos */}
              <div style={{ borderTop:`1px solid ${border}`, paddingTop:'1rem' }}>
                <label style={{ fontSize:'0.75rem', fontWeight:700, textTransform:'uppercase', color:'#94a39b', display:'block', marginBottom:'12px' }}>Atributos FIFA</label>
                <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                  {ATRIBUTOS.map(a => (
                    <div key={a.key} style={{ display:'flex', alignItems:'center', gap:'10px' }}>
                      <span style={{ width:'34px', fontSize:'0.72rem', fontWeight:800, color:a.color, flexShrink:0 }}>{a.label}</span>
                      <input type="range" min="1" max="99" value={form[a.key]??70} onChange={e => setForm({...form,[a.key]:parseInt(e.target.value)})} style={{ flex:1, accentColor:a.color, cursor:'pointer' }}/>
                      <span style={{ width:'28px', textAlign:'right', fontWeight:900, fontSize:'0.9rem', color:a.color, flexShrink:0 }}>{form[a.key]??70}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div style={{ padding:'1rem 1.25rem', borderTop:`1px solid ${border}`, display:'flex', gap:'10px', flexShrink:0 }}>
              <button onClick={cerrarModal} style={{ flex:1, padding:'12px', border:`1.5px solid ${border}`, background:'transparent', color:subtext, borderRadius:'10px', fontWeight:700, cursor:'pointer' }}>Cancelar</button>
              <button onClick={guardar} disabled={cargando} style={{ flex:2, padding:'12px', background:cargando?'#94a39b':'#00e5a0', border:'none', borderRadius:'10px', fontWeight:700, cursor:cargando?'not-allowed':'pointer', color:'#0d2233' }}>
                {cargando ? '⏳ Guardando...' : editId ? '💾 Guardar cambios' : '✅ Agregar jugador'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}