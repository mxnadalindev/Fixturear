import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase/config";
import "./App.css";
import { ThemeProvider } from "./ThemeContext";

import HomePage              from "./pages/HomePage";
import LoginPage             from "./pages/LoginPage";
import RegistroPage          from "./pages/RegistroPage";
import CrearTorneoPage       from "./pages/CrearTorneoPage";
import MisTorneosPage        from "./pages/MisTorneosPage";
import CrearPartidoPage      from "./pages/CrearPartidoPage";
import MisPartidosPage       from "./pages/MisPartidosPage";
import FixturePage           from "./pages/FixturePage";
import EstadisticasPage      from "./pages/EstadisticasPage";
import EstadisticasTorneoPage from "./pages/EstadisticasTorneoPage";
import ConfiguracionPage     from "./pages/ConfiguracionPage";
import JugadoresPage         from "./pages/JugadoresPage";
import NotificacionesPage    from "./pages/NotificacionesPage";
import ExplorarTorneoPage    from "./pages/ExplorarTorneoPage";
import Layout               from "./pages/Layout";
import MundialPage           from "./pages/MundialPage";

function Cargando() {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", fontFamily:"sans-serif", background:"#0d2233", color:"#00e5a0", fontSize:"1rem", fontWeight:600, gap:"10px" }}>
      <span style={{ fontSize:"1.5rem" }}>⚽</span> Cargando...
    </div>
  );
}

function App() {
  const [user,     setUser]     = useState(null);
  const [rol,      setRol]      = useState(localStorage.getItem("rol") || null);
  const [cargando, setCargando] = useState(true);
  const [photoURL, setPhotoURL] = useState(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const snap = await getDoc(doc(db, "usuarios", u.uid));
          if (snap.exists()) {
            const rolFirestore = snap.data().rol || "jugador";
            setRol(rolFirestore);
            localStorage.setItem("rol", rolFirestore);
            if (snap.data().photoURL) setPhotoURL(snap.data().photoURL);
          } else {
            setRol("jugador");
            localStorage.setItem("rol", "jugador");
          }
        } catch {
          const rolGuardado = localStorage.getItem("rol") || "jugador";
          setRol(rolGuardado);
        }
      } else {
        setRol(null);
        localStorage.removeItem("rol");
        localStorage.removeItem("savedEmail");
      }
      setCargando(false);
    });
    return unsub;
  }, []);

  if (cargando)           return <Cargando />;
  if (cargando && !localStorage.getItem("rol")) return <Cargando />;
  if (user && rol===null && !localStorage.getItem("rol")) return <Cargando />;

  // Merge photoURL from Firestore into user object for all pages
  const userConFoto = user ? { ...user, photoURL: photoURL || user.photoURL } : null;

  return (
    <ThemeProvider>
    <BrowserRouter>
      <Routes>

        {/* ── Públicas ── */}
        <Route path="/"         element={<HomePage />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/registro" element={
          !user ? <RegistroPage /> :
          <Navigate to={rol==="manager" ? "/mis-torneos" : "/mis-partidos"} />
        } />

        {/* ── Solo Manager ── */}
        <Route path="/mis-torneos" element={
          !user             ? <Navigate to="/login" /> :
          rol==="manager"   ? <MisTorneosPage user={userConFoto} /> :
                              <Navigate to="/mis-partidos" />
        } />
        <Route path="/crear-torneo" element={
          !user           ? <Navigate to="/login" /> :
          rol==="manager" ? <CrearTorneoPage user={userConFoto} /> :
                            <Navigate to="/mis-partidos" />
        } />
        <Route path="/fixture/:id" element={
          !user           ? <Navigate to="/login" /> :
          rol==="manager" ? <FixturePage user={userConFoto} /> :
                            <Navigate to="/mis-partidos" />
        } />
        <Route path="/jugadores" element={
          !user           ? <Navigate to="/login" /> :
          rol==="manager" ? <JugadoresPage user={userConFoto} /> :
                            <Navigate to="/mis-partidos" />
        } />
        <Route path="/estadisticas-torneo/:id" element={
          !user           ? <Navigate to="/login" /> :
          rol==="manager" ? <EstadisticasTorneoPage user={userConFoto} /> :
                            <Navigate to="/mis-partidos" />
        } />
        <Route path="/explorar-torneo" element={
          !user ? <Navigate to="/login" /> :
          <ExplorarTorneoPage user={userConFoto} rol={rol} />
        } />

        {/* ── Compartidas ── */}
        <Route path="/buscar-partido"   element={!user ? <Navigate to="/login" /> : <MisPartidosPage   user={userConFoto} rol={rol} />} />
        <Route path="/crear-partido"    element={!user ? <Navigate to="/login" /> : <CrearPartidoPage  user={userConFoto} rol={rol} />} />
        <Route path="/mis-partidos"     element={!user ? <Navigate to="/login" /> : <MisPartidosPage   user={userConFoto} rol={rol} />} />
        <Route path="/estadisticas"     element={!user ? <Navigate to="/login" /> : <EstadisticasPage  user={userConFoto} rol={rol} />} />
        <Route path="/mis-estadisticas" element={!user ? <Navigate to="/login" /> : <EstadisticasPage  user={userConFoto} rol={rol} />} />
        <Route path="/notificaciones"   element={!user ? <Navigate to="/login" /> : <NotificacionesPage user={userConFoto} rol={rol} />} />

        {/* ConfiguracionPage recibe darkMode Y setDarkMode */}
        <Route path="/configuracion" element={
          !user ? <Navigate to="/login" /> :
          <ConfiguracionPage user={userConFoto} rol={rol} setUser={setUser} setPhotoURL={setPhotoURL} />
        } />

        {/* ── Mundial ── */}
        <Route path="/mundial" element={
          !user ? <Navigate to="/login" /> : <MundialPage user={userConFoto} rol={rol} />
        } />

        {/* Fallback */}
        <Route path="*" element={
          !user ? <Navigate to="/login" /> :
          <Navigate to={rol==="manager" ? "/mis-torneos" : "/mis-partidos"} />
        } />

      </Routes>
    </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;