// ARCHIVO: src/pages/ConfiguracionPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { doc, getDoc, updateDoc, deleteDoc, collection, query, where, getDocs, addDoc } from "firebase/firestore";
import { signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential, updateProfile } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { useNavigate } from "react-router-dom";
import { useDarkMode } from "../ThemeContext";

export default function ConfiguracionPage({ user, rol, setUser, setPhotoURL }) {
  const navigate = useNavigate();

  const { darkMode, setDarkMode } = useDarkMode();
  const [nombre, setNombre] = useState(user?.displayName || "");
  const [guardandoNombre, setGuardandoNombre] = useState(false);
  const [nombreGuardado, setNombreGuardado] = useState(false);
  const [torneos, setTorneos] = useState([]);
  const [torneoEditando, setTorneoEditando] = useState(null);
  const [nuevoNombreTorneo, setNuevoNombreTorneo] = useState("");
  const [partidos, setPartidos] = useState([]);
  const [modalRol, setModalRol] = useState(false);

  const [modalBorrar, setModalBorrar] = useState(false);
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [errorBorrar, setErrorBorrar] = useState("");
  const [borrando, setBorrando] = useState(false);

  const bg         = darkMode ? "#0d0d1a" : "#f8faf9";
  const card       = darkMode ? "#13131f" : "white";
  const border     = darkMode ? "#2a2a3d" : "#e8f0ec";
  const text       = darkMode ? "#f0f0ff" : "#0d1f18";
  const subtext    = darkMode ? "#6b6b8a" : "#94a39b";
  const accent     = darkMode ? "#7c3aed" : "#00e5a0";
  const accentText = darkMode ? "#a78bfa" : "#00e5a0";
  const navBg      = darkMode ? "rgba(13,13,26,0.97)" : "rgba(13,34,51,0.97)";
  const sidebarBg  = darkMode ? "#0a0a16" : "#0d2233";

  useEffect(() => {
    const cargar = async () => {
      if (!user) return;
      const qT = query(collection(db, "torneos"), where("uid", "==", user.uid));
      const snapT = await getDocs(qT);
      setTorneos(snapT.docs.map((d) => ({ id: d.id, ...d.data() })));
      const qP = query(collection(db, "partidos"), where("uid", "==", user.uid));
      const snapP = await getDocs(qP);
      setPartidos(snapP.docs.map((d) => ({ id: d.id, ...d.data() })));
    };
    cargar();
  }, [user]);

  const toggleDark = () => setDarkMode((d) => !d);

  // ── Foto de perfil ────────────────────────────────────────
  const [photoPreview,   setPhotoPreview]   = useState(user?.photoURL || null);

  // Cargar foto desde Firestore al montar (por si el Auth no la tiene actualizada)
  useEffect(() => {
    const cargarFoto = async () => {
      if (!user?.uid) return;
      try {
        const snap = await getDoc(doc(db, 'usuarios', user.uid));
        if (snap.exists() && snap.data().photoURL) {
          setPhotoPreview(snap.data().photoURL);
        }
      } catch(e) { console.error(e); }
    };
    cargarFoto();
  }, [user?.uid]);
  const [guardandoFoto,  setGuardandoFoto]  = useState(false);
  const [fotoGuardada,   setFotoGuardada]   = useState(false);
  const fileInputRef = useRef(null);

  const comprimirImagen = (file) => new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX = 200;
        const ratio = Math.min(MAX / img.width, MAX / img.height);
        const canvas = document.createElement('canvas');
        canvas.width  = Math.round(img.width  * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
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
      // Guardar en Firestore
      await updateDoc(doc(db, 'usuarios', user.uid), { photoURL: base64 });
      // Actualizar Firebase Auth profile
      await updateProfile(auth.currentUser, { photoURL: base64 });
      setPhotoPreview(base64);
      // Forzar actualización del user en App.js
      if (setUser) setUser(prev => ({ ...prev, photoURL: base64 }));
      if (setPhotoURL) setPhotoURL(base64); // actualiza App.js global
      setFotoGuardada(true);
      setTimeout(() => setFotoGuardada(false), 2500);
    } catch (err) { console.error('Error al guardar foto:', err); }
    setGuardandoFoto(false);
  };

  const guardarNombre = async () => {
    if (!nombre.trim()) return;
    setGuardandoNombre(true);
    try {
      await updateDoc(doc(db, "usuarios", user.uid), { nombre });
      setNombreGuardado(true);
      setTimeout(() => setNombreGuardado(false), 2000);
    } catch (e) { console.error(e); }
    setGuardandoNombre(false);
  };

  const guardarNombreTorneo = async () => {
    if (!nuevoNombreTorneo.trim() || !torneoEditando) return;
    try {
      await updateDoc(doc(db, "torneos", torneoEditando), { nombre: nuevoNombreTorneo });
      setTorneos((prev) => prev.map((t) => t.id === torneoEditando ? { ...t, nombre: nuevoNombreTorneo } : t));
      setTorneoEditando(null);
      setNuevoNombreTorneo("");
      // Forzar recarga en MisTorneosPage al navegar
      navigate("/mis-torneos");
    } catch (e) { console.error(e); }
  };

  const cancelarTorneo = async (torneoId) => {
    if (!window.confirm("¿Cancelar este torneo? Se marcará como cancelado.")) return;
    try {
      await updateDoc(doc(db, "torneos", torneoId), { estado: "Cancelado" });
      setTorneos(prev => prev.map(t => t.id === torneoId ? { ...t, estado: "Cancelado" } : t));
    } catch (e) { console.error(e); }
  };

  const cancelarPartido = async (partidoId) => {
    if (!window.confirm("¿Cancelar este partido?")) return;
    try {
      await updateDoc(doc(db, "partidos", partidoId), { estado: "Cancelado" });
      setPartidos(prev => prev.map(p => p.id === partidoId ? { ...p, estado: "Cancelado" } : p));
    } catch (e) { console.error(e); }
  };

  const [modalPago, setModalPago] = useState(null); // 'upgrade' | 'downgrade' | null
  const [pasoModal, setPasoModal] = useState(1);

  const abrirModalPago = (tipo) => { setModalPago(tipo); setPasoModal(1); };
  const cerrarModalPago = () => { setModalPago(null); setPasoModal(1); };

  const confirmarPorWhatsApp = (tipo) => {
    const msg = tipo === "upgrade"
      ? "Hola, quiero actualizar mi cuenta a *Manager Premium* en FixtureAR 🏆. Ya realicé el pago. ¿Pueden activar mi cuenta?"
      : "Hola, quiero cambiar mi plan de Manager a *Jugador* en FixtureAR ⚽.";
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const handleBorrarCuenta = async () => {
    setErrorBorrar("");
    setBorrando(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, passwordConfirm);
      await reauthenticateWithCredential(auth.currentUser, credential);
      const qT = query(collection(db, "torneos"), where("uid", "==", user.uid));
      const snapT = await getDocs(qT);
      await Promise.all(snapT.docs.map(d => deleteDoc(doc(db, "torneos", d.id))));
      const qJ = query(collection(db, "jugadores"), where("uid", "==", user.uid));
      const snapJ = await getDocs(qJ);
      await Promise.all(snapJ.docs.map(d => deleteDoc(doc(db, "jugadores", d.id))));
      await deleteDoc(doc(db, "usuarios", user.uid));
      await deleteUser(auth.currentUser);
      navigate("/");
    } catch (e) {
      console.error(e);
      if (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential") {
        setErrorBorrar("Contraseña incorrecta. Intentá de nuevo.");
      } else if (e.code === "auth/requires-recent-login") {
        setErrorBorrar("Tu sesión expiró. Cerrá sesión, volvé a ingresar y repetí la acción.");
      } else {
        setErrorBorrar("Ocurrió un error. Intentá de nuevo.");
      }
      setBorrando(false);
    }
  };

  const handleLogout = async () => { await signOut(auth); navigate("/"); };

  const menuItems = [
    { icon: "🔍", label: "Explorar Torneo",  path: "/explorar-torneo" },
    { icon: "➕", label: "Crear Torneo",      path: "/crear-torneo" },
    { icon: "🏆", label: "Mis Torneos",       path: "/mis-torneos" },
    { icon: "👟", label: "Plantel",           path: "/jugadores" },
    { icon: "🔎", label: "Buscar Partido",    path: "/buscar-partido" },
    { icon: "⚡", label: "Crear Partido",     path: "/crear-partido" },
    { icon: "📅", label: "Mis Partidos",      path: "/mis-partidos" },
    { icon: "📊", label: "Mis Estadísticas",  path: "/mis-estadisticas" },
    { icon: "🔔", label: "Notificaciones",    path: "/notificaciones" },
      { icon: '🌍', label: 'Mundial 2026',      path: '/mundial' },
  { icon: "⚙️", label: "Configuración",     path: "/configuracion" },
  ];

  const sectionStyle = {
    background: card,
    borderRadius: "16px",
    border: `1px solid ${border}`,
    padding: "1.5rem",
    marginBottom: "1.5rem",
  };

  const labelStyle = {
    fontSize: "0.72rem",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: subtext,
    marginBottom: "8px",
    display: "block",
  };

  const inputDarkStyle = {
    flex: 1,
    padding: "11px 14px",
    borderRadius: "10px",
    border: `1.5px solid ${border}`,
    fontSize: "0.95rem",
    background: darkMode ? "#1a1a2e" : "white",
    color: text,
    outline: "none",
    fontFamily: "sans-serif",
  };

  return (
    <div style={{ minHeight: "100vh", background: bg, fontFamily: "sans-serif", transition: "background 0.3s" }}>

      {/* Navbar */}
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: "64px", background: darkMode ? "rgba(13,13,26,0.97)" : "rgba(13,34,51,0.95)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2rem", zIndex: 100, borderBottom: darkMode ? `1px solid ${border}` : "none" }}>
        <span style={{ color: "white", fontWeight: 800, fontSize: "1.2rem" }}>⚽ FixtureAR</span>
        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={() => navigate("/")} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.4)", color: "white", padding: "8px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600 }}>INICIO</button>
          <button onClick={handleLogout} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.4)", color: "white", padding: "8px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600 }}>CERRAR SESIÓN</button>
        </div>
      </div>

      <div style={{ display: "flex", paddingTop: "64px" }}>

        {/* Sidebar */}
        <div style={{ width: "200px", minHeight: "calc(100vh - 64px)", background: darkMode ? "#0a0a16" : "#0d2233", position: "fixed", top: "64px", left: 0, padding: "1.5rem 0.75rem", display: "flex", flexDirection: "column", gap: "4px", borderRight: darkMode ? `1px solid ${border}` : "none" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "1.25rem", paddingBottom: "1rem", borderBottom: `1px solid ${darkMode ? border : "rgba(255,255,255,0.1)"}` }}>
            {/* Avatar clickeable */}
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{ position:"relative", width:"64px", height:"64px", borderRadius:"50%", overflow:"hidden", marginBottom:"0.5rem", border:`2px solid ${darkMode ? accent : "rgba(0,229,160,0.5)"}`, background: darkMode ? "#1a1a2e" : "#1a3a52", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
              {photoPreview
                ? <img src={photoPreview} alt="perfil" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                : <span style={{ fontSize:"1.8rem" }}>👤</span>}
              {/* Overlay cámara */}
              <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"center", justifyContent:"center", opacity:0, transition:"opacity 0.2s" }}
                onMouseEnter={e => e.currentTarget.style.opacity=1}
                onMouseLeave={e => e.currentTarget.style.opacity=0}>
                <span style={{ fontSize:"1.2rem" }}>📷</span>
              </div>
              {guardandoFoto && (
                <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.6)", display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <span style={{ fontSize:"0.7rem", color:"white", fontWeight:700 }}>...</span>
                </div>
              )}
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" style={{ display:"none" }} onChange={handleFotoChange}/>
            <span style={{ color: darkMode ? "#e0e0ff" : "rgba(255,255,255,0.85)", fontSize: "0.8rem", fontWeight: 600 }}>{user?.displayName || "Manager"}</span>
            <span style={{ color: darkMode ? accentText : "rgba(255,255,255,0.4)", fontSize: "0.7rem", marginTop: "2px" }}>MANAGER</span>
            {fotoGuardada && <span style={{ color:"#00e5a0", fontSize:"0.65rem", marginTop:"3px", fontWeight:700 }}>✅ Foto actualizada</span>}
          </div>
          {menuItems.map((item, i) => {
            const isActive = window.location.pathname === item.path;
            return (
              <div key={i} onClick={() => navigate(item.path)}
                style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 12px", borderRadius: "8px", color: isActive ? accentText : "rgba(255,255,255,0.7)", cursor: "pointer", fontSize: "0.8rem", fontWeight: isActive ? 700 : 400, background: isActive ? (darkMode ? "rgba(124,58,237,0.15)" : "rgba(0,229,160,0.15)") : "transparent", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                <span>{item.icon}</span>{item.label}
              </div>
            );
          })}
        </div>

        {/* Contenido */}
        <main style={{ flex: 1, marginLeft: "200px", padding: "2rem" }}>
          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontWeight: 800, fontSize: "1.8rem", color: text, marginBottom: "4px" }}>⚙️ Configuración</h1>
            <p style={{ color: subtext, fontSize: "0.9rem" }}>Personalizá tu experiencia en FixtureAR</p>
          </div>

          {/* 1. DARK MODE */}
          <div style={sectionStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: "1rem", color: text, marginBottom: "4px" }}>
                  {darkMode ? "🌙 Modo Oscuro" : "☀️ Modo Claro"}
                </div>
                <div style={{ color: subtext, fontSize: "0.85rem" }}>Adaptá la interfaz para proyecciones o entornos de baja luz</div>
              </div>
              <div onClick={toggleDark}
                style={{ width: "56px", height: "28px", borderRadius: "100px", background: darkMode ? accent : "#e8f0ec", position: "relative", cursor: "pointer", transition: "background 0.3s", flexShrink: 0, boxShadow: darkMode ? `0 0 16px ${accent}66` : "none" }}>
                <div style={{ position: "absolute", top: "4px", left: darkMode ? "32px" : "4px", width: "20px", height: "20px", borderRadius: "50%", background: "white", transition: "left 0.3s", boxShadow: "0 2px 6px rgba(0,0,0,0.2)" }} />
              </div>
            </div>
          </div>

          {/* 0. FOTO DE PERFIL */}
          <div style={sectionStyle}>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: text, marginBottom: "1rem" }}>📷 Foto de perfil</div>
            <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
              {/* Preview */}
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{ width:"88px", height:"88px", borderRadius:"50%", overflow:"hidden", border:`3px solid ${darkMode ? accent : "#00e5a0"}`, background: darkMode ? "#1a1a2e" : "#f0f4f2", flexShrink:0, cursor:"pointer", position:"relative", display:"flex", alignItems:"center", justifyContent:"center" }}>
                {photoPreview
                  ? <img src={photoPreview} alt="perfil" style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
                  : <span style={{ fontSize:"2.5rem" }}>👤</span>}
                <div style={{ position:"absolute", inset:0, background:"rgba(0,0,0,0.4)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", opacity:0, transition:"opacity 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.opacity=1}
                  onMouseLeave={e => e.currentTarget.style.opacity=0}>
                  <span style={{ fontSize:"1.4rem" }}>📷</span>
                  <span style={{ color:"white", fontSize:"0.62rem", fontWeight:700, marginTop:"2px" }}>Cambiar</span>
                </div>
              </div>
              {/* Info */}
              <div style={{ flex:1 }}>
                <p style={{ color: subtext, fontSize:"0.85rem", marginBottom:"10px", lineHeight:1.5 }}>
                  Hacé clic en la foto para cambiarla. Se recorta automáticamente a 200×200px.
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={guardandoFoto}
                  style={{ padding:"9px 18px", background: guardandoFoto ? subtext : accent, border:"none", borderRadius:"9px", fontWeight:700, cursor: guardandoFoto ? "not-allowed" : "pointer", color: darkMode ? "white" : "#0d2233", fontSize:"0.88rem", display:"flex", alignItems:"center", gap:"6px" }}>
                  {guardandoFoto ? "⏳ Guardando..." : fotoGuardada ? "✅ ¡Foto actualizada!" : "📷 Subir foto"}
                </button>
              </div>
            </div>
          </div>

          {/* 2. NOMBRE */}
          <div style={sectionStyle}>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: text, marginBottom: "1rem" }}>✏️ Editar nombre del perfil</div>
            <label style={labelStyle}>Nombre visible</label>
            <div style={{ display: "flex", gap: "10px" }}>
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                style={inputDarkStyle}
                onFocus={(e) => (e.target.style.borderColor = accentText)}
                onBlur={(e) => (e.target.style.borderColor = border)}
              />
              <button onClick={guardarNombre} disabled={guardandoNombre}
                style={{ padding: "11px 20px", background: nombreGuardado ? (darkMode ? "#1a1a2e" : "#1a3a52") : accent, border: darkMode && !nombreGuardado ? `1px solid ${accent}` : "none", borderRadius: "10px", fontWeight: 700, cursor: "pointer", color: nombreGuardado ? accentText : darkMode ? "white" : "#000", fontSize: "0.9rem", whiteSpace: "nowrap" }}>
                {nombreGuardado ? "✅ Guardado" : guardandoNombre ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>

          {/* 3. TORNEOS */}
          <div style={sectionStyle}>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: text, marginBottom: "1rem" }}>🏆 Editar nombre de torneos</div>
            <p style={{ color: subtext, fontSize: "0.85rem", marginBottom: "1rem" }}>Corregí errores sin borrar ni rehacer el torneo completo</p>
            {torneos.length === 0 ? (
              <p style={{ color: subtext, fontSize: "0.88rem" }}>No tenés torneos todavía.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {torneos.map((t) => (
                  <div key={t.id}>
                    {torneoEditando === t.id ? (
                      <div style={{ display: "flex", gap: "10px" }}>
                        <input
                          value={nuevoNombreTorneo}
                          onChange={(e) => setNuevoNombreTorneo(e.target.value)}
                          style={{ ...inputDarkStyle, border: `1.5px solid ${accentText}` }}
                        />
                        <button onClick={guardarNombreTorneo} style={{ padding: "10px 16px", background: accent, border: "none", borderRadius: "10px", fontWeight: 700, cursor: "pointer", color: darkMode ? "white" : "#000", fontSize: "0.85rem" }}>✅ Ok</button>
                        <button onClick={() => setTorneoEditando(null)} style={{ padding: "10px 14px", background: darkMode ? "#1a1a2e" : "#e8f0ec", border: `1px solid ${border}`, borderRadius: "10px", cursor: "pointer", color: subtext, fontSize: "0.85rem" }}>✕</button>
                      </div>
                    ) : (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: darkMode ? "#1a1a2e" : "#f8faf9", borderRadius: "10px", border: `1px solid ${border}` }}>
                        <span style={{ color: text, fontWeight: 600, fontSize: "0.9rem" }}>{t.nombre}</span>
                        <button
                          onClick={() => { setTorneoEditando(t.id); setNuevoNombreTorneo(t.nombre); }}
                          style={{ padding: "6px 14px", background: "transparent", border: `1px solid ${border}`, borderRadius: "8px", cursor: "pointer", color: subtext, fontSize: "0.78rem" }}
                          onMouseEnter={(e) => { e.currentTarget.style.borderColor = accentText; e.currentTarget.style.color = accentText; }}
                          onMouseLeave={(e) => { e.currentTarget.style.borderColor = border; e.currentTarget.style.color = subtext; }}>
                          ✏️ Editar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 4. PRIVACIDAD */}
          <div style={sectionStyle}>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: text, marginBottom: "4px" }}>🔐 Privacidad de torneos</div>
            <p style={{ color: subtext, fontSize: "0.85rem", marginBottom: "1rem" }}>Controlá la visibilidad de cada torneo.</p>
            {torneos.length === 0 ? (
              <p style={{ color: subtext, fontSize: "0.88rem" }}>No tenés torneos todavía.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {torneos.map((t) => (
                  <PrivacidadToggle key={t.id} torneo={t} darkMode={darkMode} border={border} text={text} subtext={subtext} accent={accent} accentText={accentText} />
                ))}
              </div>
            )}
          </div>

          {/* 3b. PLAN Y ROL */}
          <div style={sectionStyle}>
            <div style={{ fontWeight:700, fontSize:"1rem", color:text, marginBottom:"4px" }}>👤 Plan y Rol</div>
            <p style={{ color:subtext, fontSize:"0.85rem", marginBottom:"1.25rem" }}>Tu cuenta actual y opciones de cambio de plan.</p>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 16px", background:darkMode?"#1a1a2e":"#f8faf9", borderRadius:"12px", border:`1px solid ${border}`, marginBottom:"12px" }}>
              <div>
                <div style={{ fontWeight:700, color:text, fontSize:"0.95rem" }}>
                  {rol === "manager" ? "🏆 Manager" : "⚽ Jugador"}
                </div>
                <div style={{ color:subtext, fontSize:"0.8rem", marginTop:"2px" }}>
                  {rol === "manager" ? "Podés crear torneos, fichas y partidos" : "Podés unirte a partidos y explorar torneos"}
                </div>
              </div>
              <span style={{ background: rol==="manager" ? "rgba(124,58,237,0.15)" : "rgba(0,229,160,0.12)", color: rol==="manager" ? "#a78bfa" : "#00e5a0", padding:"4px 12px", borderRadius:"20px", fontSize:"0.75rem", fontWeight:700 }}>
                {rol === "manager" ? "PREMIUM" : "FREE"}
              </span>
            </div>
            {rol === "manager" ? (
              <div style={{ display:"flex", gap:"10px" }}>
                <div style={{ flex:1, padding:"12px", background:darkMode?"#1a1a2e":"#f8faf9", borderRadius:"10px", border:`1px solid ${border}` }}>
                  <div style={{ fontSize:"0.78rem", fontWeight:700, color:subtext, marginBottom:"4px" }}>PLAN ACTUAL</div>
                  <div style={{ fontWeight:800, color:text }}>Manager $12.990/mes</div>
                  <div style={{ fontSize:"0.78rem", color:subtext, marginTop:"2px" }}>Torneos ilimitados · Plantel · Estadísticas</div>
                </div>
                <button onClick={() => abrirModalPago("downgrade")}
                  style={{ padding:"12px 16px", border:`1.5px solid ${border}`, background:"transparent", borderRadius:"10px", fontWeight:700, cursor:"pointer", color:subtext, fontSize:"0.82rem", whiteSpace:"nowrap" }}>
                  Cambiar a Jugador
                </button>
              </div>
            ) : (
              <div style={{ background:"linear-gradient(135deg,rgba(124,58,237,0.1),rgba(124,58,237,0.05))", border:"1px solid rgba(124,58,237,0.25)", borderRadius:"12px", padding:"1.25rem" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"10px" }}>
                  <div>
                    <div style={{ fontWeight:800, color:text, fontSize:"1rem" }}>🏆 Pasate a Manager</div>
                    <div style={{ color:subtext, fontSize:"0.82rem", marginTop:"2px" }}>Creá torneos, gestioná plantel y estadísticas</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontWeight:900, fontSize:"1.2rem", color:"#a78bfa" }}>$12.990</div>
                    <div style={{ fontSize:"0.7rem", color:subtext }}>/mes</div>
                  </div>
                </div>
                <button onClick={() => abrirModalPago("upgrade")}
                  style={{ width:"100%", padding:"11px", background:"linear-gradient(135deg,#7c3aed,#6d28d9)", border:"none", borderRadius:"10px", fontWeight:800, cursor:"pointer", color:"white", fontSize:"0.9rem", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/></svg>
                  Contactar por WhatsApp → $12.990/mes
                </button>
              </div>
            )}
          </div>

          {/* 4b. CANCELAR PARTIDOS */}
          {partidos.filter(p => p.estado !== "Cancelado").length > 0 && (
            <div style={sectionStyle}>
              <div style={{ fontWeight:700, fontSize:"1rem", color:text, marginBottom:"4px" }}>📅 Cancelar partidos</div>
              <p style={{ color:subtext, fontSize:"0.85rem", marginBottom:"1rem" }}>Cancelá partidos programados que ya no se van a jugar.</p>
              <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
                {partidos.filter(p => p.estado !== "Cancelado").map(p => (
                  <div key={p.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 14px", background:darkMode?"#1a1a2e":"#f8faf9", borderRadius:"10px", border:`1px solid ${border}` }}>
                    <div>
                      <div style={{ color:text, fontWeight:600, fontSize:"0.9rem" }}>{p.titulo || "Partido sin título"}</div>
                      <div style={{ color:subtext, fontSize:"0.75rem", marginTop:"2px" }}>📅 {p.fecha} · ⏰ {p.hora} · {p.deporte}</div>
                    </div>
                    <button onClick={() => cancelarPartido(p.id)}
                      style={{ padding:"6px 14px", background:"transparent", border:"1.5px solid rgba(239,68,68,0.4)", borderRadius:"8px", cursor:"pointer", color:"#ef4444", fontSize:"0.78rem", fontWeight:700 }}
                      onMouseEnter={e => { e.currentTarget.style.background="#ef4444"; e.currentTarget.style.color="white"; }}
                      onMouseLeave={e => { e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#ef4444"; }}>
                      Cancelar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4c. CANCELAR TORNEOS */}
          {torneos.filter(t => t.estado !== "Cancelado").length > 0 && (
            <div style={sectionStyle}>
              <div style={{ fontWeight:700, fontSize:"1rem", color:text, marginBottom:"4px" }}>🏆 Cancelar torneos</div>
              <p style={{ color:subtext, fontSize:"0.85rem", marginBottom:"1rem" }}>Cancelá torneos activos. Los datos se conservan.</p>
              <div style={{ display:"flex", flexDirection:"column", gap:"8px" }}>
                {torneos.filter(t => t.estado !== "Cancelado").map(t => (
                  <div key={t.id} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 14px", background:darkMode?"#1a1a2e":"#f8faf9", borderRadius:"10px", border:`1px solid ${border}` }}>
                    <div>
                      <div style={{ color:text, fontWeight:600, fontSize:"0.9rem" }}>{t.nombre}</div>
                      <div style={{ color:subtext, fontSize:"0.75rem", marginTop:"2px" }}>{t.deporte} · {t.fechaInicio}</div>
                    </div>
                    <button onClick={() => cancelarTorneo(t.id)}
                      style={{ padding:"6px 14px", background:"transparent", border:"1.5px solid rgba(239,68,68,0.4)", borderRadius:"8px", cursor:"pointer", color:"#ef4444", fontSize:"0.78rem", fontWeight:700 }}
                      onMouseEnter={e => { e.currentTarget.style.background="#ef4444"; e.currentTarget.style.color="white"; }}
                      onMouseLeave={e => { e.currentTarget.style.background="transparent"; e.currentTarget.style.color="#ef4444"; }}>
                      Cancelar
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. ZONA DE PELIGRO */}
          <div style={{ ...sectionStyle, border: "1px solid rgba(239,68,68,0.3)", background: darkMode ? "#120a0a" : "#fff5f5" }}>
            <div style={{ fontWeight: 700, fontSize: "1rem", color: "#ef4444", marginBottom: "4px" }}>🗑️ Zona de peligro</div>
            <p style={{ color: subtext, fontSize: "0.85rem", marginBottom: "1.25rem" }}>
              Estas acciones son <strong style={{ color: text }}>irreversibles</strong>. Leelas con atención antes de continuar.
            </p>
            <button
              onClick={() => { setModalBorrar(true); setErrorBorrar(""); setPasswordConfirm(""); }}
              style={{ padding: "11px 22px", background: "transparent", border: "1.5px solid #ef4444", borderRadius: "10px", color: "#ef4444", fontWeight: 700, cursor: "pointer", fontSize: "0.9rem", transition: "all 0.2s" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#ef4444"; e.currentTarget.style.color = "white"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#ef4444"; }}>
              🗑️ Eliminar mi cuenta y todos mis datos
            </button>
          </div>
        </main>
      </div>

      {/* Modal borrar cuenta */}
      {modalBorrar && (
        <div onClick={() => !borrando && setModalBorrar(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200, padding: "1rem", backdropFilter: "blur(4px)" }}>
          <div onClick={(e) => e.stopPropagation()}
            style={{ background: darkMode ? "#13131f" : "white", borderRadius: "20px", width: "100%", maxWidth: "420px", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.4)", border: darkMode ? `1px solid ${border}` : "none" }}>

            <div style={{ background: "linear-gradient(135deg, #ef4444, #b91c1c)", padding: "1.5rem 1.75rem", display: "flex", alignItems: "center", gap: "12px" }}>
              <span style={{ fontSize: "1.8rem" }}>⚠️</span>
              <div>
                <div style={{ color: "white", fontWeight: 800, fontSize: "1.1rem" }}>Eliminar cuenta</div>
                <div style={{ color: "rgba(255,255,255,0.75)", fontSize: "0.82rem" }}>Esta acción no se puede deshacer</div>
              </div>
            </div>

            <div style={{ padding: "1.75rem" }}>
              <div style={{ background: darkMode ? "#1a0a0a" : "#fef2f2", border: "1px solid #fecaca", borderRadius: "10px", padding: "12px 14px", marginBottom: "1.25rem", fontSize: "0.85rem", color: darkMode ? "#fca5a5" : "#991b1b", lineHeight: 1.5 }}>
                Se eliminarán permanentemente:
                <ul style={{ margin: "8px 0 0 0", paddingLeft: "1.2rem" }}>
                  <li>Tu perfil y datos de usuario</li>
                  <li>Todos tus torneos ({torneos.length})</li>
                  <li>Todos tus jugadores y estadísticas</li>
                </ul>
              </div>

              <label style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", color: subtext, display: "block", marginBottom: "6px", letterSpacing: "0.05em" }}>
                Confirmá tu contraseña para continuar
              </label>
              <input
                type="password"
                placeholder="Tu contraseña actual"
                value={passwordConfirm}
                onChange={(e) => setPasswordConfirm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !borrando && passwordConfirm && handleBorrarCuenta()}
                style={{ width: "100%", padding: "11px 14px", borderRadius: "10px", border: "1.5px solid #fecaca", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "sans-serif", marginBottom: "0.75rem", background: darkMode ? "#1a1a2e" : "white", color: text }}
                onFocus={(e) => (e.target.style.borderColor = "#ef4444")}
                onBlur={(e) => (e.target.style.borderColor = "#fecaca")}
              />

              {errorBorrar && (
                <div style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: darkMode ? "#fca5a5" : "#b91c1c", padding: "9px 13px", borderRadius: "8px", fontSize: "0.83rem", marginBottom: "1rem" }}>
                  ⚠️ {errorBorrar}
                </div>
              )}

              <div style={{ display: "flex", gap: "10px" }}>
                <button onClick={() => setModalBorrar(false)} disabled={borrando}
                  style={{ flex: 1, padding: "11px", border: `1.5px solid ${border}`, background: "transparent", borderRadius: "10px", cursor: "pointer", fontWeight: 700, color: subtext, fontSize: "0.9rem" }}>
                  Cancelar
                </button>
                <button onClick={handleBorrarCuenta} disabled={borrando || !passwordConfirm}
                  style={{ flex: 2, padding: "11px", background: borrando || !passwordConfirm ? "#fca5a5" : "#ef4444", border: "none", borderRadius: "10px", cursor: borrando || !passwordConfirm ? "not-allowed" : "pointer", fontWeight: 700, color: "white", fontSize: "0.9rem" }}>
                  {borrando ? "Eliminando..." : "🗑️ Sí, eliminar mi cuenta"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL PAGO / ROL ── */}
      {modalPago && (
        <div onClick={cerrarModalPago} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.7)", display:"flex", alignItems:"center", justifyContent:"center", zIndex:300, padding:"1rem", backdropFilter:"blur(4px)" }}>
          <div onClick={e => e.stopPropagation()} style={{ background:card, borderRadius:"24px", width:"100%", maxWidth:"460px", overflow:"hidden", boxShadow:"0 24px 80px rgba(0,0,0,0.4)", border:`1px solid ${border}` }}>

            {/* Header */}
            <div style={{ background:"linear-gradient(135deg,#7c3aed,#6d28d9)", padding:"1.75rem 2rem" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"8px" }}>
                <span style={{ fontSize:"1.8rem" }}>{modalPago === "upgrade" ? "🏆" : "⚽"}</span>
                <button onClick={cerrarModalPago} style={{ background:"rgba(255,255,255,0.15)", border:"none", color:"white", width:"32px", height:"32px", borderRadius:"50%", cursor:"pointer", fontSize:"1rem", display:"flex", alignItems:"center", justifyContent:"center" }}>×</button>
              </div>
              <div style={{ color:"white", fontWeight:800, fontSize:"1.3rem" }}>
                {modalPago === "upgrade" ? "Pasate a Manager Premium" : "Cambiar a plan Jugador"}
              </div>
              <div style={{ color:"rgba(255,255,255,0.75)", fontSize:"0.85rem", marginTop:"4px" }}>
                {modalPago === "upgrade" ? "Accedé a torneos, plantel y estadísticas completas" : "Bajá al plan gratuito"}
              </div>
            </div>

            <div style={{ padding:"1.75rem 2rem" }}>
              {modalPago === "upgrade" && pasoModal === 1 && (
                <>
                  {/* Precio */}
                  <div style={{ display:"flex", justifyContent:"center", alignItems:"baseline", gap:"6px", marginBottom:"1.5rem" }}>
                    <span style={{ fontSize:"2.5rem", fontWeight:900, color:text }}>$12.990</span>
                    <span style={{ color:subtext, fontSize:"0.9rem" }}>/mes</span>
                  </div>

                  {/* Beneficios */}
                  <div style={{ display:"flex", flexDirection:"column", gap:"8px", marginBottom:"1.75rem" }}>
                    {["✅ Crear torneos ilimitados","✅ Gestión de plantel con stats FIFA","✅ Fixture automático","✅ Estadísticas detalladas","✅ Notificaciones por WhatsApp","✅ Soporte dedicado"].map((b,i) => (
                      <div key={i} style={{ color:text, fontSize:"0.88rem" }}>{b}</div>
                    ))}
                  </div>

                  {/* Métodos de pago */}
                  <div style={{ marginBottom:"1.25rem" }}>
                    <div style={{ fontSize:"0.72rem", fontWeight:700, textTransform:"uppercase", color:subtext, marginBottom:"10px", letterSpacing:"0.05em" }}>Elegí cómo pagar</div>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px" }}>
                      {[
                        { label:"MercadoPago", icon:"💳", color:"#009ee3" },
                        { label:"Transferencia", icon:"🏦", color:"#4caf87" },
                        { label:"Efectivo", icon:"💵", color:"#f59e0b" },
                        { label:"Otro medio", icon:"📱", color:"#8b5cf6" },
                      ].map((m,i) => (
                        <button key={i} onClick={() => setPasoModal(2)}
                          style={{ padding:"12px", borderRadius:"10px", border:`1.5px solid ${border}`, background:darkMode?"#1a1a2e":"#f8faf9", cursor:"pointer", display:"flex", alignItems:"center", gap:"8px", color:text, fontWeight:600, fontSize:"0.85rem", transition:"all 0.15s" }}
                          onMouseEnter={e => { e.currentTarget.style.borderColor=m.color; e.currentTarget.style.background=m.color+"15"; }}
                          onMouseLeave={e => { e.currentTarget.style.borderColor=border; e.currentTarget.style.background=darkMode?"#1a1a2e":"#f8faf9"; }}>
                          <span style={{ fontSize:"1.2rem" }}>{m.icon}</span>{m.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {modalPago === "upgrade" && pasoModal === 2 && (
                <>
                  <div style={{ textAlign:"center", marginBottom:"1.5rem" }}>
                    <div style={{ fontSize:"3rem", marginBottom:"8px" }}>📲</div>
                    <div style={{ fontWeight:700, color:text, fontSize:"1rem", marginBottom:"8px" }}>Último paso</div>
                    <p style={{ color:subtext, fontSize:"0.88rem", lineHeight:1.6 }}>
                      Realizá el pago de <strong style={{ color:text }}>$12.990</strong> y envianos el comprobante por WhatsApp. Activamos tu cuenta Manager en minutos.
                    </p>
                  </div>
                  <button onClick={() => confirmarPorWhatsApp("upgrade")}
                    style={{ width:"100%", padding:"13px", background:"#25d366", border:"none", borderRadius:"12px", fontWeight:800, cursor:"pointer", color:"white", fontSize:"0.95rem", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", marginBottom:"10px" }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/></svg>
                    Enviar comprobante por WhatsApp
                  </button>
                  <button onClick={() => setPasoModal(1)} style={{ width:"100%", padding:"10px", background:"transparent", border:`1.5px solid ${border}`, borderRadius:"10px", color:subtext, fontWeight:600, cursor:"pointer", fontSize:"0.85rem" }}>
                    ← Volver a métodos de pago
                  </button>
                </>
              )}

              {modalPago === "downgrade" && (
                <>
                  <p style={{ color:subtext, fontSize:"0.88rem", lineHeight:1.6, marginBottom:"1.5rem" }}>
                    Al pasar a plan <strong style={{ color:text }}>Jugador</strong> perderás acceso a la creación de torneos y gestión de plantel. Tus datos se conservarán.
                  </p>
                  <button onClick={() => confirmarPorWhatsApp("downgrade")}
                    style={{ width:"100%", padding:"12px", background:"#25d366", border:"none", borderRadius:"12px", fontWeight:700, cursor:"pointer", color:"white", fontSize:"0.9rem", display:"flex", alignItems:"center", justifyContent:"center", gap:"8px", marginBottom:"10px" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893A11.821 11.821 0 0020.885 3.488"/></svg>
                    Confirmar por WhatsApp
                  </button>
                  <button onClick={cerrarModalPago} style={{ width:"100%", padding:"10px", background:"transparent", border:`1.5px solid ${border}`, borderRadius:"10px", color:subtext, fontWeight:600, cursor:"pointer", fontSize:"0.85rem" }}>
                    Cancelar
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PrivacidadToggle({ torneo, darkMode, border, text, subtext, accent, accentText }) {
  const [publico, setPublico] = useState(torneo.publico !== false);
  const [guardando, setGuardando] = useState(false);

  const toggle = async () => {
    setGuardando(true);
    const nuevoValor = !publico;
    try {
      await updateDoc(doc(db, "torneos", torneo.id), { publico: nuevoValor });
      setPublico(nuevoValor);
    } catch (e) { console.error(e); }
    setGuardando(false);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: darkMode ? "#1a1a2e" : "#f8faf9", borderRadius: "10px", border: `1px solid ${border}` }}>
      <div>
        <div style={{ color: text, fontWeight: 600, fontSize: "0.9rem" }}>{torneo.nombre}</div>
        <div style={{ color: publico ? accentText : subtext, fontSize: "0.75rem", marginTop: "2px" }}>
          {publico ? "🌐 Público — el link funciona" : "🔒 Privado — link desactivado"}
        </div>
      </div>
      <div onClick={guardando ? null : toggle}
        style={{ width: "48px", height: "24px", borderRadius: "100px", background: publico ? accent : (darkMode ? "#2a2a3d" : "#333"), position: "relative", cursor: guardando ? "not-allowed" : "pointer", transition: "background 0.3s", flexShrink: 0, boxShadow: publico ? `0 0 10px ${accent}55` : "none" }}>
        <div style={{ position: "absolute", top: "3px", left: publico ? "26px" : "3px", width: "18px", height: "18px", borderRadius: "50%", background: "white", transition: "left 0.3s" }} />
      </div>
    </div>
  );
}