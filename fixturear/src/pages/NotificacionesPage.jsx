import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import Layout from './Layout';

export default function NotificacionesPage({ user, rol }) {
  const [notifs,   setNotifs]   = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => { cargar(); }, [user]);

  const cargar = async () => {
    setCargando(true);
    try {
      const q = query(collection(db,'notificaciones'), where('uid','==',user.uid));
      const snap = await getDocs(q);
      setNotifs(snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>new Date(b.fecha)-new Date(a.fecha)));
    } catch(e) { console.error(e); }
    setCargando(false);
  };

  const marcarLeida = async (id) => {
    await updateDoc(doc(db,'notificaciones',id),{leida:true});
    setNotifs(p=>p.map(n=>n.id===id?{...n,leida:true}:n));
  };

  const eliminar = async (id) => {
    await deleteDoc(doc(db,'notificaciones',id));
    setNotifs(p=>p.filter(n=>n.id!==id));
  };

  const noLeidas = notifs.filter(n=>!n.leida).length;

  return (
    <Layout user={user} rol={rol}>
      <div style={{minHeight:'100vh', background:'#f8faf9'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.5rem',flexWrap:'wrap',gap:'1rem'}}>
          <div>
            <h1 style={{fontWeight:900,fontSize:'1.5rem',color:'#0d1f18'}}>Notificaciones</h1>
            {noLeidas>0 && (
              <span style={{background:'rgba(239,68,68,.15)',color:'#f87171',border:'1px solid rgba(239,68,68,.2)',padding:'2px 10px',borderRadius:20,fontSize:'.72rem',fontWeight:700}}>
                {noLeidas} sin leer
              </span>
            )}
          </div>
        </div>

        {cargando ? (
          <p style={{color:'#94a39b'}}>Cargando...</p>
        ) : notifs.length === 0 ? (
          <div style={{background:'white',borderRadius:20,border:'1px solid #e8f0ec',textAlign:'center',padding:'3.5rem 1.5rem'}}>
            <div style={{fontSize:'3rem',marginBottom:'1rem'}}>🔔</div>
            <h3 style={{fontWeight:800,color:'#0d1f18',marginBottom:8}}>Sin notificaciones</h3>
            <p style={{color:'#94a39b',fontSize:'.88rem'}}>Cuando tengas actividad en tus torneos y partidos aparecerá aquí.</p>
          </div>
        ) : (
          <div style={{display:'flex',flexDirection:'column',gap:'.75rem'}}>
            {notifs.map(n => (
              <div key={n.id} style={{
                background:'white', borderRadius:14,
                border:`1px solid ${n.leida?'#e8f0ec':'rgba(0,229,160,.3)'}`,
                padding:'1rem 1.1rem', display:'flex', gap:'.75rem',
                alignItems:'flex-start', opacity:n.leida?.75:1
              }}>
                <div style={{fontSize:'1.4rem',flexShrink:0,marginTop:2}}>
                  {n.tipo==='torneo'?'🏆':n.tipo==='partido'?'⚽':n.tipo==='resultado'?'📊':'🔔'}
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:n.leida?500:700,color:'#0d1f18',fontSize:'.88rem',marginBottom:3}}>{n.titulo}</div>
                  {n.mensaje && <p style={{color:'#94a39b',fontSize:'.8rem',lineHeight:1.5,margin:0}}>{n.mensaje}</p>}
                  {n.fecha && <div style={{color:'#94a39b',fontSize:'.68rem',marginTop:4}}>{new Date(n.fecha).toLocaleString('es-AR')}</div>}
                </div>
                <div style={{display:'flex',gap:6,flexShrink:0}}>
                  {!n.leida && (
                    <button onClick={()=>marcarLeida(n.id)}
                      style={{background:'rgba(0,229,160,.1)',border:'1px solid rgba(0,229,160,.3)',color:'#00e5a0',padding:'5px 10px',borderRadius:8,cursor:'pointer',fontSize:'.72rem',fontWeight:700,whiteSpace:'nowrap'}}>
                      ✓ Leída
                    </button>
                  )}
                  <button onClick={()=>eliminar(n.id)}
                    style={{background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.2)',color:'#f87171',padding:'5px 8px',borderRadius:8,cursor:'pointer',fontSize:'.72rem'}}>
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
