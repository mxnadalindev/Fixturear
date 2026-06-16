import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import Layout from './Layout';
import SimuladorPartido from './SimuladorPartido';

function poisson(lam) {
  let L=Math.exp(-lam),k=0,p=1;
  do{k++;p*=Math.random();}while(p>L);
  return k-1;
}

function PartidoCard({ p, text, subtext, card, border, onJugar, onSimular, onEditar, onCancelar, historial }) {
  const estado = p.estado||'Programado';
  const estadoColor = estado==='Cancelado'?'#ef4444':estado==='Finalizado'?'#3b82f6':'#00e5a0';
  const hayResultado = p.golesLocal!==undefined&&p.golesLocal!==null;
  return (
    <div style={{background:card,borderRadius:14,border:`1px solid ${border}`,padding:'1rem 1.1rem',marginBottom:10,opacity:estado==='Cancelado'?.55:1}}>
      <div style={{display:'flex',alignItems:'flex-start',gap:10,marginBottom:8}}>
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4,flexWrap:'wrap'}}>
            <span style={{fontWeight:700,fontSize:'0.92rem',color:text}}>{p.titulo}</span>
            <span style={{background:estadoColor+'22',color:estadoColor,padding:'2px 8px',borderRadius:6,fontSize:'0.68rem',fontWeight:700}}>{estado}</span>
            {p.deporte&&<span style={{background:'rgba(0,229,160,0.1)',color:'#00e5a0',padding:'2px 8px',borderRadius:6,fontSize:'0.68rem',fontWeight:700}}>{p.deporte}</span>}
          </div>
          <div style={{color:subtext,fontSize:'0.78rem',display:'flex',gap:10,flexWrap:'wrap'}}>
            {p.fecha&&<span>📅 {p.fecha}</span>}
            {p.hora&&<span>⏰ {p.hora}</span>}
            {p.sede&&<span>📍 {p.sede}</span>}
          </div>
        </div>
        {hayResultado&&(
          <div style={{background:'rgba(59,130,246,0.1)',border:'1px solid rgba(59,130,246,0.3)',borderRadius:10,padding:'6px 12px',textAlign:'center',flexShrink:0}}>
            <div style={{fontWeight:900,fontSize:'1.1rem',color:'#60a5fa',fontFamily:'monospace'}}>{p.golesLocal} – {p.golesVisitante}</div>
            <div style={{fontSize:'0.6rem',color:subtext,fontWeight:600}}>RESULTADO</div>
          </div>
        )}
      </div>
      {(p.equipoLocal||p.equipoVisitante)&&(
        <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:10,padding:'7px 10px',background:'rgba(0,229,160,0.04)',borderRadius:8,border:'1px solid rgba(0,229,160,0.1)'}}>
          <span style={{flex:1,textAlign:'right',color:text,fontSize:'0.82rem',fontWeight:600}}>{p.equipoLocal||'Local'}</span>
          <span style={{color:subtext,fontWeight:700,fontSize:'0.75rem'}}>vs</span>
          <span style={{flex:1,color:text,fontSize:'0.82rem',fontWeight:600}}>{p.equipoVisitante||'Visitante'}</span>
        </div>
      )}
      {!historial&&(
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button onClick={onJugar} style={{flex:2,minWidth:100,padding:'6px 12px',borderRadius:8,fontSize:'0.75rem',fontWeight:700,cursor:'pointer',background:'linear-gradient(135deg,rgba(0,229,160,0.2),rgba(0,229,160,0.1))',color:'#00e5a0',border:'1px solid rgba(0,229,160,0.4)',minHeight:36}}>⚽ Jugar partido</button>
          <button onClick={onSimular} style={{flex:1,minWidth:70,padding:'6px 12px',borderRadius:8,fontSize:'0.75rem',fontWeight:700,cursor:'pointer',background:'rgba(0,229,160,0.08)',color:'#00e5a0',border:'1px solid rgba(0,229,160,0.2)',minHeight:36}}>⚡ Resultado</button>
          <button onClick={onEditar} style={{flex:1,minWidth:70,padding:'6px 12px',borderRadius:8,fontSize:'0.75rem',fontWeight:700,cursor:'pointer',background:'rgba(59,130,246,0.1)',color:'#60a5fa',border:'1px solid rgba(59,130,246,0.25)',minHeight:36}}>✏️</button>
          <button onClick={onCancelar} style={{flex:1,minWidth:70,padding:'6px 12px',borderRadius:8,fontSize:'0.75rem',fontWeight:700,cursor:'pointer',background:'rgba(239,68,68,0.08)',color:'#f87171',border:'1px solid rgba(239,68,68,0.2)',minHeight:36}}>✕</button>
        </div>
      )}
      {historial&&(
        <button onClick={onEditar} style={{padding:'6px 12px',borderRadius:8,fontSize:'0.75rem',fontWeight:700,cursor:'pointer',background:'rgba(59,130,246,0.08)',color:'#60a5fa',border:'1px solid rgba(59,130,246,0.2)'}}>✏️ Editar</button>
      )}
    </div>
  );
}

