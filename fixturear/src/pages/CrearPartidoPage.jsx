import React, { useState, useEffect } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';
import Layout from './Layout';
import { useDarkMode } from './../ThemeContext';
import { EQUIPOS_MUNDIAL } from './MundialData';

const DEPORTES_DISPONIBLES  = ['Fútbol 5','Fútbol 11'];
const DEPORTES_PROXIMAMENTE = ['Vóley','Básquet','Tenis','Pádel','Otro'];
const DEPORTES = [...DEPORTES_DISPONIBLES,...DEPORTES_PROXIMAMENTE];
const DEPORTE_CONFIG = {
  'Fútbol 5':  {titulares:[5],  suplentes:[0,1,2,3,4,5],     defaultTit:5,  defaultSup:3},
  'Fútbol 11': {titulares:[11], suplentes:[0,1,2,3,4,5,6,7], defaultTit:11, defaultSup:5},
};
const EMPTY_FORM = {titulo:'',deporte:'Fútbol 5',fecha:'',hora:'',sede:'',titulares:5,suplentes:3,equipoLocal:'',equipoVisitante:'',descripcion:'',equipoLocalMundial:'',equipoVisitanteMundial:'',showPickerA:false,showPickerB:false,searchA:'',searchB:''};

function validarForm(form) {
  const e={};
  if (!form.titulo.trim()) e.titulo='El título es obligatorio.';
  else if (form.titulo.trim().length<3) e.titulo='Mínimo 3 caracteres.';
  if (!form.fecha) e.fecha='La fecha es obligatoria.';
  else { const hoy=new Date();hoy.setHours(0,0,0,0);if(new Date(form.fecha)<hoy)e.fecha='La fecha no puede ser en el pasado.'; }
  if (!form.hora) e.hora='El horario es obligatorio.';
  if (!form.sede.trim()) e.sede='La sede es obligatoria.';
  else if (form.sede.trim().length<4) e.sede='Ingresá una sede válida.';
  if (form.equipoLocal.trim()&&form.equipoLocal.trim()===form.equipoVisitante.trim()) e.equipoVisitante='Los equipos no pueden tener el mismo nombre.';
  return e;
}

