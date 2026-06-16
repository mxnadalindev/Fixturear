import React, { useState, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase/config";
import "./App.css";
import { ThemeProvider } from "./ThemeContext";

import HomePage               from "./pages/HomePage";
import LoginPage              from "./pages/LoginPage";
import RegistroPage           from "./pages/RegistroPage";
import CrearTorneoPage        from "./pages/CrearTorneoPage";
import MisTorneosPage         from "./pages/MisTorneosPage";
import CrearPartidoPage       from "./pages/CrearPartidoPage";
import MisPartidosPage        from "./pages/MisPartidosPage";
import FixturePage            from "./pages/FixturePage";
import EstadisticasPage       from "./pages/EstadisticasPage";
import EstadisticasTorneoPage from "./pages/EstadisticasTorneoPage";
import ConfiguracionPage      from "./pages/ConfiguracionPage";
import JugadoresPage          from "./pages/JugadoresPage";
import NotificacionesPage     from "./pages/NotificacionesPage";
import ExplorarTorneoPage     from "./pages/ExplorarTorneoPage";
import Layout                 from "./pages/Layout";
import MundialPage            from "./pages/MundialPage";

function Cargando() {
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", fontFamily:"sans-serif", background:"#0d2233", color:"#00e5a0", fontSize:"1rem", fontWeight:600, gap:"10px" }}>
      <span style={{ fontSize:"1.5rem" }}>⚽</span> Cargando...
    </div>
  );
}

function App() {
  const [user,          setUser]          = useState(null);
  const [rol,           setRol]           = useState(localStorage.getItem("rol") || null);
  const [cargando,      setCargando]      = useState(true);
  const [photoURL,      setPhotoURL]      = useState(null);
  const [rolConfirmado, setRolConfirmado] = useState(!!localStorage.getItem("rol"));
  const uidCargadoRef = useRef(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {

      // Sin usuario — cerró sesión
      if (!u) {
        setUser(null);
        setRol(null);
        setRolConfirmado(false);
        setCargando(false);
        localStorage.removeItem("rol");
        localStorage.removeItem("savedEmail");
        uidCargadoRef.current = null;
        return;
      }

      setUser(u);

      // Si ya cargamos el rol para este uid, no volver a fetchear Firestore
      if (uidCargadoRef.current === u.uid) {
        setCargando(false);
        return;
      }

      // Primera vez — aplicar localStorage inmediatamente
      const rolGuardado = localStorage.getItem("rol");
      if (rolGuardado) {
        setRol(rolGuardado);
        setRolConfirmado(true);
      }

      // Verificar con Firestore (fuente de verdad)
      try {
        const snap = await getDoc(doc(db, "usuarios", u.uid));
        if (snap.exists()) {
          const rolFirestore = snap.data().rol || rolGuardado || "jugador";
          setRol(rolFirestore);
          setRolConfirmado(true);
          localStorage.setItem("rol", rolFirestore);
          if (snap.data().photoURL) setPhotoURL(snap.data().photoURL);
        } else {
          const rolFinal = rolGuardado || "jugador";
          setRol(rolFinal);
          setRolConfirmado(true);
          localStorage.setItem("rol", rolFinal);
        }
      } catch {
        const rolFinal = rolGuardado || "jugador";
        setRol(rolFinal);
        setRolConfirmado(true);
      }

      // Marcar uid como ya cargado — no volver a fetchear
      uidCargadoRef.current = u.uid;
      setCargando(false);
    });

    return unsub;
  }, []);

  if (cargando) return <Cargando />;
  if (user && !rolConfirmado) return <Cargando />;

  const userConFoto = user ? { ...user, photoURL: photoURL || user.photoURL } : null;

  const soloManager = (elemento) => {
    if (!user)             return <Navigate to="/login" />;
    if (!rolConfirmado)    return <Cargando />;
    if (rol === "manager") return elemento;
    return <Navigate to="/mis-partidos" />;
  };

  const autenticado = (elemento) => {
    if (!user) return <Navigate to="/login" />;
    return elemento;
  };

  return (
    <ThemeProvider>
    <BrowserRouter>
      <Routes>

        {/* Públicas */}
        <Route path="/"         element={<HomePage />} />
        <Route path="/login"    element={<LoginPage />} />
        <Route path="/registro" element={
          !user ? <RegistroPage /> :
          <Navigate to={rol==="manager" ? "/mis-torneos" : "/mis-partidos"} />
        } />

        {/* Solo Manager */}
        <Route path="/mis-torneos"             element={soloManager(<MisTorneosPage         user={userConFoto} />)} />
        <Route path="/crear-torneo"            element={soloManager(<CrearTorneoPage        user={userConFoto} />)} />
        <Route path="/fixture/:id"             element={soloManager(<FixturePage            user={userConFoto} />)} />
        <Route path="/jugadores"               element={soloManager(<JugadoresPage          user={userConFoto} />)} />
        <Route path="/estadisticas-torneo/:id" element={soloManager(<EstadisticasTorneoPage user={userConFoto} />)} />

        {/* Compartidas */}
        <Route path="/explorar-torneo"  element={autenticado(<ExplorarTorneoPage user={userConFoto} rol={rol} />)} />
        <Route path="/buscar-partido"   element={autenticado(<MisPartidosPage    user={userConFoto} rol={rol} />)} />
        <Route path="/crear-partido"    element={autenticado(<CrearPartidoPage   user={userConFoto} rol={rol} />)} />
        <Route path="/mis-partidos"     element={autenticado(<MisPartidosPage    user={userConFoto} rol={rol} />)} />
        <Route path="/estadisticas"     element={autenticado(<EstadisticasPage   user={userConFoto} rol={rol} />)} />
        <Route path="/mis-estadisticas" element={autenticado(<EstadisticasPage   user={userConFoto} rol={rol} />)} />
        <Route path="/notificaciones"   element={autenticado(<NotificacionesPage user={userConFoto} rol={rol} />)} />
        <Route path="/mundial"          element={autenticado(<MundialPage        user={userConFoto} rol={rol} />)} />
        <Route path="/configuracion"    element={autenticado(<ConfiguracionPage  user={userConFoto} rol={rol} setUser={setUser} setPhotoURL={setPhotoURL} />)} />

        {/* Fallback */}
        <Route path="*" element={
          !user          ? <Navigate to="/login" /> :
          !rolConfirmado ? <Cargando /> :
          <Navigate to={rol==="manager" ? "/mis-torneos" : "/mis-partidos"} />
        } />

      </Routes>
    </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;