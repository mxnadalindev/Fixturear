import React, { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { useNavigate } from "react-router-dom";

export default function BuscarPartidoPage({ user }) {
  const [torneos, setTorneos] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroDeporte, setFiltroDeporte] = useState("Todos");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [cargando, setCargando] = useState(true);
  const navigate = useNavigate();

  const menuItems = [
    { icon: "🔍", label: "Explorar Torneo", path: "/explorar-torneo" },
    { icon: "➕", label: "Crear Torneo", path: "/crear-torneo" },
    { icon: "🏆", label: "Mis Torneos", path: "/mis-torneos" },
    { icon: "🔎", label: "Buscar Partido", path: "/buscar-partido" },
    { icon: "⚡", label: "Crear Partido", path: "/crear-partido" },
    { icon: "📅", label: "Mis Partidos", path: "/mis-partidos" },
    { icon: "📊", label: "Mis Estadísticas", path: "/mis-estadisticas" },
    { icon: "🔔", label: "Notificaciones", path: "/notificaciones" },
    { icon: "⚙️", label: "Configuración", path: "/configuracion" },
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

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  // Extraer todos los partidos de todos los torneos
  function generarFixtureLocal(equipos) {
  const rounds = [];
  let ronda = [...equipos];
  while (ronda.length > 1) {
    const partidos = [];
    for (let i = 0; i < ronda.length; i += 2) {
      if (ronda[i + 1]) partidos.push({ local: ronda[i], visita: ronda[i + 1], golLocal: null, golVisita: null });
    }
    rounds.push(partidos);
    ronda = partidos.map(p => p.local);
  }
  return rounds;
}

const todosLosPartidos = torneos.flatMap(torneo => {
  // Usa rounds guardados, o los genera desde los equipos
  const rounds = torneo.rounds || (torneo.equipos?.length > 1 ? generarFixtureLocal(torneo.equipos) : []);
  if (!rounds || rounds.length === 0) return [];
  return rounds.flatMap((ronda, ri) =>
    ronda.map((partido, pi) => ({
      ...partido,
      torneoNombre: torneo.nombre,
      torneoId: torneo.id,
      deporte: torneo.deporte,
      sede: torneo.sede,
      ronda: ri,
      partidoIdx: pi,
      estado: partido.golLocal !== null && partido.golLocal !== undefined ? "Jugado" : "Pendiente",
    }))
  );
});

  const deportes = ["Todos", ...new Set(torneos.map(t => t.deporte).filter(Boolean))];

  const partidosFiltrados = todosLosPartidos.filter(p => {
    const matchBusqueda = busqueda === "" ||
      p.local?.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.visita?.toLowerCase().includes(busqueda.toLowerCase()) ||
      p.torneoNombre?.toLowerCase().includes(busqueda.toLowerCase());
    const matchDeporte = filtroDeporte === "Todos" || p.deporte === filtroDeporte;
    const matchEstado = filtroEstado === "Todos" || p.estado === filtroEstado;
    return matchBusqueda && matchDeporte && matchEstado;
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f8faf9", fontFamily: "sans-serif" }}>

      {/* Navbar */}
      <div style={{ position: "fixed", top: 0, left: 0, right: 0, height: "64px", background: "rgba(13,34,51,0.95)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2rem", zIndex: 100 }}>
        <span style={{ color: "white", fontWeight: 800, fontSize: "1.2rem" }}>⚽ FixtureAR</span>
        <div style={{ display: "flex", gap: "12px" }}>
          <button onClick={() => navigate("/")} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.4)", color: "white", padding: "8px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600, letterSpacing: "0.05em" }}>INICIO</button>
          <button onClick={handleLogout} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.4)", color: "white", padding: "8px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "0.85rem", fontWeight: 600, letterSpacing: "0.05em" }}>CERRAR SESIÓN</button>
        </div>
      </div>

      <div style={{ display: "flex", paddingTop: "64px" }}>

        {/* Sidebar */}
        <div style={{ width: "200px", minHeight: "calc(100vh - 64px)", background: "#0d2233", position: "fixed", top: "64px", left: 0, padding: "1.5rem 0.75rem", display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "1.25rem", paddingBottom: "1rem", borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
            <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#1a3a52", border: "2px solid rgba(0,229,160,0.5)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "0.5rem" }}>
              {user?.photoURL ? <img src={user.photoURL} alt="perfil" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} /> : <span style={{ fontSize: "1.8rem" }}>👤</span>}
            </div>
            <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.8rem", fontWeight: 600, textAlign: "center" }}>{user?.displayName || "Manager"}</span>
            <span style={{ color: "rgba(255,255,255,0.4)", fontSize: "0.7rem", marginTop: "2px" }}>MANAGER</span>
          </div>
          {menuItems.map((item, i) => {
            const isActive = window.location.pathname === item.path;
            return (
              <div key={i} onClick={() => navigate(item.path)} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "9px 12px", borderRadius: "8px", color: isActive ? "#00e5a0" : "rgba(255,255,255,0.7)", cursor: "pointer", fontSize: "0.8rem", fontWeight: isActive ? 700 : 400, background: isActive ? "rgba(0,229,160,0.15)" : "transparent", textTransform: "uppercase", letterSpacing: "0.04em", transition: "background 0.15s" }}>
                <span>{item.icon}</span>{item.label}
              </div>
            );
          })}
        </div>

        {/* Contenido */}
        <main style={{ flex: 1, marginLeft: "200px", padding: "2rem" }}>

          {/* Header */}
          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontWeight: 800, fontSize: "1.8rem", marginBottom: "4px" }}>Buscar Partido</h1>
            <p style={{ color: "#94a39b", fontSize: "0.9rem" }}>
              Buscá partidos dentro de tus torneos creados
            </p>
          </div>

          {/* Barra de búsqueda */}
          <div style={{ background: "white", borderRadius: "16px", border: "1px solid #e8f0ec", padding: "1.5rem", marginBottom: "1.5rem" }}>
            <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>

              {/* Input búsqueda */}
              <div style={{ flex: 1, position: "relative", minWidth: "200px" }}>
                <span style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", fontSize: "1rem", color: "#94a39b" }}>🔍</span>
                <input
                  value={busqueda}
                  onChange={e => setBusqueda(e.target.value)}
                  placeholder="Buscar por equipo o torneo..."
                  style={{ width: "100%", padding: "11px 14px 11px 40px", borderRadius: "10px", border: "1.5px solid #e8f0ec", fontSize: "0.95rem", outline: "none", boxSizing: "border-box", fontFamily: "sans-serif" }}
                  onFocus={e => e.target.style.borderColor = "#00e5a0"}
                  onBlur={e => e.target.style.borderColor = "#e8f0ec"}
                />
              </div>

              {/* Filtro deporte */}
              <select
                value={filtroDeporte}
                onChange={e => setFiltroDeporte(e.target.value)}
                style={{ padding: "11px 14px", borderRadius: "10px", border: "1.5px solid #e8f0ec", fontSize: "0.9rem", outline: "none", cursor: "pointer", background: "white", color: "#0d1f18" }}>
                {deportes.map(d => <option key={d}>{d}</option>)}
              </select>

              {/* Filtro estado */}
              <select
                value={filtroEstado}
                onChange={e => setFiltroEstado(e.target.value)}
                style={{ padding: "11px 14px", borderRadius: "10px", border: "1.5px solid #e8f0ec", fontSize: "0.9rem", outline: "none", cursor: "pointer", background: "white", color: "#0d1f18" }}>
                <option>Todos</option>
                <option>Pendiente</option>
                <option>Jugado</option>
              </select>

              {/* Limpiar */}
              {(busqueda || filtroDeporte !== "Todos" || filtroEstado !== "Todos") && (
                <button
                  onClick={() => { setBusqueda(""); setFiltroDeporte("Todos"); setFiltroEstado("Todos"); }}
                  style={{ padding: "11px 16px", background: "transparent", border: "1.5px solid #e8f0ec", borderRadius: "10px", cursor: "pointer", color: "#94a39b", fontSize: "0.85rem", fontWeight: 600, transition: "all 0.2s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#e53935"; e.currentTarget.style.color = "#e53935"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#e8f0ec"; e.currentTarget.style.color = "#94a39b"; }}>
                  ✕ Limpiar
                </button>
              )}
            </div>

            {/* Contador resultados */}
            <div style={{ marginTop: "1rem", fontSize: "0.82rem", color: "#94a39b" }}>
              {cargando ? "Cargando partidos..." : `${partidosFiltrados.length} partido${partidosFiltrados.length !== 1 ? "s" : ""} encontrado${partidosFiltrados.length !== 1 ? "s" : ""}`}
              {todosLosPartidos.length > 0 && ` de ${todosLosPartidos.length} en total`}
            </div>
          </div>

          {/* Resultados */}
          {cargando ? (
            <p style={{ color: "#94a39b" }}>Cargando torneos...</p>
          ) : torneos.length === 0 ? (
            <div style={{ background: "white", borderRadius: "16px", border: "1px solid #e8f0ec", textAlign: "center", padding: "4rem" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🏆</div>
              <h3 style={{ fontWeight: 700, marginBottom: "8px", color: "#0d1f18" }}>No tenés torneos todavía</h3>
              <p style={{ color: "#94a39b", marginBottom: "1.5rem", fontSize: "0.9rem" }}>Creá un torneo para ver los partidos acá</p>
              <button onClick={() => navigate("/crear-torneo")} style={{ background: "#00e5a0", border: "none", padding: "12px 24px", borderRadius: "10px", fontWeight: 700, cursor: "pointer", fontSize: "0.9rem", color: "#000" }}>
                Crear torneo
              </button>
            </div>
          ) : partidosFiltrados.length === 0 ? (
            <div style={{ background: "white", borderRadius: "16px", border: "1px solid #e8f0ec", textAlign: "center", padding: "4rem" }}>
              <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🔍</div>
              <h3 style={{ fontWeight: 700, marginBottom: "8px", color: "#0d1f18" }}>No se encontraron partidos</h3>
              <p style={{ color: "#94a39b", fontSize: "0.9rem" }}>Probá con otro nombre de equipo o cambiá los filtros</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {partidosFiltrados.map((p, i) => (
                <div key={i} style={{ background: "white", borderRadius: "14px", border: "1px solid #e8f0ec", padding: "1.25rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", transition: "all 0.2s", cursor: "pointer" }}
                  onClick={() => navigate(`/fixture/${p.torneoId}`)}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#00e5a0"; e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,229,160,0.1)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "#e8f0ec"; e.currentTarget.style.boxShadow = "none"; }}>

                  {/* Equipos */}
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: 1, minWidth: "200px" }}>
                    <div style={{ textAlign: "center", minWidth: "80px" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0d1f18" }}>{p.local}</div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                      {p.estado === "Jugado" ? (
                        <div style={{ background: "#00e5a0", color: "#000", fontWeight: 900, fontSize: "1rem", padding: "4px 14px", borderRadius: "100px" }}>
                          {p.golLocal} – {p.golVisita}
                        </div>
                      ) : (
                        <div style={{ background: "#f8faf9", border: "1px solid #e8f0ec", color: "#94a39b", fontWeight: 700, fontSize: "0.85rem", padding: "4px 14px", borderRadius: "100px" }}>
                          vs
                        </div>
                      )}
                    </div>
                    <div style={{ textAlign: "center", minWidth: "80px" }}>
                      <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#0d1f18" }}>{p.visita}</div>
                    </div>
                  </div>

                  {/* Info */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px", minWidth: "160px" }}>
                    <div style={{ fontSize: "0.78rem", color: "#94a39b" }}>
                      🏆 <span style={{ color: "#2d7a5f", fontWeight: 600 }}>{p.torneoNombre}</span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "#94a39b" }}>⚽ {p.deporte}</div>
                    {p.sede && <div style={{ fontSize: "0.78rem", color: "#94a39b" }}>📍 {p.sede}</div>}
                  </div>

                  {/* Estado */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{
                      padding: "5px 12px", borderRadius: "100px", fontSize: "0.75rem", fontWeight: 700,
                      background: p.estado === "Jugado" ? "rgba(0,229,160,0.12)" : "rgba(251,146,60,0.12)",
                      color: p.estado === "Jugado" ? "#2d7a5f" : "#ea580c",
                      border: p.estado === "Jugado" ? "1px solid rgba(0,229,160,0.3)" : "1px solid rgba(251,146,60,0.3)",
                    }}>
                      {p.estado === "Jugado" ? "✅ Jugado" : "⏳ Pendiente"}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "#94a39b" }}>Ver fixture →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}