function ModalProximamente({deporte,onClose}) {
  return(
    <div onClick={onClose} style={{position:'fixed',inset:0,background:'rgba(13,34,51,0.6)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:9999,padding:'1rem'}}>
      <div onClick={e=>e.stopPropagation()} style={{background:'white',borderRadius:'24px',padding:'2.5rem 2rem',maxWidth:'380px',width:'100%',textAlign:'center',boxShadow:'0 20px 60px rgba(0,0,0,0.2)'}}>
        <div style={{fontSize:'4rem',marginBottom:'1rem'}}>👷</div>
        <h3 style={{fontWeight:800,fontSize:'1.2rem',color:'#0d2233',marginBottom:'8px'}}>{deporte}</h3>
        <p style={{color:'#94a39b',fontSize:'0.95rem',lineHeight:1.6,marginBottom:'1.75rem'}}>Estamos trabajando para mejorar tu experiencia 🚀</p>
        <button onClick={onClose} style={{padding:'12px 32px',background:'#0d2233',border:'none',borderRadius:'12px',color:'#00e5a0',fontWeight:700,cursor:'pointer',fontSize:'0.95rem'}}>Entendido</button>
      </div>
    </div>
  );
}

export default function CrearPartidoPage({user,rol}) {
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();
  const bg      = darkMode ? '#0d0d1a' : '#f8faf9';
  const card    = darkMode ? '#13131f' : 'white';
  const border  = darkMode ? '#2a2a3d' : '#e8f0ec';
  const text    = darkMode ? '#f0f0ff' : '#0d1f18';
  const subtext = darkMode ? '#6b6b8a' : '#94a39b';
  
  
  
  

  const [form,         setForm]         = useState(EMPTY_FORM);
  const [errores,      setErrores]      = useState({});
  const [touched,      setTouched]      = useState({});
  const [cargando,     setCargando]     = useState(false);
  const [exito,        setExito]        = useState(false);
  const [modalDeporte, setModalDeporte] = useState(null);

  useEffect(()=>{
    if (Object.keys(touched).length===0) return;
    const errs=validarForm(form);
    const visibles={};
    Object.keys(touched).forEach(k=>{visibles[k]=errs[k];});
    setErrores(visibles);
  },[form,touched]);

  const handleBlur = campo=>setTouched(prev=>({...prev,[campo]:true}));
  const esDisponible = d=>DEPORTES_DISPONIBLES.includes(d);

  const handleDeporte = d=>{
    if (!esDisponible(d)){setModalDeporte(d);return;}
    const cfg=DEPORTE_CONFIG[d];
    setForm(f=>({...f,deporte:d,titulares:cfg.defaultTit,suplentes:cfg.defaultSup}));
  };

  const guardar = async()=>{
    setTouched({titulo:true,fecha:true,hora:true,sede:true,equipoLocal:true,equipoVisitante:true});
    const errs=validarForm(form);
    setErrores(errs);
    if (Object.keys(errs).length>0) return;
    setCargando(true);
    try {
      await addDoc(collection(db,'partidos'),{
        titulo:form.titulo.trim(),deporte:form.deporte,fecha:form.fecha,hora:form.hora,
        sede:form.sede.trim(),titulares:form.titulares,suplentes:form.suplentes,
        jugadores:form.titulares+form.suplentes,
        equipoLocal:form.equipoLocal.trim()||'Equipo Local',
        equipoVisitante:form.equipoVisitante.trim()||'Equipo Visitante',
        equipoLocalMundial:form.equipoLocalMundial||null,
        equipoVisitanteMundial:form.equipoVisitanteMundial||null,
        descripcion:form.descripcion.trim(),
        uid:user.uid,tipo:'rapido',estado:'Programado',creadoEn:new Date(),
      });
      setExito(true);
    } catch(e){setErrores({global:'Error al guardar el partido.'});console.error(e);}
    setCargando(false);
  };

  const inputBase = (campo,val)=>({
    width:'100%',padding:'12px 14px',borderRadius:'10px',
    border:`1.5px solid ${errores[campo]?'#ef4444':touched[campo]&&!errores[campo]&&val?'#00e5a0':border}`,
    fontSize:'0.95rem',fontFamily:'sans-serif',outline:'none',
    boxSizing:'border-box',background:card,color:text,transition:'border-color 0.2s',
  });

  const FieldMsg=({campo,val})=>{
    if (errores[campo]) return <div style={{color:'#ef4444',fontSize:'0.78rem',marginTop:'4px'}}>⚠ {errores[campo]}</div>;
    if (touched[campo]&&!errores[campo]&&val) return <div style={{color:'#00e5a0',fontSize:'0.78rem',marginTop:'4px'}}>✓ OK</div>;
    return null;
  };

  const labelStyle={fontSize:'0.78rem',fontWeight:700,textTransform:'uppercase',color:subtext,display:'block',marginBottom:'6px',letterSpacing:'0.04em'};
  const camposOk=['titulo','fecha','hora','sede'].filter(c=>!validarForm(form)[c]).length;
  const cfg=DEPORTE_CONFIG[form.deporte];

  if (exito) return(
    <Layout user={user} rol={rol}>
      <div style={{minHeight:'100vh',background:bg,display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem'}}>
        <div style={{background:card,borderRadius:'24px',padding:'3rem',maxWidth:'440px',width:'100%',textAlign:'center',boxShadow:'0 8px 40px rgba(0,0,0,0.15)',border:`1px solid ${border}`}}>
          <div style={{width:'72px',height:'72px',borderRadius:'50%',background:'rgba(0,229,160,0.15)',border:'2px solid #00e5a0',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'2rem',margin:'0 auto 1.5rem'}}>⚡</div>
          <h2 style={{fontWeight:800,fontSize:'1.5rem',marginBottom:'8px',color:text}}>¡Partido creado!</h2>
          <p style={{color:subtext,fontSize:'0.9rem',marginBottom:'4px'}}><strong style={{color:text}}>{form.titulo}</strong></p>
          <p style={{color:subtext,fontSize:'0.85rem',marginBottom:'2rem'}}>📅 {form.fecha} · ⏰ {form.hora} · 📍 {form.sede}</p>
          <div style={{display:'flex',gap:'12px',justifyContent:'center'}}>
            <button onClick={()=>navigate('/mis-partidos')} style={{padding:'12px 22px',border:'1.5px solid #4caf87',background:'transparent',color:'#4caf87',borderRadius:'10px',fontWeight:700,cursor:'pointer'}}>Ver Mis Partidos</button>
            <button onClick={()=>{setExito(false);setForm(EMPTY_FORM);setErrores({});setTouched({});}} style={{padding:'12px 22px',background:'#00e5a0',border:'none',borderRadius:'10px',fontWeight:700,cursor:'pointer',color:'#0d2233'}}>Crear otro</button>
          </div>
        </div>
      </div>
    </Layout>
  );

  return(
    <Layout user={user} rol={rol}>
      <div style={{minHeight:'100vh',background:bg}} translate="no">

        <div style={{marginBottom:'1.5rem'}}>
          <h1 style={{fontWeight:800,fontSize:'1.8rem',color:text,marginBottom:'4px'}}>⚡ Crear Partido Rápido</h1>
          <p style={{color:subtext,fontSize:'0.9rem'}}>Un encuentro informal sin necesidad de crear un torneo</p>
        </div>

        {/* Indicador progreso */}
        <div style={{marginBottom:'1.5rem',display:'flex',alignItems:'center',gap:'10px',flexWrap:'wrap'}}>
          {['Título','Fecha','Hora','Sede'].map((label,i)=>{
            const campos=['titulo','fecha','hora','sede'];
            const ok=!validarForm(form)[campos[i]];
            return(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'5px',padding:'5px 10px',borderRadius:'20px',background:ok?'rgba(0,229,160,0.1)':'#f8faf9',border:`1px solid ${ok?'rgba(0,229,160,0.3)':border}`,fontSize:'0.72rem',fontWeight:600,color:ok?'#00e5a0':subtext,transition:'all 0.2s'}}>
                {ok?'✓':'○'} {label}
              </div>
            );
          })}
          <span style={{fontSize:'0.72rem',color:subtext,marginLeft:'auto'}}>{camposOk}/4 obligatorios</span>
        </div>

        <div style={{background:card,borderRadius:'16px',border:`1px solid ${border}`,overflow:'hidden'}}>

          <div style={{padding:'1.25rem 1.75rem',borderBottom:`1px solid ${border}`,fontWeight:700,fontSize:'1rem',color:text}}>📋 Información del partido</div>
          <div style={{padding:'1.75rem',display:'flex',flexDirection:'column',gap:'1rem'}}>
            {errores.global&&<div style={{background:'rgba(229,57,53,0.08)',border:'1px solid rgba(229,57,53,0.3)',color:'#c62828',padding:'10px 14px',borderRadius:'8px',fontSize:'0.85rem'}}>⚠️ {errores.global}</div>}

            <div>
              <label style={labelStyle}>Título del partido *</label>
              <input style={inputBase('titulo',form.titulo)} placeholder="Ej: Clásico del martes..." value={form.titulo} onChange={e=>setForm({...form,titulo:e.target.value})} onBlur={()=>handleBlur('titulo')}/>
              <FieldMsg campo="titulo" val={form.titulo}/>
            </div>

            <div>
              <label style={labelStyle}>Deporte</label>
              <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
                {DEPORTES.map(d=>{
                  const disponible=esDisponible(d);
                  const sel=form.deporte===d;
                  return(
                    <button key={d} onClick={()=>handleDeporte(d)}
                      style={{padding:'8px 16px',borderRadius:'8px',fontSize:'0.82rem',fontWeight:600,cursor:'pointer',position:'relative',border:sel?'2px solid #00e5a0':`1.5px solid ${border}`,background:sel?'rgba(0,229,160,0.08)':disponible?card:'#f8faf9',color:sel?'#0d7a5f':disponible?subtext:'#c8d4cf',opacity:disponible?1:0.7}}>
                      {d}
                      {!disponible&&<span style={{position:'absolute',top:'-6px',right:'-6px',background:'#f59e0b',color:'white',fontSize:'0.55rem',fontWeight:800,padding:'1px 4px',borderRadius:'6px',lineHeight:1.4}}>PRONTO</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1rem'}}>
              <div>
                <label style={labelStyle}>Fecha *</label>
                <input style={inputBase('fecha',form.fecha)} type="date" value={form.fecha} min={new Date().toISOString().split('T')[0]} onChange={e=>setForm({...form,fecha:e.target.value})} onBlur={()=>handleBlur('fecha')}/>
                <FieldMsg campo="fecha" val={form.fecha}/>
              </div>
              <div>
                <label style={labelStyle}>Horario *</label>
                <input style={inputBase('hora',form.hora)} type="time" value={form.hora} onChange={e=>setForm({...form,hora:e.target.value})} onBlur={()=>handleBlur('hora')}/>
                <FieldMsg campo="hora" val={form.hora}/>
              </div>
            </div>

            <div>
              <label style={labelStyle}>Sede / Lugar *</label>
              <input style={inputBase('sede',form.sede)} placeholder="Ej: Cancha de Sportivo, Club Municipal..." value={form.sede} onChange={e=>setForm({...form,sede:e.target.value})} onBlur={()=>handleBlur('sede')}/>
              <FieldMsg campo="sede" val={form.sede}/>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'1rem'}}>
              <div>
                <label style={labelStyle}>Titulares por equipo <span style={{background:'rgba(0,229,160,0.12)',color:'#00a870',padding:'1px 6px',borderRadius:'6px',fontSize:'0.68rem',fontWeight:800,marginLeft:6}}>{form.deporte}</span></label>
                <div style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
                  {cfg.titulares.map(n=>(
                    <button key={n} onClick={()=>setForm({...form,titulares:n})}
                      style={{width:'44px',height:'44px',borderRadius:'8px',fontSize:'0.95rem',fontWeight:800,cursor:'pointer',border:form.titulares===n?'2px solid #00e5a0':`1.5px solid ${border}`,background:form.titulares===n?'rgba(0,229,160,0.08)':card,color:form.titulares===n?'#0d7a5f':subtext}}>{n}</button>
                  ))}
                </div>
              </div>
              <div>
                <label style={labelStyle}>Suplentes por equipo</label>
                <div style={{display:'flex',gap:'6px',flexWrap:'wrap'}}>
                  {cfg.suplentes.map(n=>(
                    <button key={n} onClick={()=>setForm({...form,suplentes:n})}
                      style={{width:'44px',height:'44px',borderRadius:'8px',fontSize:'0.95rem',fontWeight:800,cursor:'pointer',border:form.suplentes===n?'2px solid #3b82f6':`1.5px solid ${border}`,background:form.suplentes===n?'rgba(59,130,246,0.08)':card,color:form.suplentes===n?'#1d4ed8':subtext}}>{n}</button>
                  ))}
                </div>
              </div>
            </div>

            <div style={{background:'rgba(0,229,160,0.06)',border:'1px solid rgba(0,229,160,0.2)',borderRadius:'10px',padding:'10px 14px',display:'flex',gap:'20px',flexWrap:'wrap'}}>
              <span style={{fontSize:'0.85rem',color:text}}>⚽ <strong>{form.titulares}</strong> titulares × 2 = <strong>{form.titulares*2}</strong></span>
              <span style={{fontSize:'0.85rem',color:subtext}}>🔄 <strong>{form.suplentes}</strong> suplentes × 2 = <strong>{form.suplentes*2}</strong></span>
              <span style={{fontSize:'0.85rem',color:text,fontWeight:700}}>Total: <strong>{(form.titulares+form.suplentes)*2}</strong> personas</span>
            </div>
          </div>

          {/* Equipos */}
          <div style={{padding:'1.25rem 1.75rem',borderTop:`1px solid ${border}`,borderBottom:`1px solid ${border}`,fontWeight:700,fontSize:'1rem',color:text}}>
            👥 Equipos <span style={{fontSize:'0.72rem',fontWeight:400,color:subtext}}>(opcional)</span>
          </div>
          <div style={{padding:'1.75rem',display:'grid',gridTemplateColumns:'1fr auto 1fr',gap:'1rem',alignItems:'start'}}>
            {/* Local */}
            <div>
              <label style={labelStyle}>Equipo local</label>
              <div style={{display:'flex',gap:8,marginBottom:4}}>
                <input style={{...inputBase('equipoLocal',form.equipoLocal),flex:1}} placeholder="Ej: Los Guerreros" value={form.equipoLocal} onChange={e=>setForm({...form,equipoLocal:e.target.value})} onBlur={()=>handleBlur('equipoLocal')}/>
                <button type="button" onClick={()=>setForm({...form,showPickerA:!form.showPickerA})} style={{flexShrink:0,padding:'0 12px',borderRadius:9,border:`1.5px solid ${border}`,background:'transparent',cursor:'pointer',fontSize:'.8rem',color:'#00e5a0',fontWeight:700,whiteSpace:'nowrap'}}>🌍 Mundial</button>
              </div>
              {form.showPickerA&&(
                <div style={{background:'white',border:`1px solid ${border}`,borderRadius:10,marginBottom:8,maxHeight:220,overflowY:'auto'}}>
                  <input placeholder="Buscar..." value={form.searchA||''} onChange={e=>setForm({...form,searchA:e.target.value})} style={{width:'100%',padding:'8px 12px',border:'none',borderBottom:`1px solid ${border}`,background:'transparent',color:text,fontSize:'14px',outline:'none',boxSizing:'border-box'}}/>
                  {EQUIPOS_MUNDIAL.filter(eq=>!form.searchA||eq.nombre.toLowerCase().includes((form.searchA||'').toLowerCase())).map(eq=>(
                    <div key={eq.codigo} onClick={()=>setForm({...form,equipoLocal:eq.nombre,equipoLocalMundial:eq.codigo,showPickerA:false,searchA:''})}
                      style={{display:'flex',alignItems:'center',gap:10,padding:'9px 14px',cursor:'pointer',background:form.equipoLocalMundial===eq.codigo?'rgba(0,229,160,.1)':'transparent',borderBottom:`1px solid #f5f5f5`}}>
                      <span style={{fontSize:'1.1rem'}}>{eq.bandera}</span>
                      <span style={{color:text,fontSize:'.85rem',fontWeight:600}}>{eq.nombre}</span>
                      <span style={{color:subtext,fontSize:'.7rem',marginLeft:'auto'}}>G-{eq.grupo}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{textAlign:'center',fontWeight:800,color:subtext,paddingTop:'28px'}}>vs</div>
            {/* Visitante */}
            <div>
              <label style={labelStyle}>Equipo visitante</label>
              <div style={{display:'flex',gap:8,marginBottom:4}}>
                <input style={{...inputBase('equipoVisitante',form.equipoVisitante),flex:1}} placeholder="Ej: Los Cracks" value={form.equipoVisitante} onChange={e=>setForm({...form,equipoVisitante:e.target.value})} onBlur={()=>handleBlur('equipoVisitante')}/>
                <button type="button" onClick={()=>setForm({...form,showPickerB:!form.showPickerB})} style={{flexShrink:0,padding:'0 12px',borderRadius:9,border:`1.5px solid ${border}`,background:'transparent',cursor:'pointer',fontSize:'.8rem',color:'#00e5a0',fontWeight:700,whiteSpace:'nowrap'}}>🌍 Mundial</button>
              </div>
              {form.showPickerB&&(
                <div style={{background:'white',border:`1px solid ${border}`,borderRadius:10,marginBottom:8,maxHeight:220,overflowY:'auto'}}>
                  <input placeholder="Buscar..." value={form.searchB||''} onChange={e=>setForm({...form,searchB:e.target.value})} style={{width:'100%',padding:'8px 12px',border:'none',borderBottom:`1px solid ${border}`,background:'transparent',color:text,fontSize:'14px',outline:'none',boxSizing:'border-box'}}/>
                  {EQUIPOS_MUNDIAL.filter(eq=>!form.searchB||eq.nombre.toLowerCase().includes((form.searchB||'').toLowerCase())).map(eq=>(
                    <div key={eq.codigo} onClick={()=>setForm({...form,equipoVisitante:eq.nombre,equipoVisitanteMundial:eq.codigo,showPickerB:false,searchB:''})}
                      style={{display:'flex',alignItems:'center',gap:10,padding:'9px 14px',cursor:'pointer',background:form.equipoVisitanteMundial===eq.codigo?'rgba(0,229,160,.1)':'transparent',borderBottom:`1px solid #f5f5f5`}}>
                      <span style={{fontSize:'1.1rem'}}>{eq.bandera}</span>
                      <span style={{color:text,fontSize:'.85rem',fontWeight:600}}>{eq.nombre}</span>
                      <span style={{color:subtext,fontSize:'.7rem',marginLeft:'auto'}}>G-{eq.grupo}</span>
                    </div>
                  ))}
                </div>
              )}
              <FieldMsg campo="equipoVisitante" val={form.equipoVisitante}/>
            </div>
          </div>

          {/* Descripción */}
          <div style={{padding:'0 1.75rem 1.75rem'}}>
            <label style={labelStyle}>Descripción / Notas <span style={{fontWeight:400,textTransform:'none',letterSpacing:0}}>(opcional)</span></label>
            <textarea placeholder="Ej: Traer pechera, botines..." rows={3} value={form.descripcion} onChange={e=>setForm({...form,descripcion:e.target.value})} style={{...inputBase('descripcion',null),resize:'vertical',minHeight:'80px'}}/>
          </div>

          {/* Footer */}
          <div style={{padding:'1.25rem 1.75rem',borderTop:`1px solid ${border}`,display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:10}}>
            <span style={{fontSize:'0.78rem',color:camposOk===4?'#00e5a0':subtext,fontWeight:600}}>
              {camposOk===4?'✅ Todo listo para crear':`⚠ Faltan ${4-camposOk} campos obligatorios`}
            </span>
            <div style={{display:'flex',gap:'12px'}}>
              <button onClick={()=>navigate('/mis-partidos')} style={{padding:'11px 22px',border:`1.5px solid ${border}`,background:'transparent',color:subtext,borderRadius:'10px',fontWeight:700,cursor:'pointer'}}>Cancelar</button>
              <button onClick={guardar} disabled={cargando} style={{padding:'11px 26px',background:cargando?'#94a39b':'#00e5a0',border:'none',borderRadius:'10px',fontWeight:800,cursor:cargando?'not-allowed':'pointer',color:'#0d2233',fontSize:'0.95rem'}}>
                {cargando?'⏳ Guardando...':'⚡ Crear Partido'}
              </button>
            </div>
          </div>
        </div>
      </div>
      {modalDeporte&&<ModalProximamente deporte={modalDeporte} onClose={()=>setModalDeporte(null)}/>}
    </Layout>
  );
}