export default function MisPartidosPage({ user, rol }) {
  const [partidos,    setPartidos]    = useState([]);
  const [cargando,    setCargando]    = useState(true);
  const [modalJugar,  setModalJugar]  = useState(null);
  const [modalSimular,setModalSimular]= useState(null);
  const [resultSimul, setResultSimul] = useState(null);
  const [modalEditar, setModalEditar] = useState(null);
  const [formEditar,  setFormEditar]  = useState({});
  const [guardando,   setGuardando]   = useState(false);
  const navigate = useNavigate();

  const card    = 'white';
  const border  = '#e8f0ec';
  const text    = '#0d1f18';
  const subtext = '#94a39b';

  useEffect(() => { cargar(); }, [user]);

  const cargar = async () => {
    setCargando(true);
    try {
      const q = query(collection(db,'partidos'), where('uid','==',user.uid));
      const snap = await getDocs(q);
      setPartidos(snap.docs.map(d=>({id:d.id,...d.data()})));
    } catch(e) { console.error(e); }
    setCargando(false);
  };

  const guardarDesdeSimulador = async ({g1,g2}) => {
    if (!modalJugar) return;
    try {
      await updateDoc(doc(db,'partidos',modalJugar.id),{golesLocal:g1,golesVisitante:g2,estado:'Finalizado'});
      setPartidos(prev=>prev.map(p=>p.id===modalJugar.id?{...p,golesLocal:g1,golesVisitante:g2,estado:'Finalizado'}:p));
    } catch(e) { console.error(e); }
  };

  const simularPartido = (p) => {
    const g1=poisson(1.5), g2=poisson(1.5);
    setResultSimul({g1,g2,local:p.equipoLocal||'Equipo Local',visita:p.equipoVisitante||'Equipo Visitante'});
    setModalSimular(p);
  };

  const confirmarSimulacion = async () => {
    if (!modalSimular||!resultSimul) return;
    try {
      await updateDoc(doc(db,'partidos',modalSimular.id),{golesLocal:resultSimul.g1,golesVisitante:resultSimul.g2,estado:'Finalizado'});
      setPartidos(prev=>prev.map(p=>p.id===modalSimular.id?{...p,golesLocal:resultSimul.g1,golesVisitante:resultSimul.g2,estado:'Finalizado'}:p));
    } catch(e) { console.error(e); }
    setModalSimular(null); setResultSimul(null);
  };

  const abrirEditar = (p) => {
    setFormEditar({titulo:p.titulo||'',fecha:p.fecha||'',hora:p.hora||'',sede:p.sede||'',equipoLocal:p.equipoLocal||'',equipoVisitante:p.equipoVisitante||''});
    setModalEditar(p);
  };

  const guardarEdicion = async () => {
    if (!modalEditar||!formEditar.titulo.trim()) return;
    setGuardando(true);
    try {
      await updateDoc(doc(db,'partidos',modalEditar.id),{
        titulo:formEditar.titulo.trim(),fecha:formEditar.fecha,hora:formEditar.hora,
        sede:formEditar.sede.trim(),equipoLocal:formEditar.equipoLocal.trim()||'Equipo Local',
        equipoVisitante:formEditar.equipoVisitante.trim()||'Equipo Visitante',
      });
      setPartidos(prev=>prev.map(p=>p.id===modalEditar.id?{...p,...formEditar}:p));
      setModalEditar(null);
    } catch(e) { console.error(e); }
    setGuardando(false);
  };

  const cancelarPartido = async (p) => {
    if (!window.confirm(`¿Cancelar el partido "${p.titulo}"?`)) return;
    try {
      await updateDoc(doc(db,'partidos',p.id),{estado:'Cancelado'});
      setPartidos(prev=>prev.map(pp=>pp.id===p.id?{...pp,estado:'Cancelado'}:pp));
    } catch(e) { console.error(e); }
  };

  const activos = partidos.filter(p=>p.estado!=='Cancelado'&&p.estado!=='Finalizado');
  const otros   = partidos.filter(p=>p.estado==='Cancelado'||p.estado==='Finalizado');

  const inputSt = {width:'100%',padding:'10px 12px',borderRadius:'9px',border:`1.5px solid ${border}`,fontSize:'16px',background:card,color:text,outline:'none',fontFamily:'sans-serif',boxSizing:'border-box'};

  return (
    <Layout user={user} rol={rol}>
      <div style={{minHeight:'100vh',background:'#f8faf9'}}>
        <style>{`
          .stats-g{display:grid;grid-template-columns:repeat(3,1fr);gap:.75rem;margin-bottom:1.5rem}
          @media(max-width:500px){.stats-g{grid-template-columns:repeat(2,1fr)}}
          .modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.65);display:flex;align-items:flex-end;justify-content:center;z-index:9999;padding:0}
          @media(min-width:480px){.modal-bg{align-items:center;padding:1rem}}
          .modal-box{background:white;border-radius:20px 20px 0 0;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;box-shadow:0 -8px 40px rgba(0,0,0,.3)}
          @media(min-width:480px){.modal-box{border-radius:20px}}
        `}</style>

        {/* Header */}
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:'.75rem',marginBottom:'1.5rem'}}>
          <div>
            <h1 style={{fontWeight:900,fontSize:'1.5rem',color:text,marginBottom:3}}>Mis Partidos</h1>
            <p style={{color:subtext,fontSize:'0.85rem'}}>Tus encuentros creados y próximos partidos</p>
          </div>
          <button onClick={()=>navigate('/crear-partido')}
            style={{background:'#00e5a0',border:'none',padding:'10px 18px',borderRadius:10,fontWeight:800,cursor:'pointer',fontSize:'0.85rem',color:'#000',whiteSpace:'nowrap'}}>
            + Crear Partido
          </button>
        </div>

        {/* Stats */}
        <div className="stats-g">
          {[
            {label:'Total',   value:partidos.length, icon:'⚽'},
            {label:'Activos', value:activos.length,  icon:'📅'},
            {label:'Deportes',value:[...new Set(partidos.map(p=>p.deporte))].filter(Boolean).length,icon:'🏅'},
          ].map((s,i)=>(
            <div key={i} style={{background:card,borderRadius:14,padding:'.9rem 1rem',border:`1px solid ${border}`}}>
              <div style={{fontSize:'1.2rem'}}>{s.icon}</div>
              <div style={{fontWeight:900,fontSize:'1.5rem',color:'#00e5a0'}}>{s.value}</div>
              <div style={{fontSize:'0.68rem',color:subtext,textTransform:'uppercase',letterSpacing:'.06em',fontWeight:600}}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Lista */}
        {cargando ? (
          <p style={{color:subtext}}>Cargando partidos...</p>
        ) : partidos.length===0 ? (
          <div style={{background:card,borderRadius:20,border:`1px solid ${border}`,textAlign:'center',padding:'3.5rem 1.5rem'}}>
            <div style={{fontSize:'3.5rem',marginBottom:'1rem'}}>📭</div>
            <h3 style={{fontWeight:800,fontSize:'1.2rem',color:text,marginBottom:8}}>No tenés partidos todavía</h3>
            <p style={{color:subtext,marginBottom:'1.5rem',fontSize:'0.88rem'}}>Creá tu primer partido rápido para empezar.</p>
            <button onClick={()=>navigate('/crear-partido')}
              style={{background:'#00e5a0',border:'none',padding:'12px 28px',borderRadius:12,fontWeight:800,cursor:'pointer',color:'#000'}}>
              ⚡ Crear primer partido
            </button>
          </div>
        ) : (
          <div>
            {activos.length>0&&(
              <>
                <div style={{fontSize:'0.72rem',fontWeight:700,color:subtext,textTransform:'uppercase',letterSpacing:'.08em',marginBottom:'.75rem'}}>Programados ({activos.length})</div>
                {activos.map(p=>(
                  <PartidoCard key={p.id} p={p} text={text} subtext={subtext} card={card} border={border}
                    onJugar={()=>setModalJugar(p)} onSimular={()=>simularPartido(p)}
                    onEditar={()=>abrirEditar(p)} onCancelar={()=>cancelarPartido(p)}/>
                ))}
              </>
            )}
            {otros.length>0&&(
              <>
                <div style={{fontSize:'0.72rem',fontWeight:700,color:subtext,textTransform:'uppercase',letterSpacing:'.08em',marginBottom:'.75rem',marginTop:activos.length?'1.5rem':0}}>Historial ({otros.length})</div>
                {otros.map(p=>(
                  <PartidoCard key={p.id} p={p} text={text} subtext={subtext} card={card} border={border} onEditar={()=>abrirEditar(p)} historial/>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* Simulador */}
      {modalJugar&&<SimuladorPartido partido={modalJugar} onClose={()=>setModalJugar(null)} onGuardar={guardarDesdeSimulador}/>}

      {/* Modal simular rápido */}
      {modalSimular&&(
        <div className="modal-bg" onClick={()=>{setModalSimular(null);setResultSimul(null);}}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div style={{padding:'1.25rem 1.5rem',borderBottom:`1px solid ${border}`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:800,fontSize:'1rem',color:text}}>⚡ Resultado rápido</span>
              <button onClick={()=>{setModalSimular(null);setResultSimul(null);}} style={{background:'none',border:'none',fontSize:'1.3rem',cursor:'pointer',color:subtext}}>×</button>
            </div>
            <div style={{padding:'1.5rem'}}>
              {resultSimul?(
                <div style={{textAlign:'center'}}>
                  <div style={{background:'rgba(0,229,160,0.06)',border:'1px solid rgba(0,229,160,0.2)',borderRadius:16,padding:'1.5rem',marginBottom:'1.25rem'}}>
                    <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:'1.5rem'}}>
                      <div style={{textAlign:'center',flex:1}}><div style={{fontSize:'1.5rem',marginBottom:4}}>🏟️</div><div style={{color:text,fontWeight:700,fontSize:'0.9rem'}}>{resultSimul.local}</div></div>
                      <div style={{textAlign:'center'}}>
                        <div style={{fontFamily:'monospace',fontWeight:900,fontSize:'2.2rem',color:'#00e5a0',background:'rgba(0,229,160,0.1)',padding:'8px 20px',borderRadius:12,border:'1px solid rgba(0,229,160,0.3)'}}>{resultSimul.g1} – {resultSimul.g2}</div>
                        <div style={{color:subtext,fontSize:'0.7rem',marginTop:6,fontWeight:600}}>{resultSimul.g1>resultSimul.g2?`${resultSimul.local} gana`:resultSimul.g2>resultSimul.g1?`${resultSimul.visita} gana`:'Empate'}</div>
                      </div>
                      <div style={{textAlign:'center',flex:1}}><div style={{fontSize:'1.5rem',marginBottom:4}}>✈️</div><div style={{color:text,fontWeight:700,fontSize:'0.9rem'}}>{resultSimul.visita}</div></div>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:10}}>
                    <button onClick={()=>setResultSimul(null)} style={{flex:1,padding:11,border:`1.5px solid ${border}`,background:'transparent',color:subtext,borderRadius:10,fontWeight:700,cursor:'pointer'}}>🔄 Re-simular</button>
                    <button onClick={confirmarSimulacion} style={{flex:2,padding:11,background:'#00e5a0',border:'none',borderRadius:10,fontWeight:700,cursor:'pointer',color:'#0d2233'}}>✅ Confirmar</button>
                  </div>
                </div>
              ):(
                <button onClick={()=>simularPartido(modalSimular)} style={{width:'100%',padding:14,background:'#00e5a0',border:'none',borderRadius:12,fontWeight:800,cursor:'pointer',color:'#0d2233',fontSize:'1rem'}}>⚡ Simular ahora</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal editar */}
      {modalEditar&&(
        <div className="modal-bg" onClick={()=>setModalEditar(null)}>
          <div className="modal-box" onClick={e=>e.stopPropagation()}>
            <div style={{display:'flex',justifyContent:'center',padding:'10px 0 0'}}><div style={{width:36,height:4,borderRadius:2,background:border}}/></div>
            <div style={{padding:'1rem 1.5rem',borderBottom:`1px solid ${border}`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{fontWeight:800,fontSize:'1rem',color:text}}>✏️ Editar Partido</span>
              <button onClick={()=>setModalEditar(null)} style={{background:'none',border:'none',fontSize:'1.3rem',cursor:'pointer',color:subtext}}>×</button>
            </div>
            <div style={{padding:'1.25rem 1.5rem',display:'flex',flexDirection:'column',gap:'1rem'}}>
              {[['Título *','titulo','text'],['Sede','sede','text']].map(([lab,key])=>(
                <div key={key}>
                  <label style={{fontSize:'.72rem',fontWeight:700,textTransform:'uppercase',color:subtext,display:'block',marginBottom:5}}>{lab}</label>
                  <input style={inputSt} value={formEditar[key]||''} onChange={e=>setFormEditar({...formEditar,[key]:e.target.value})}
                    onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor=border}/>
                </div>
              ))}
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.75rem'}}>
                <div>
                  <label style={{fontSize:'.72rem',fontWeight:700,textTransform:'uppercase',color:subtext,display:'block',marginBottom:5}}>Fecha</label>
                  <input style={inputSt} type="date" value={formEditar.fecha||''} onChange={e=>setFormEditar({...formEditar,fecha:e.target.value})}/>
                </div>
                <div>
                  <label style={{fontSize:'.72rem',fontWeight:700,textTransform:'uppercase',color:subtext,display:'block',marginBottom:5}}>Horario</label>
                  <input style={inputSt} type="time" value={formEditar.hora||''} onChange={e=>setFormEditar({...formEditar,hora:e.target.value})}/>
                </div>
              </div>
              <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'.75rem'}}>
                {[['Equipo local','equipoLocal'],['Equipo visitante','equipoVisitante']].map(([lab,key])=>(
                  <div key={key}>
                    <label style={{fontSize:'.72rem',fontWeight:700,textTransform:'uppercase',color:subtext,display:'block',marginBottom:5}}>{lab}</label>
                    <input style={inputSt} value={formEditar[key]||''} onChange={e=>setFormEditar({...formEditar,[key]:e.target.value})}/>
                  </div>
                ))}
              </div>
            </div>
            <div style={{padding:'1rem 1.5rem',borderTop:`1px solid ${border}`,display:'flex',gap:10}}>
              <button onClick={()=>setModalEditar(null)} style={{flex:1,padding:11,border:`1.5px solid ${border}`,background:'transparent',color:subtext,borderRadius:10,fontWeight:700,cursor:'pointer'}}>Cancelar</button>
              <button onClick={guardarEdicion} disabled={guardando} style={{flex:2,padding:11,background:guardando?'#94a39b':'#00e5a0',border:'none',borderRadius:10,fontWeight:700,cursor:guardando?'not-allowed':'pointer',color:'#0d2233'}}>
                {guardando?'Guardando...':'💾 Guardar cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
