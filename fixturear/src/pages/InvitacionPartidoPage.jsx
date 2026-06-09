import React, { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { useNavigate, useParams } from "react-router-dom";

export default function InvitacionPartidoPage({ user }) {
  const { partidoId } = useParams();
  const [partido, setPartido] = useState(null);
  const [cargando, setCargando] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const cargar = async () => {
      try {
        const snap = await getDoc(doc(db, "partidos", partidoId));
        if (snap.exists()) setPartido({ id: snap.id, ...snap.data() });
      } catch (e) {
        console.error(e);
      }
      setCargando(false);
    };
    cargar();
  }, [partidoId]);

  // ── Loading ──
  if (cargando)
    return (
      <div style={{
        minHeight: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: "#0d2233",
      }}>
        <p style={{ color: "#00e5a0", fontWeight: 700 }}>Cargando invitación...</p>
      </div>
    );

  // ── No encontrado ──
  if (!partido)
    return (
      <div style={{
        minHeight: "100vh", display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", background: "#0d2233", gap: "1rem",
      }}>
        <div style={{ fontSize: "3rem" }}>❌</div>
        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "1rem" }}>
          No se encontró la invitación.
        </p>
        <button onClick={() => navigate("/")} style={{
          background: "#00e5a0", border: "none", padding: "10px 24px",
          borderRadius: "10px", fontWeight: 700, cursor: "pointer", fontSize: "0.95rem",
        }}>Ir al inicio</button>
      </div>
    );

  const jugadoresLocal  = partido.jugadoresLocal  || [];
  const jugadoresVisita = partido.jugadoresVisita || [];
  const maxJugadores    = Math.max(jugadoresLocal.length, jugadoresVisita.length);

  return (
    <div style={{ minHeight: "100vh", background: "#f8faf9" }}>

      {/* ── Navbar ── */}
      <div style={{
        position: "fixed", top: 0, left: 0, right: 0, height: "64px",
        background: "rgba(13,34,51,0.95)",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 2rem", zIndex: 100,
      }}>
        <span style={{ color: "white", fontWeight: 800, fontSize: "1.2rem" }}>
          ⚽ FixtureAR
        </span>
        <div style={{ display: "flex", gap: "12px" }}>
          {user ? (
            <button onClick={() => navigate(user ? "/mis-partidos" : "/")} style={{
              background: "transparent", border: "1px solid rgba(255,255,255,0.4)",
              color: "white", padding: "8px 20px", borderRadius: "8px",
              cursor: "pointer", fontSize: "0.85rem", fontWeight: 600, letterSpacing: "0.05em",
            }}>MIS PARTIDOS</button>
          ) : (
            <>
              <button onClick={() => navigate("/login")} style={{
                background: "transparent", border: "1px solid rgba(255,255,255,0.4)",
                color: "white", padding: "8px 20px", borderRadius: "8px",
                cursor: "pointer", fontSize: "0.85rem", fontWeight: 600, letterSpacing: "0.05em",
              }}>INICIAR SESIÓN</button>
              <button onClick={() => navigate("/registro")} style={{
                background: "#00e5a0", border: "none",
                color: "#0d1f18", padding: "8px 20px", borderRadius: "8px",
                cursor: "pointer", fontSize: "0.85rem", fontWeight: 700, letterSpacing: "0.05em",
              }}>REGISTRATE</button>
            </>
          )}
        </div>
      </div>

      {/* ── Fondo cancha ── */}
      <div style={{
        position: "fixed", inset: 0, zIndex: 0,
        background: `
          linear-gradient(rgba(13,34,51,0.55), rgba(13,34,51,0.55)),
          url('https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1600&q=80')
          center/cover no-repeat
        `,
      }} />

      {/* ── Contenido centrado ── */}
      <div style={{
        position: "relative", zIndex: 10,
        minHeight: "100vh", paddingTop: "64px",
        display: "flex", alignItems: "center", justifyContent: "center",
        padding: "80px 1rem 2rem",
      }}>

        {/* ── Modal / Card ── */}
        <div style={{
          width: "100%", maxWidth: "480px",
          background: "white", borderRadius: "20px",
          overflow: "hidden",
          boxShadow: "0 24px 80px rgba(0,0,0,0.4)",
          animation: "cardIn 0.4s cubic-bezier(.17,.67,.35,1.2) forwards",
        }}>
          <style>{`
            @keyframes cardIn {
              from { opacity:0; transform:translateY(40px) scale(0.97); }
              to   { opacity:1; transform:translateY(0)    scale(1); }
            }
          `}</style>

          {/* ── Header verde ── */}
          <div style={{
            background: "linear-gradient(135deg, #0d2233, #1a3a52)",
            padding: "1.75rem 1.5rem 1.25rem",
            textAlign: "center",
            borderBottom: "3px solid #00e5a0",
          }}>
            <div style={{ fontSize: "2.4rem", marginBottom: "0.4rem" }}>🎉</div>
            <div style={{
              fontSize: "1.1rem", fontWeight: 900, color: "#00e5a0",
              textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "4px",
            }}>¡Felicidades!</div>
            <div style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.95rem", fontWeight: 600 }}>
              ¡Te invitaron a un partido!
            </div>
          </div>

          {/* ── Equipos ── */}
          <div style={{
            background: "#f8faf9", padding: "1rem 1.5rem",
            borderBottom: "1px solid #e8f0ec",
            textAlign: "center",
          }}>
            <div style={{
              fontWeight: 800, fontSize: "1rem", color: "#0d2233", letterSpacing: "0.01em",
            }}>
              {partido.equipoLocal || "Equipo Local"}
              <span style={{ color: "#00e5a0", margin: "0 10px", fontWeight: 900 }}>vs</span>
              {partido.equipoVisita || "Equipo Visita"}
            </div>
          </div>

          {/* ── Cuerpo ── */}
          <div style={{ padding: "1.25rem 1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>

            {/* Fecha y hora */}
            <div style={{ borderBottom: "1px solid #e8f0ec", paddingBottom: "0.9rem" }}>
              <div style={{
                fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.1em", color: "#94a39b", marginBottom: "4px",
              }}>Fecha y hora</div>
              <div style={{ fontWeight: 600, color: "#0d2233", fontSize: "0.95rem" }}>
                📅 {partido.fecha || "A confirmar"} · {partido.hora || ""}
              </div>
            </div>

            {/* Ubicación */}
            <div style={{ borderBottom: "1px solid #e8f0ec", paddingBottom: "0.9rem" }}>
              <div style={{
                fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase",
                letterSpacing: "0.1em", color: "#94a39b", marginBottom: "4px",
              }}>Ubicación</div>
              <div style={{ fontWeight: 600, color: "#0d2233", fontSize: "0.95rem" }}>
                📍 {partido.ubicacion || "A confirmar"}
              </div>
            </div>

            {/* Jugadores */}
            {maxJugadores > 0 && (
              <div>
                <div style={{
                  fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase",
                  letterSpacing: "0.1em", color: "#94a39b", marginBottom: "8px",
                }}>Jugadores</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 16px" }}>
                  {Array.from({ length: maxJugadores }).map((_, i) => (
                    <React.Fragment key={i}>
                      {jugadoresLocal[i] && (
                        <div style={{ fontSize: "0.82rem", color: "#0d2233", padding: "3px 0" }}>
                          {jugadoresLocal[i]}
                        </div>
                      )}
                      {jugadoresVisita[i] && (
                        <div style={{ fontSize: "0.82rem", color: "#0d2233", padding: "3px 0" }}>
                          {jugadoresVisita[i]}
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {/* Mensaje motivacional */}
            <div style={{
              textAlign: "center", fontWeight: 800, fontSize: "1.05rem",
              color: "#2d7a5f", paddingTop: "0.25rem",
            }}>
              ¡A ganar! ⚽
            </div>

            {/* CTAs */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "4px" }}>
              {user ? (
                <button onClick={() => navigate("/mis-partidos")} style={{
                  width: "100%", padding: "13px",
                  background: "linear-gradient(135deg, #00e5a0, #4caf87)",
                  border: "none", borderRadius: "12px",
                  fontWeight: 800, fontSize: "0.95rem",
                  color: "#0d1f18", cursor: "pointer",
                  boxShadow: "0 4px 16px rgba(0,229,160,0.35)",
                }}>
                  Ver mis partidos
                </button>
              ) : (
                <>
                  <button onClick={() => navigate("/registro")} style={{
                    width: "100%", padding: "13px",
                    background: "linear-gradient(135deg, #00e5a0, #4caf87)",
                    border: "none", borderRadius: "12px",
                    fontWeight: 800, fontSize: "0.95rem",
                    color: "#0d1f18", cursor: "pointer",
                    boxShadow: "0 4px 16px rgba(0,229,160,0.35)",
                  }}>
                    Registrarme en FixtureAR
                  </button>
                  <button onClick={() => navigate("/login")} style={{
                    width: "100%", padding: "13px",
                    background: "transparent",
                    border: "2px solid #e8f0ec", borderRadius: "12px",
                    fontWeight: 700, fontSize: "0.95rem",
                    color: "#94a39b", cursor: "pointer",
                  }}>
                    Ya tengo cuenta — Iniciar sesión
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}