import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import { useDarkMode } from '../ThemeContext';
import Layout from './Layout';

export default function MisTorneosPage({ user, rol }) {
  const [torneos,  setTorneos]  = useState([]);
  const [cargando, setCargando] = useState(true);
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();
  const bg     = darkMode ? '#0d0d1a' : '#f8faf9';
  const card   = darkMode ? '#13131f' : 'white';
  const border = darkMode ? '#2a2a3d' : '#e8f0ec';
  const text   = darkMode ? '#f0f0ff' : '#0d1f18';
  const sub    = darkMode ? '#6b6b8a' : '#94a39b';

  useEffect(() => { cargar(); }, [user]);

  const cargar = async () => {
    setCargando(true);
    try {
      const q = query(collection(db,'torneos'), where('uid','==',user.uid));
      const snap = await getDocs(q);
      setTorneos(snap.docs.map(d => ({ id:d.id, ...d.data() })));
    } catch(e) { console.error(e); }
    setCargando(false);
  };

  const eliminar = async (id) => {
    if (!window.confirm('¿Eliminar torneo?')) return;
    await deleteDoc(doc(db,'torneos',id));
    setTorneos(p => p.filter(t => t.id !== id));
  };

  return (
    <Layout user={user} rol={rol}>
      <div style={{ minHeight:'100vh', background:bg }}>
        <style>{`
          @media(max-width:767px){
            .torn-header{flex-direction:column;align-items:flex-start!important}
            .torn-grid{grid-template-columns:1fr!important}
          }
        `}</style>

        {/* Header */}
        <div className="torn-header" style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.5rem',gap:'1rem',flexWrap:'wrap' }}>
          <div>
            <h1 style={{ fontWeight:900,fontSize:'1.5rem',color:text }}>Mis Torneos</h1>
            <p style={{ color:sub,fontSize:'.85rem',marginTop:2 }}>Torneos creados por vos</p>
          </div>
          <button onClick={()=>navigate('/crear-torneo')}
            style={{ background:'#00e5a0',border:'none',padding:'10px 18px',borderRadius:10,fontWeight:800,cursor:'pointer',color:'#000',fontSize:'.88rem',whiteSpace:'nowrap' }}>
            + Crear Torneo
          </button>
        </div>

        {/* Stats */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:'.75rem',marginBottom:'1.5rem' }}>
          {[
            { icon:'🏆',val:torneos.length,lab:'Total' },
            { icon:'⚽',val:[...new Set(torneos.map(t=>t.deporte))].filter(Boolean).length,lab:'Deportes' },
            { icon:'👥',val:torneos.reduce((a,t)=>a+(t.equipos?.length||0),0),lab:'Equipos' },
          ].map((s,i) => (
            <div key={i} style={{ background:card,borderRadius:14,padding:'.9rem 1rem',border:`1px solid ${border}`,textAlign:'center' }}>
              <div style={{ fontSize:'1.2rem',marginBottom:4 }}>{s.icon}</div>
              <div style={{ fontWeight:900,fontSize:'1.4rem',color:'#00e5a0' }}>{s.val}</div>
              <div style={{ fontSize:'.68rem',color:sub,textTransform:'uppercase',letterSpacing:'.06em',fontWeight:600 }}>{s.lab}</div>
            </div>
          ))}
        </div>

        {/* Lista */}
        {cargando ? (
          <p style={{ color:sub }}>Cargando...</p>
        ) : torneos.length === 0 ? (
          <div style={{ background:card,borderRadius:20,border:`1px solid ${border}`,textAlign:'center',padding:'3.5rem 1.5rem' }}>
            <div style={{ fontSize:'3.5rem',marginBottom:'1rem' }}>🏆</div>
            <h3 style={{ fontWeight:800,fontSize:'1.2rem',color:text,marginBottom:8 }}>No tenés torneos todavía</h3>
            <p style={{ color:sub,marginBottom:'1.5rem',fontSize:'.88rem' }}>Creá tu primer torneo y generá el fixture automáticamente.</p>
            <button onClick={()=>navigate('/crear-torneo')}
              style={{ background:'#00e5a0',border:'none',padding:'12px 28px',borderRadius:12,fontWeight:800,cursor:'pointer',color:'#000' }}>
              + Crear primer torneo
            </button>
          </div>
        ) : (
          <div className="torn-grid" style={{ display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))',gap:'1rem' }}>
            {torneos.map(t => (
              <div key={t.id} style={{ background:card,borderRadius:16,border:`1px solid ${border}`,padding:'1.1rem',overflow:'hidden' }}>
                <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:8 }}>
                  <div>
                    <div style={{ fontWeight:800,fontSize:'.95rem',color:text,marginBottom:4 }}>{t.nombre}</div>
                    <div style={{ display:'flex',gap:6,flexWrap:'wrap' }}>
                      {t.deporte && <span style={{ background:'rgba(0,229,160,.1)',color:'#00e5a0',padding:'2px 8px',borderRadius:6,fontSize:'.68rem',fontWeight:700 }}>{t.deporte}</span>}
                      {t.equipos?.length && <span style={{ background:`rgba(148,163,155,.1)`,color:sub,padding:'2px 8px',borderRadius:6,fontSize:'.68rem' }}>{t.equipos.length} equipos</span>}
                    </div>
                  </div>
                </div>
                {t.sede && <p style={{ color:sub,fontSize:'.78rem',marginBottom:'0.75rem' }}>📍 {t.sede}</p>}
                <div style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
                  <button onClick={()=>navigate(`/fixture/${t.id}`)}
                    style={{ flex:1,padding:'8px 10px',background:'#00e5a0',border:'none',borderRadius:8,fontWeight:700,cursor:'pointer',color:'#000',fontSize:'.78rem' }}>
                    Ver Fixture
                  </button>
                  <button onClick={()=>navigate(`/estadisticas-torneo/${t.id}`)}
                    style={{ padding:'8px 10px',background:`rgba(0,229,160,.1)`,border:`1px solid rgba(0,229,160,.25)`,borderRadius:8,fontWeight:600,cursor:'pointer',color:'#00e5a0',fontSize:'.78rem' }}>
                    📊
                  </button>
                  <button onClick={()=>eliminar(t.id)}
                    style={{ padding:'8px 10px',background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.2)',borderRadius:8,cursor:'pointer',color:'#f87171',fontSize:'.78rem' }}>
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}