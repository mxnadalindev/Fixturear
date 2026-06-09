import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useDarkMode } from '../ThemeContext';
import Layout from './Layout';

export default function EstadisticasPage({ user, rol }) {
  const [stats,    setStats]    = useState(null);
  const [cargando, setCargando] = useState(true);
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
      const [qT, qP] = await Promise.all([
        getDocs(query(collection(db,'torneos'),  where('uid','==',user.uid))),
        getDocs(query(collection(db,'partidos'), where('uid','==',user.uid))),
      ]);
      const torneos  = qT.docs.map(d=>d.data());
      const partidos = qP.docs.map(d=>d.data());
      const finalizados = partidos.filter(p=>p.estado==='Finalizado');
      const goles = finalizados.reduce((a,p)=>(a+(p.golesLocal||0)+(p.golesVisitante||0)),0);
      setStats({ torneos:torneos.length, partidos:partidos.length, finalizados:finalizados.length, goles,
        deportes:[...new Set(partidos.map(p=>p.deporte).filter(Boolean))],
        equipos:[...new Set(partidos.flatMap(p=>[p.equipoLocal,p.equipoVisitante]).filter(Boolean))].length });
    } catch(e) { console.error(e); }
    setCargando(false);
  };

  const statCards = stats ? [
    { icon:'🏆', val:stats.torneos,      lab:'Torneos',          color:'#f5c518' },
    { icon:'📅', val:stats.partidos,     lab:'Partidos',         color:'#00e5a0' },
    { icon:'✅', val:stats.finalizados,  lab:'Finalizados',      color:'#4ade80' },
    { icon:'⚽', val:stats.goles,        lab:'Goles totales',    color:'#60a5fa' },
    { icon:'🏅', val:stats.deportes.length, lab:'Deportes',      color:'#a78bfa' },
    { icon:'👥', val:stats.equipos,      lab:'Equipos distintos',color:'#fb923c' },
  ] : [];

  return (
    <Layout user={user} rol={rol}>
      <div style={{ minHeight:'100vh', background:bg }}>
        <style>{`
          .st-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem;margin-bottom:1.5rem}
          @media(max-width:480px){.st-grid{grid-template-columns:repeat(2,1fr)}}
        `}</style>

        <h1 style={{ fontWeight:900,fontSize:'1.5rem',color:text,marginBottom:4 }}>Mis Estadísticas</h1>
        <p style={{ color:sub,fontSize:'.85rem',marginBottom:'1.5rem' }}>Resumen de tu actividad en FixtureAR</p>

        {cargando ? (
          <p style={{ color:sub }}>Cargando...</p>
        ) : !stats || (stats.torneos===0 && stats.partidos===0) ? (
          <div style={{ background:card,borderRadius:20,border:`1px solid ${border}`,textAlign:'center',padding:'3.5rem 1.5rem' }}>
            <div style={{ fontSize:'3.5rem',marginBottom:'1rem' }}>📊</div>
            <h3 style={{ fontWeight:800,color:text,marginBottom:8 }}>Sin estadísticas todavía</h3>
            <p style={{ color:sub,fontSize:'.88rem' }}>Creá torneos y partidos para ver tus estadísticas acá.</p>
          </div>
        ) : (
          <>
            <div className="st-grid">
              {statCards.map((s,i) => (
                <div key={i} style={{ background:card,borderRadius:14,padding:'1rem',border:`1px solid ${border}`,textAlign:'center' }}>
                  <div style={{ fontSize:'1.5rem',marginBottom:4 }}>{s.icon}</div>
                  <div style={{ fontWeight:900,fontSize:'1.6rem',color:s.color }}>{s.val}</div>
                  <div style={{ fontSize:'.65rem',color:sub,fontWeight:600,textTransform:'uppercase',letterSpacing:'.06em',marginTop:4 }}>{s.lab}</div>
                </div>
              ))}
            </div>

            {stats.deportes.length > 0 && (
              <div style={{ background:card,borderRadius:16,border:`1px solid ${border}`,padding:'1.1rem',marginBottom:'1rem' }}>
                <div style={{ fontWeight:700,fontSize:'.78rem',color:sub,textTransform:'uppercase',letterSpacing:'.08em',marginBottom:'0.75rem' }}>Deportes practicados</div>
                <div style={{ display:'flex',gap:8,flexWrap:'wrap' }}>
                  {stats.deportes.map((d,i) => (
                    <span key={i} style={{ background:'rgba(0,229,160,.1)',color:'#00e5a0',padding:'5px 12px',borderRadius:20,fontSize:'.8rem',fontWeight:600 }}>{d}</span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}