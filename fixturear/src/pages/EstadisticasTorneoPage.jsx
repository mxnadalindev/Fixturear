import React, { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { useNavigate } from "react-router-dom";
import { useDarkMode } from "../ThemeContext";

export default function EstadisticasPage({ user,  rol }) {
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();
  const bg      = darkMode ? "#0d0d1a" : "#f8faf9";
  const card    = darkMode ? "#13131f" : "white";
  const border  = darkMode ? "#2a2a3d" : "#e8f0ec";
  const text    = darkMode ? "#f0f0ff" : "#0d1f18";
  const subtext = darkMode ? "#6b6b8a" : "#94a39b";
  const navBg   = darkMode ? "rgba(13,13,26,0.97)" : "rgba(13,34,51,0.97)";
  const sidebarBg = darkMode ? "#0a0a16" : "#0d2233";

  const [torneos, setTorneos] = useState([]);
  const [cargando, setCargando] = useState(true);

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
    { icon: "⚙️", label: "Configuración",     path: "/configuracion" },
  ];

  useEffect(() => {
    const cargar = async () => {
      try {
        const q = query(collection(db, "torneos"), where("uid", "==", user.uid));
        const snap = await getDocs(q);
        setTorneos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) { console.error(e); }
      setCargando(false);
    };
    cargar();
  }, [user]);

  const handleLogout = async () => { await signOut(auth); navigate("/"); };

  const contarPartidos = (rounds = []) =>
    rounds.reduce((s, r) => s + (Array.isArray(r) ? r : r.partidos || []).filter(p => p.golLocal !== null && p.golLocal !== undefined).length, 0);

  const contarGoles = (rounds = []) =>
    rounds.reduce((s, r) => s + (Array.isArray(r) ? r : r.partidos || []).reduce((ss, p) => ss + (p.golLocal ?? 0) + (p.golVisita ?? 0), 0), 0);

  const tieneStats = (t) => t.jugadores && Object.keys(t.jugadores).length > 0;

  return (
    <div style={{ minHeight: "100vh", background: bg, transition: "background 0.3s" }}>
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: "64px", background: navBg, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2rem", zIndex: 100 }}>
        <span style={{ color: "white", fontWeight: 800, fontSize: "1.2rem" }}>⚽ FixtureAR</span>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button onClick={() => navigate("/")} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.4)", color: "white", padding: "8px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600 }}>INICIO</button>
          <button onClick={handleLogout} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.4)", color: "white", padding: "8px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600 }}>CERRAR SESIÓN</button>
        </div>
      </div>

      <div style={{ display: "flex", paddingTop: "64px" }}>
        <div style={{ width: "200px", minHeight: "calc(100vh - 64px)", background: sidebarBg, position: "fixed", top: "64px", left: 0, padding: "1.5rem 0.75rem", display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "1.25rem", paddingBottom: "1rem", borderBottom: `1px solid ${darkMode ? border : "rgba(255,255,255,0.1)"}` }}>
            <div style={{ width: "64px", height: "64px", borderRadius: "50%", overflow: "hidden", marginBottom: "0.5rem", border: "2px solid rgba(0,229,160,0.5)", background: darkMode ? "#1a1a2e" : "#1a3a52", display: "flex", alignItems: "center", justifyContent: "center" }}>
              {user?.photoURL ? <img src={user.photoURL} alt="perfil" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <span style={{ fontSize: "1.8rem" }}>👤</span>}
            </div>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.8rem", fontWeight: 600, textAlign: "center" }}>{user?.displayName || "Manager"}</span>
            <span style={{ color: darkMode ? "#a78bfa" : "rgba(255,255,255,0.4)", fontSize: "0.7rem", marginTop: "2px" }}>{rol === 'manager' ? 'Manager' : 'Jugador'}</span>
          </div>
          {menuItems.map((item, i) => {
            const isActive = window.location.pathname === item.path;
            return (
              <div key={i} onClick={() => navigate(item.path)} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 12px", borderRadius: "8px", color: isActive ? (darkMode ? "#a78bfa" : "#00e5a0") : "rgba(255,255,255,0.7)", cursor: "pointer", fontSize: "0.8rem", fontWeight: isActive ? 700 : 400, background: isActive ? (darkMode ? "rgba(124,58,237,0.15)" : "rgba(0,229,160,0.15)") : "transparent", textTransform: "uppercase", letterSpacing: "0.04em", transition: "background 0.15s" }}>
                <span style={{ fontSize: "0.9rem" }}>{item.icon}</span>{item.label}
              </div>
            );
          })}
        </div>

        <main style={{ flex: 1, marginLeft: "200px", padding: "2rem", background: bg }}>
          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontWeight: 800, fontSize: "1.8rem", marginBottom: "4px", color: text }}>📊 Mis Estadísticas</h1>
            <p style={{ color: subtext, fontSize: "0.9rem" }}>Seleccioná un torneo para ver sus estadísticas detalladas</p>
          </div>

          {cargando ? (
            <p style={{ color: subtext }}>Cargando torneos...</p>
          ) : torneos.length === 0 ? (
            <div style={{ background: card, borderRadius: "16px", border: `1px solid ${border}`, padding: "4rem", textAlign: "center" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📊</div>
              <h3 style={{ fontWeight: 700, marginBottom: "8px", color: text }}>No tenés torneos todavía</h3>
              <p style={{ color: subtext, marginBottom: "1.5rem", fontSize: "0.9rem" }}>Creá un torneo y simulá los partidos para ver estadísticas</p>
              <button onClick={() => navigate("/crear-torneo")} style={{ background: "#00e5a0", border: "none", padding: "12px 24px", borderRadius: "10px", fontWeight: 700, cursor: "pointer", color: "#0d2233" }}>Crear torneo</button>
            </div>
          ) : (
            <div style={{ display: "grid", gap: "12px" }}>
              {torneos.map(t => {
                const partidos = contarPartidos(t.rounds || []);
                const goles    = contarGoles(t.rounds || []);
                const stats    = tieneStats(t);
                return (
                  <div key={t.id} style={{ background: card, borderRadius: "16px", border: `1px solid ${border}`, padding: "1.25rem 1.5rem", display: "flex", alignItems: "center", gap: "1.25rem", transition: "box-shadow 0.2s" }}
                    onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 20px rgba(0,0,0,0.12)"}
                    onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}>
                    <div style={{ width: "52px", height: "52px", borderRadius: "12px", background: darkMode ? "#1a1a2e" : "#0d2233", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem", flexShrink: 0 }}>
                      {t.deporte?.includes("Fútbol") ? "⚽" : t.deporte?.includes("Básquet") ? "🏀" : "🏆"}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "4px", color: text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{t.nombre}</div>
                      <div style={{ color: subtext, fontSize: "0.82rem" }}>{t.deporte} · {t.sede} · {t.fechaInicio}</div>
                    </div>
                    <div style={{ display: "flex", gap: "1.5rem", flexShrink: 0 }}>
                      {[{ label:"Equipos", value:t.equipos?.length||0 }, { label:"Partidos", value:partidos }, { label:"Goles", value:goles }].map((s,i) => (
                        <div key={i} style={{ textAlign: "center" }}>
                          <div style={{ fontWeight: 800, fontSize: "1.2rem", color: text }}>{s.value}</div>
                          <div style={{ fontSize: "0.7rem", color: subtext, textTransform: "uppercase", fontWeight: 600 }}>{s.label}</div>
                        </div>
                      ))}
                    </div>
                    <button onClick={() => navigate(`/estadisticas-torneo/${t.id}`)} disabled={!stats}
                      style={{ padding: "10px 20px", background: stats ? "linear-gradient(135deg,#8b5cf6,#6d28d9)" : (darkMode ? "#1a1a2e" : "#e8f0ec"), border: "none", borderRadius: "10px", color: stats ? "white" : subtext, fontWeight: 700, cursor: stats ? "pointer" : "not-allowed", fontSize: "0.88rem", whiteSpace: "nowrap", flexShrink: 0 }}>
                      {stats ? "📊 Ver stats" : "⚡ Sin datos"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}