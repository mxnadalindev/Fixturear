import React, { useState, useEffect, useRef } from "react";
import { doc, getDoc, updateDoc, deleteDoc, collection, query, where, getDocs } from "firebase/firestore";
import { signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential, updateProfile } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { useNavigate } from "react-router-dom";
import { useDarkMode } from "../ThemeContext";
import Layout from "./Layout";

function PrivacidadToggle({ torneo, border, text, subtext, bg }) {
  const [publico,   setPublico]   = useState(torneo.publico !== false);
  const [guardando, setGuardando] = useState(false);
  const toggle = async () => {
    setGuardando(true);
    const nuevoValor = !publico;
    try { await updateDoc(doc(db,"torneos",torneo.id),{publico:nuevoValor}); setPublico(nuevoValor); }
    catch(e) { console.error(e); }
    setGuardando(false);
  };
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:bg||"#f8faf9",borderRadius:"10px",border:`1px solid ${border}`}}>
      <div>
        <div style={{color:text,fontWeight:600,fontSize:"0.9rem"}}>{torneo.nombre}</div>
        <div style={{color:publico?"#00e5a0":subtext,fontSize:"0.75rem",marginTop:"2px"}}>{publico?"🌐 Público — el link funciona":"🔒 Privado — link desactivado"}</div>
      </div>
      <div onClick={guardando?null:toggle}
        style={{width:"48px",height:"24px",borderRadius:"100px",background:publico?"#00e5a0":"#333",position:"relative",cursor:guardando?"not-allowed":"pointer",transition:"background 0.3s",flexShrink:0}}>
        <div style={{position:"absolute",top:"3px",left:publico?"26px":"3px",width:"18px",height:"18px",borderRadius:"50%",background:"white",transition:"left 0.3s"}}/>
      </div>
    </div>
  );
}

export default function ConfiguracionPage({ user, rol, setUser, setPhotoURL }) {
  const navigate = useNavigate();
  const { darkMode, setDarkMode } = useDarkMode();

  const card    = darkMode ? "#13131f" : "white";
  const border  = darkMode ? "#2a2a3d" : "#e8f0ec";
  const text    = darkMode ? "#f0f0ff" : "#0d1f18";
  const subtext = darkMode ? "#6b6b8a" : "#94a39b";
  const bg      = darkMode ? "#0d0d1a" : "#f8faf9";

  const [nombre,           setNombre]           = useState(user?.displayName||"");
  const [guardandoNombre,  setGuardandoNombre]  = useState(false);
  const [nombreGuardado,   setNombreGuardado]   = useState(false);
  const [torneos,          setTorneos]          = useState([]);
  const [torneoEditando,   setTorneoEditando]   = useState(null);
  const [nuevoNombreTorneo,setNuevoNombreTorneo]= useState("");
  const [partidos,         setPartidos]         = useState([]);
  const [modalBorrar,      setModalBorrar]      = useState(false);
  const [passwordConfirm,  setPasswordConfirm]  = useState("");
  const [errorBorrar,      setErrorBorrar]      = useState("");
  const [borrando,         setBorrando]         = useState(false);
  const [photoPreview,     setPhotoPreview]     = useState(user?.photoURL||null);
  const [guardandoFoto,    setGuardandoFoto]    = useState(false);
  const [fotoGuardada,     setFotoGuardada]     = useState(false);
  const [modalPago,        setModalPago]        = useState(null);
  const [pasoModal,        setPasoModal]        = useState(1);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const cargar = async () => {
      if (!user) return;
      try {
        const snap = await getDoc(doc(db,"usuarios",user.uid));
        if (snap.exists()&&snap.data().photoURL) setPhotoPreview(snap.data().photoURL);
      } catch(e) {}
      const qT = query(collection(db,"torneos"), where("uid","==",user.uid));
      const snapT = await getDocs(qT);
      setTorneos(snapT.docs.map(d=>({id:d.id,...d.data()})));
      const qP = query(collection(db,"partidos"), where("uid","==",user.uid));
      const snapP = await getDocs(qP);
      setPartidos(snapP.docs.map(d=>({id:d.id,...d.data()})));
    };
    cargar();
  }, [user]);

  const comprimirImagen = (file) => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX=200, ratio=Math.min(MAX/img.width,MAX/img.height);
        const canvas=document.createElement("canvas");
        canvas.width=Math.round(img.width*ratio); canvas.height=Math.round(img.height*ratio);
        canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
        resolve(canvas.toDataURL("image/jpeg",0.75));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

  const handleFotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGuardandoFoto(true);
    try {
      const base64 = await comprimirImagen(file);
      await updateDoc(doc(db,"usuarios",user.uid),{photoURL:base64});
      await updateProfile(auth.currentUser,{photoURL:base64});
      setPhotoPreview(base64);
      if (setUser) setUser(prev=>({...prev,photoURL:base64}));
      if (setPhotoURL) setPhotoURL(base64);
      setFotoGuardada(true);
      setTimeout(()=>setFotoGuardada(false),2500);
    } catch(err) { console.error(err); }
    setGuardandoFoto(false);
  };

  const guardarNombre = async () => {
    if (!nombre.trim()) return;
    setGuardandoNombre(true);
    try { await updateDoc(doc(db,"usuarios",user.uid),{nombre}); setNombreGuardado(true); setTimeout(()=>setNombreGuardado(false),2000); }
    catch(e) { console.error(e); }
    setGuardandoNombre(false);
  };

  const guardarNombreTorneo = async () => {
    if (!nuevoNombreTorneo.trim()||!torneoEditando) return;
    try {
      await updateDoc(doc(db,"torneos",torneoEditando),{nombre:nuevoNombreTorneo});
      setTorneos(prev=>prev.map(t=>t.id===torneoEditando?{...t,nombre:nuevoNombreTorneo}:t));
      setTorneoEditando(null); setNuevoNombreTorneo("");
    } catch(e) { console.error(e); }
  };

  const cancelarTorneo = async (id) => {
    if (!window.confirm("¿Cancelar este torneo?")) return;
    try { await updateDoc(doc(db,"torneos",id),{estado:"Cancelado"}); setTorneos(prev=>prev.map(t=>t.id===id?{...t,estado:"Cancelado"}:t)); }
    catch(e) { console.error(e); }
  };

  const cancelarPartido = async (id) => {
    if (!window.confirm("¿Cancelar este partido?")) return;
    try { await updateDoc(doc(db,"partidos",id),{estado:"Cancelado"}); setPartidos(prev=>prev.map(p=>p.id===id?{...p,estado:"Cancelado"}:p)); }
    catch(e) { console.error(e); }
  };

  const handleBorrarCuenta = async () => {
    setErrorBorrar(""); setBorrando(true);
    try {
      const credential = EmailAuthProvider.credential(user.email,passwordConfirm);
      await reauthenticateWithCredential(auth.currentUser,credential);
      const qT=query(collection(db,"torneos"),where("uid","==",user.uid));
      const snapT=await getDocs(qT);
      await Promise.all(snapT.docs.map(d=>deleteDoc(doc(db,"torneos",d.id))));
      const qJ=query(collection(db,"jugadores"),where("uid","==",user.uid));
      const snapJ=await getDocs(qJ);
      await Promise.all(snapJ.docs.map(d=>deleteDoc(doc(db,"jugadores",d.id))));
      await deleteDoc(doc(db,"usuarios",user.uid));
      await deleteUser(auth.currentUser);
      navigate("/");
    } catch(e) {
      console.error(e);
      if (e.code==="auth/wrong-password"||e.code==="auth/invalid-credential") setErrorBorrar("Contraseña incorrecta.");
      else if (e.code==="auth/requires-recent-login") setErrorBorrar("Tu sesión expiró. Volvé a ingresar.");
      else setErrorBorrar("Ocurrió un error. Intentá de nuevo.");
      setBorrando(false);
    }
  };

  const confirmarPorWhatsApp = (tipo) => {
    const msg = tipo==="upgrade"
      ? "Hola, quiero actualizar mi cuenta a *Manager Premium* en FixtureAR 🏆. Ya realicé el pago. ¿Pueden activar mi cuenta?"
      : "Hola, quiero cambiar mi plan de Manager a *Jugador* en FixtureAR ⚽.";
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`,"_blank");
  };

  const sectionStyle = {background:card,borderRadius:"16px",border:`1px solid ${border}`,padding:"1.5rem",marginBottom:"1.5rem"};
  const labelStyle   = {fontSize:"0.72rem",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:subtext,marginBottom:"8px",display:"block"};
  const inputStyle   = {flex:1,padding:"11px 14px",borderRadius:"10px",border:`1.5px solid ${border}`,fontSize:"0.95rem",background:"white",color:text,outline:"none",fontFamily:"sans-serif"};

  return (
    <Layout user={user} rol={rol}>
      <div style={{minHeight:"100vh",background:bg,transition:"background .3s"}}>

        <div style={{marginBottom:"2rem"}}>
          <h1 style={{fontWeight:800,fontSize:"1.8rem",color:text,marginBottom:"4px"}}>⚙️ Configuración</h1>
          <p style={{color:subtext,fontSize:"0.9rem"}}>Personalizá tu experiencia en FixtureAR</p>
        </div>

        {/* Dark mode */}
        <div style={sectionStyle}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"4px"}}>{darkMode?"🌙 Modo Oscuro":"☀️ Modo Claro"}</div>
              <div style={{color:subtext,fontSize:"0.85rem"}}>Adaptá la interfaz para proyecciones o entornos de baja luz</div>
            </div>
            <div onClick={()=>setDarkMode(d=>!d)}
              style={{width:"56px",height:"28px",borderRadius:"100px",background:darkMode?"#00e5a0":"#e8f0ec",position:"relative",cursor:"pointer",transition:"background 0.3s",flexShrink:0}}>
              <div style={{position:"absolute",top:"4px",left:darkMode?"32px":"4px",width:"20px",height:"20px",borderRadius:"50%",background:"white",transition:"left 0.3s",boxShadow:"0 2px 6px rgba(0,0,0,0.2)"}}/>
            </div>
          </div>
        </div>

        {/* Foto */}
        <div style={sectionStyle}>
          <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"1rem"}}>📷 Foto de perfil</div>
          <div style={{display:"flex",alignItems:"center",gap:"1.5rem"}}>
            <div onClick={()=>fileInputRef.current?.click()}
              style={{width:"88px",height:"88px",borderRadius:"50%",overflow:"hidden",border:"3px solid #00e5a0",background:"#f0f4f2",flexShrink:0,cursor:"pointer",position:"relative",display:"flex",alignItems:"center",justifyContent:"center"}}>
              {photoPreview?<img src={photoPreview} alt="perfil" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:"2.5rem"}}>👤</span>}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleFotoChange}/>
            <div style={{flex:1}}>
              <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"10px",lineHeight:1.5}}>Hacé clic en la foto para cambiarla. Se recorta automáticamente a 200×200px.</p>
              <button onClick={()=>fileInputRef.current?.click()} disabled={guardandoFoto}
                style={{padding:"9px 18px",background:guardandoFoto?subtext:"#00e5a0",border:"none",borderRadius:"9px",fontWeight:700,cursor:guardandoFoto?"not-allowed":"pointer",color:"#0d2233",fontSize:"0.88rem"}}>
                {guardandoFoto?"⏳ Guardando...":fotoGuardada?"✅ ¡Foto actualizada!":"📷 Subir foto"}
              </button>
            </div>
          </div>
        </div>

        {/* Nombre */}
        <div style={sectionStyle}>
          <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"1rem"}}>✏️ Editar nombre del perfil</div>
          <label style={labelStyle}>Nombre visible</label>
          <div style={{display:"flex",gap:"10px"}}>
            <input value={nombre} onChange={e=>setNombre(e.target.value)} style={inputStyle}
              onFocus={e=>e.target.style.borderColor="#00e5a0"} onBlur={e=>e.target.style.borderColor=border}/>
            <button onClick={guardarNombre} disabled={guardandoNombre}
              style={{padding:"11px 20px",background:nombreGuardado?"#1a3a52":"#00e5a0",border:"none",borderRadius:"10px",fontWeight:700,cursor:"pointer",color:nombreGuardado?"#00e5a0":"#000",fontSize:"0.9rem",whiteSpace:"nowrap"}}>
              {nombreGuardado?"✅ Guardado":guardandoNombre?"Guardando...":"Guardar"}
            </button>
          </div>
        </div>

        {/* Torneos */}
        <div style={sectionStyle}>
          <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"1rem"}}>🏆 Editar nombre de torneos</div>
          <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"1rem"}}>Corregí errores sin borrar ni rehacer el torneo completo</p>
          {torneos.length===0?(
            <p style={{color:subtext,fontSize:"0.88rem"}}>No tenés torneos todavía.</p>
          ):(
            <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
              {torneos.map(t=>(
                <div key={t.id}>
                  {torneoEditando===t.id?(
                    <div style={{display:"flex",gap:"10px"}}>
                      <input value={nuevoNombreTorneo} onChange={e=>setNuevoNombreTorneo(e.target.value)} style={{...inputStyle,border:"1.5px solid #00e5a0"}}/>
                      <button onClick={guardarNombreTorneo} style={{padding:"10px 16px",background:"#00e5a0",border:"none",borderRadius:"10px",fontWeight:700,cursor:"pointer",color:"#000",fontSize:"0.85rem"}}>✅ Ok</button>
                      <button onClick={()=>setTorneoEditando(null)} style={{padding:"10px 14px",background:"#e8f0ec",border:`1px solid ${border}`,borderRadius:"10px",cursor:"pointer",color:subtext,fontSize:"0.85rem"}}>✕</button>
                    </div>
                  ):(
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:bg,borderRadius:"10px",border:`1px solid ${border}`}}>
                      <span style={{color:text,fontWeight:600,fontSize:"0.9rem"}}>{t.nombre}</span>
                      <button onClick={()=>{setTorneoEditando(t.id);setNuevoNombreTorneo(t.nombre);}}
                        style={{padding:"6px 14px",background:"transparent",border:`1px solid ${border}`,borderRadius:"8px",cursor:"pointer",color:subtext,fontSize:"0.78rem"}}
                        onMouseEnter={e=>{e.currentTarget.style.borderColor="#00e5a0";e.currentTarget.style.color="#00e5a0";}}
                        onMouseLeave={e=>{e.currentTarget.style.borderColor=border;e.currentTarget.style.color=subtext;}}>
                        ✏️ Editar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Privacidad */}
        <div style={sectionStyle}>
          <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"4px"}}>🔐 Privacidad de torneos</div>
          <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"1rem"}}>Controlá la visibilidad de cada torneo.</p>
          {torneos.length===0?<p style={{color:subtext,fontSize:"0.88rem"}}>No tenés torneos todavía.</p>:(
            <div style={{display:"flex",flexDirection:"column",gap:"10px"}}>
              {torneos.map(t=><PrivacidadToggle key={t.id} torneo={t} border={border} text={text} subtext={subtext} bg={bg}/>)}
            </div>
          )}
        </div>

        {/* Plan y Rol */}
        <div style={sectionStyle}>
          <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"4px"}}>👤 Plan y Rol</div>
          <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"1.25rem"}}>Tu cuenta actual y opciones de cambio de plan.</p>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 16px",background:bg,borderRadius:"12px",border:`1px solid ${border}`,marginBottom:"12px"}}>
            <div>
              <div style={{fontWeight:700,color:text,fontSize:"0.95rem"}}>{rol==="manager"?"🏆 Manager":"⚽ Jugador"}</div>
              <div style={{color:subtext,fontSize:"0.8rem",marginTop:"2px"}}>{rol==="manager"?"Podés crear torneos, fichas y partidos":"Podés unirte a partidos y explorar torneos"}</div>
            </div>
            <span style={{background:rol==="manager"?"rgba(124,58,237,0.15)":"rgba(0,229,160,0.12)",color:rol==="manager"?"#a78bfa":"#00e5a0",padding:"4px 12px",borderRadius:"20px",fontSize:"0.75rem",fontWeight:700}}>
              {rol==="manager"?"PREMIUM":"FREE"}
            </span>
          </div>
          {rol==="manager"?(
            <div style={{display:"flex",gap:"10px"}}>
              <div style={{flex:1,padding:"12px",background:bg,borderRadius:"10px",border:`1px solid ${border}`}}>
                <div style={{fontSize:"0.78rem",fontWeight:700,color:subtext,marginBottom:"4px"}}>PLAN ACTUAL</div>
                <div style={{fontWeight:800,color:text}}>Manager $12.990/mes</div>
                <div style={{fontSize:"0.78rem",color:subtext,marginTop:"2px"}}>Torneos ilimitados · Plantel · Estadísticas</div>
              </div>
              <button onClick={()=>{setModalPago("downgrade");setPasoModal(1);}}
                style={{padding:"12px 16px",border:`1.5px solid ${border}`,background:"transparent",borderRadius:"10px",fontWeight:700,cursor:"pointer",color:subtext,fontSize:"0.82rem",whiteSpace:"nowrap"}}>
                Cambiar a Jugador
              </button>
            </div>
          ):(
            <div style={{background:"linear-gradient(135deg,rgba(124,58,237,0.1),rgba(124,58,237,0.05))",border:"1px solid rgba(124,58,237,0.25)",borderRadius:"12px",padding:"1.25rem"}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"10px"}}>
                <div>
                  <div style={{fontWeight:800,color:text,fontSize:"1rem"}}>🏆 Pasate a Manager</div>
                  <div style={{color:subtext,fontSize:"0.82rem",marginTop:"2px"}}>Creá torneos, gestioná plantel y estadísticas</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontWeight:900,fontSize:"1.2rem",color:"#a78bfa"}}>$12.990</div>
                  <div style={{fontSize:"0.7rem",color:subtext}}>/mes</div>
                </div>
              </div>
              <button onClick={()=>{setModalPago("upgrade");setPasoModal(1);}}
                style={{width:"100%",padding:"11px",background:"linear-gradient(135deg,#7c3aed,#6d28d9)",border:"none",borderRadius:"10px",fontWeight:800,cursor:"pointer",color:"white",fontSize:"0.9rem"}}>
                Contactar por WhatsApp → $12.990/mes
              </button>
            </div>
          )}
        </div>

        {/* Cancelar partidos */}
        {partidos.filter(p=>p.estado!=="Cancelado").length>0&&(
          <div style={sectionStyle}>
            <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"4px"}}>📅 Cancelar partidos</div>
            <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"1rem"}}>Cancelá partidos programados que ya no se van a jugar.</p>
            <div style={{display:"flex",flexDirection:"column",gap:"8px"}}>
              {partidos.filter(p=>p.estado!=="Cancelado").map(p=>(
                <div key={p.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:bg,borderRadius:"10px",border:`1px solid ${border}`}}>
                  <div>
                    <div style={{color:text,fontWeight:600,fontSize:"0.9rem"}}>{p.titulo||"Partido sin título"}</div>
                    <div style={{color:subtext,fontSize:"0.75rem",marginTop:"2px"}}>📅 {p.fecha} · ⏰ {p.hora} · {p.deporte}</div>
                  </div>
                  <button onClick={()=>cancelarPartido(p.id)}
                    style={{padding:"6px 14px",background:"transparent",border:"1.5px solid rgba(239,68,68,0.4)",borderRadius:"8px",cursor:"pointer",color:"#ef4444",fontSize:"0.78rem",fontWeight:700}}
                    onMouseEnter={e=>{e.currentTarget.style.background="#ef4444";e.currentTarget.style.color="white";}}
                    onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="#ef4444";}}>
                    Cancelar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cancelar torneos */}
        {torneos.filter(t=>t.estado!=="Cancelado").length>0&&(
          <div style={sectionStyle}>
            <div style={{fontWeight:700,fontSize:"1rem",color:text,marginBottom:"4px"}}>🏆 Cancelar torneos</div>
            <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"1rem"}}>Cancelá torneos activos. Los datos se conservan.</p>
            <div style={{display:"flex",flexDirection:"column",gap:"8px"}}>
              {torneos.filter(t=>t.estado!=="Cancelado").map(t=>(
                <div key={t.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",background:bg,borderRadius:"10px",border:`1px solid ${border}`}}>
                  <div>
                    <div style={{color:text,fontWeight:600,fontSize:"0.9rem"}}>{t.nombre}</div>
                    <div style={{color:subtext,fontSize:"0.75rem",marginTop:"2px"}}>{t.deporte} · {t.fechaInicio}</div>
                  </div>
                  <button onClick={()=>cancelarTorneo(t.id)}
                    style={{padding:"6px 14px",background:"transparent",border:"1.5px solid rgba(239,68,68,0.4)",borderRadius:"8px",cursor:"pointer",color:"#ef4444",fontSize:"0.78rem",fontWeight:700}}
                    onMouseEnter={e=>{e.currentTarget.style.background="#ef4444";e.currentTarget.style.color="white";}}
                    onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="#ef4444";}}>
                    Cancelar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Zona de peligro */}
        <div style={{...sectionStyle,border:"1px solid rgba(239,68,68,0.3)",background:"#fff5f5"}}>
          <div style={{fontWeight:700,fontSize:"1rem",color:"#ef4444",marginBottom:"4px"}}>🗑️ Zona de peligro</div>
          <p style={{color:subtext,fontSize:"0.85rem",marginBottom:"1.25rem"}}>Estas acciones son <strong style={{color:text}}>irreversibles</strong>.</p>
          <button onClick={()=>{setModalBorrar(true);setErrorBorrar("");setPasswordConfirm("");}}
            style={{padding:"11px 22px",background:"transparent",border:"1.5px solid #ef4444",borderRadius:"10px",color:"#ef4444",fontWeight:700,cursor:"pointer",fontSize:"0.9rem"}}
            onMouseEnter={e=>{e.currentTarget.style.background="#ef4444";e.currentTarget.style.color="white";}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent";e.currentTarget.style.color="#ef4444";}}>
            🗑️ Eliminar mi cuenta y todos mis datos
          </button>
        </div>

        {/* Modal borrar */}
        {modalBorrar&&(
          <div onClick={()=>!borrando&&setModalBorrar(false)}
            style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999,padding:"1rem",backdropFilter:"blur(4px)"}}>
            <div onClick={e=>e.stopPropagation()}
              style={{background:"white",borderRadius:"20px",width:"100%",maxWidth:"420px",overflow:"hidden",boxShadow:"0 20px 60px rgba(0,0,0,0.4)"}}>
              <div style={{background:"linear-gradient(135deg,#ef4444,#b91c1c)",padding:"1.5rem 1.75rem",display:"flex",alignItems:"center",gap:"12px"}}>
                <span style={{fontSize:"1.8rem"}}>⚠️</span>
                <div>
                  <div style={{color:"white",fontWeight:800,fontSize:"1.1rem"}}>Eliminar cuenta</div>
                  <div style={{color:"rgba(255,255,255,0.75)",fontSize:"0.82rem"}}>Esta acción no se puede deshacer</div>
                </div>
              </div>
              <div style={{padding:"1.75rem"}}>
                <div style={{background:"#fef2f2",border:"1px solid #fecaca",borderRadius:"10px",padding:"12px 14px",marginBottom:"1.25rem",fontSize:"0.85rem",color:"#991b1b",lineHeight:1.5}}>
                  Se eliminarán permanentemente:<ul style={{margin:"8px 0 0 0",paddingLeft:"1.2rem"}}><li>Tu perfil y datos de usuario</li><li>Todos tus torneos ({torneos.length})</li><li>Todos tus jugadores y estadísticas</li></ul>
                </div>
                <label style={{fontSize:"0.78rem",fontWeight:700,textTransform:"uppercase",color:subtext,display:"block",marginBottom:"6px"}}>Confirmá tu contraseña</label>
                <input type="password" placeholder="Tu contraseña actual" value={passwordConfirm} onChange={e=>setPasswordConfirm(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&!borrando&&passwordConfirm&&handleBorrarCuenta()}
                  style={{width:"100%",padding:"11px 14px",borderRadius:"10px",border:"1.5px solid #fecaca",fontSize:"0.95rem",outline:"none",boxSizing:"border-box",fontFamily:"sans-serif",marginBottom:"0.75rem",background:"white",color:text}}/>
                {errorBorrar&&<div style={{background:"rgba(239,68,68,0.08)",border:"1px solid rgba(239,68,68,0.3)",color:"#b91c1c",padding:"9px 13px",borderRadius:"8px",fontSize:"0.83rem",marginBottom:"1rem"}}>⚠️ {errorBorrar}</div>}
                <div style={{display:"flex",gap:"10px"}}>
                  <button onClick={()=>setModalBorrar(false)} disabled={borrando}
                    style={{flex:1,padding:"11px",border:`1.5px solid ${border}`,background:"transparent",borderRadius:"10px",cursor:"pointer",fontWeight:700,color:subtext}}>Cancelar</button>
                  <button onClick={handleBorrarCuenta} disabled={borrando||!passwordConfirm}
                    style={{flex:2,padding:"11px",background:borrando||!passwordConfirm?"#fca5a5":"#ef4444",border:"none",borderRadius:"10px",cursor:borrando||!passwordConfirm?"not-allowed":"pointer",fontWeight:700,color:"white"}}>
                    {borrando?"Eliminando...":"🗑️ Sí, eliminar mi cuenta"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal pago */}
        {modalPago&&(
          <div onClick={()=>{setModalPago(null);setPasoModal(1);}}
            style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:9999,padding:"1rem",backdropFilter:"blur(4px)"}}>
            <div onClick={e=>e.stopPropagation()}
              style={{background:"white",borderRadius:"24px",width:"100%",maxWidth:"460px",overflow:"hidden",boxShadow:"0 24px 80px rgba(0,0,0,0.4)",border:`1px solid ${border}`}}>
              <div style={{background:"linear-gradient(135deg,#7c3aed,#6d28d9)",padding:"1.75rem 2rem"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:"8px"}}>
                  <span style={{fontSize:"1.8rem"}}>{modalPago==="upgrade"?"🏆":"⚽"}</span>
                  <button onClick={()=>{setModalPago(null);setPasoModal(1);}} style={{background:"rgba(255,255,255,0.15)",border:"none",color:"white",width:"32px",height:"32px",borderRadius:"50%",cursor:"pointer",fontSize:"1rem"}}>×</button>
                </div>
                <div style={{color:"white",fontWeight:800,fontSize:"1.3rem"}}>{modalPago==="upgrade"?"Pasate a Manager Premium":"Cambiar a plan Jugador"}</div>
              </div>
              <div style={{padding:"1.75rem 2rem"}}>
                {modalPago==="upgrade"&&pasoModal===1&&(
                  <>
                    <div style={{display:"flex",justifyContent:"center",alignItems:"baseline",gap:"6px",marginBottom:"1.5rem"}}>
                      <span style={{fontSize:"2.5rem",fontWeight:900,color:text}}>$12.990</span>
                      <span style={{color:subtext,fontSize:"0.9rem"}}>/mes</span>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:"8px",marginBottom:"1.75rem"}}>
                      {["✅ Crear torneos ilimitados","✅ Gestión de plantel con stats FIFA","✅ Fixture automático","✅ Estadísticas detalladas","✅ Notificaciones por WhatsApp"].map((b,i)=>(
                        <div key={i} style={{color:text,fontSize:"0.88rem"}}>{b}</div>
                      ))}
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"8px"}}>
                      {[{label:"MercadoPago",icon:"💳"},{label:"Transferencia",icon:"🏦"},{label:"Efectivo",icon:"💵"},{label:"Otro medio",icon:"📱"}].map((m,i)=>(
                        <button key={i} onClick={()=>setPasoModal(2)}
                          style={{padding:"12px",borderRadius:"10px",border:`1.5px solid ${border}`,background:bg,cursor:"pointer",display:"flex",alignItems:"center",gap:"8px",color:text,fontWeight:600,fontSize:"0.85rem"}}>
                          <span style={{fontSize:"1.2rem"}}>{m.icon}</span>{m.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {modalPago==="upgrade"&&pasoModal===2&&(
                  <>
                    <div style={{textAlign:"center",marginBottom:"1.5rem"}}>
                      <div style={{fontSize:"3rem",marginBottom:"8px"}}>📲</div>
                      <div style={{fontWeight:700,color:text,fontSize:"1rem",marginBottom:"8px"}}>Último paso</div>
                      <p style={{color:subtext,fontSize:"0.88rem",lineHeight:1.6}}>Realizá el pago de <strong style={{color:text}}>$12.990</strong> y envianos el comprobante por WhatsApp.</p>
                    </div>
                    <button onClick={()=>confirmarPorWhatsApp("upgrade")}
                      style={{width:"100%",padding:"13px",background:"#25d366",border:"none",borderRadius:"12px",fontWeight:800,cursor:"pointer",color:"white",fontSize:"0.95rem",marginBottom:"10px"}}>
                      📱 Enviar comprobante por WhatsApp
                    </button>
                    <button onClick={()=>setPasoModal(1)} style={{width:"100%",padding:"10px",background:"transparent",border:`1.5px solid ${border}`,borderRadius:"10px",color:subtext,fontWeight:600,cursor:"pointer",fontSize:"0.85rem"}}>← Volver</button>
                  </>
                )}
                {modalPago==="downgrade"&&(
                  <>
                    <p style={{color:subtext,fontSize:"0.88rem",lineHeight:1.6,marginBottom:"1.5rem"}}>Al pasar a plan <strong style={{color:text}}>Jugador</strong> perderás acceso a la creación de torneos. Tus datos se conservarán.</p>
                    <button onClick={()=>confirmarPorWhatsApp("downgrade")}
                      style={{width:"100%",padding:"12px",background:"#25d366",border:"none",borderRadius:"12px",fontWeight:700,cursor:"pointer",color:"white",fontSize:"0.9rem",marginBottom:"10px"}}>
                      📱 Confirmar por WhatsApp
                    </button>
                    <button onClick={()=>{setModalPago(null);setPasoModal(1);}} style={{width:"100%",padding:"10px",background:"transparent",border:`1.5px solid ${border}`,borderRadius:"10px",color:subtext,fontWeight:600,cursor:"pointer",fontSize:"0.85rem"}}>Cancelar</button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}