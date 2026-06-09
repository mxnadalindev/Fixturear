import React, { useEffect, useState } from "react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "../firebase/config";
import { useNavigate, useParams } from "react-router-dom";
import { generarFixture, getRoundName, getCampeon } from "../utils/fixtureUtils";

// ─────────────────────────────────────────────────────────────
// GENERADOR DE JUGADORES FICTICIOS
// ─────────────────────────────────────────────────────────────
const NOMBRES = ["Juan","Carlos","Diego","Lucas","Matías","Sebastián","Federico",
  "Nicolás","Andrés","Pablo","Rodrigo","Martín","Gonzalo","Facundo","Ezequiel",
  "Leandro","Agustín","Santiago","Ignacio","Tomás","Cristian","Emanuel","Brian",
  "Maximiliano","Leonardo","Gustavo","Ricardo","Fernando","Alejandro","Damián"];
const APELLIDOS = ["García","Rodríguez","López","Martínez","González","Pérez",
  "Sánchez","Romero","Torres","Flores","Díaz","Álvarez","Moreno","Muñoz","Alonso",
  "Gutiérrez","Navarro","Ramos","Molina","Suárez","Herrera","Medina","Castro",
  "Ortega","Vega","Ruiz","Cabrera","Acosta","Ríos","Vargas"];
const POSICIONES_11 = [
  "Arquero",
  "Lateral Derecho","Defensor Central","Defensor Central","Lateral Izquierdo",
  "Mediocampista Defensivo",
  "Volante Derecho","Volante Central","Volante Izquierdo",
  "Extremo Derecho","Delantero Centro",
];

function nombreRandom(usados) {
  let nombre; let intentos = 0;
  do {
    nombre = `${NOMBRES[Math.floor(Math.random()*NOMBRES.length)]} ${APELLIDOS[Math.floor(Math.random()*APELLIDOS.length)]}`;
    intentos++;
  } while (usados.has(nombre) && intentos < 100);
  usados.add(nombre);
  return nombre;
}

function generarJugadoresEquipo() {
  const usados = new Set();
  return POSICIONES_11.map((pos, i) => ({ nombre: nombreRandom(usados), posicion: pos, dorsal: i + 1 }));
}

function generarTodosJugadores(equipos) {
  const jugadores = {};
  equipos.forEach(eq => { jugadores[eq] = generarJugadoresEquipo(); });
  return jugadores;
}

// ─────────────────────────────────────────────────────────────
// GENERADOR DE EVENTOS POR PARTIDO
// ─────────────────────────────────────────────────────────────
function generarEventosPartido(partido, jugLocal, jugVisita) {
  const eventos = [];
  const minutosUsados = new Set();
  const minutoUnico = () => {
    let m;
    do { m = Math.floor(Math.random() * 90) + 1; } while (minutosUsados.has(m));
    minutosUsados.add(m);
    return m;
  };
  const noArqueros = lista => lista.filter(j => j.posicion !== "Arquero");

  // Goles local
  for (let i = 0; i < partido.golLocal; i++) {
    const pool = noArqueros(jugLocal);
    const goleador = pool[Math.floor(Math.random() * pool.length)];
    const asistPool = pool.filter(j => j.nombre !== goleador.nombre);
    const asistidor = Math.random() > 0.25 && asistPool.length ? asistPool[Math.floor(Math.random()*asistPool.length)] : null;
    eventos.push({ tipo:"gol", equipo:"local", jugador:goleador.nombre, asistencia:asistidor?.nombre||null, minuto:minutoUnico() });
  }
  // Goles visita
  for (let i = 0; i < partido.golVisita; i++) {
    const pool = noArqueros(jugVisita);
    const goleador = pool[Math.floor(Math.random() * pool.length)];
    const asistPool = pool.filter(j => j.nombre !== goleador.nombre);
    const asistidor = Math.random() > 0.25 && asistPool.length ? asistPool[Math.floor(Math.random()*asistPool.length)] : null;
    eventos.push({ tipo:"gol", equipo:"visita", jugador:goleador.nombre, asistencia:asistidor?.nombre||null, minuto:minutoUnico() });
  }
  // Tarjetas amarillas (2-5)
  const cantAmarillas = Math.floor(Math.random() * 4) + 2;
  const todos = [
    ...noArqueros(jugLocal).map(j=>({...j,equipo:"local"})),
    ...noArqueros(jugVisita).map(j=>({...j,equipo:"visita"})),
  ].sort(() => Math.random() - 0.5);
  todos.slice(0, cantAmarillas).forEach(j => {
    eventos.push({ tipo:"amarilla", equipo:j.equipo, jugador:j.nombre, minuto:minutoUnico() });
  });
  // Tarjeta roja (20%)
  if (Math.random() < 0.2) {
    const rojaJ = todos[Math.floor(Math.random() * todos.length)];
    eventos.push({ tipo:"roja", equipo:rojaJ.equipo, jugador:rojaJ.nombre, minuto:minutoUnico() });
  }
  return eventos.sort((a, b) => a.minuto - b.minuto);
}

// ─────────────────────────────────────────────────────────────
// FIXTURE HELPERS
// ─────────────────────────────────────────────────────────────
function simularResultadosConEventos(rounds, jugadores) {
  return rounds.map(ronda => ronda.map(p => {
    const golLocal = Math.floor(Math.random()*5), golVisita = Math.floor(Math.random()*5);
    const eventos = generarEventosPartido({...p,golLocal,golVisita}, jugadores[p.local]||[], jugadores[p.visita]||[]);
    return { ...p, golLocal, golVisita, eventos };
  }));
}

const TEAM_COLORS = ["#e53935","#1e88e5","#43a047","#fb8c00","#8e24aa","#00acc1","#f4511e","#6d4c41"];
const getTeamColor = (name, allTeams) => TEAM_COLORS[Math.max(0,allTeams.indexOf(name)) % TEAM_COLORS.length];
const getInitials = (name="") => name.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2);

// ─────────────────────────────────────────────────────────────
// CONFETTI
// ─────────────────────────────────────────────────────────────
function Confetti() {
  const pieces = Array.from({length:80},(_,i)=>({
    id:i, left:Math.random()*100,
    color:["#00e5a0","#f4d03f","#e53935","#1e88e5","#fb8c00","#8e24aa"][Math.floor(Math.random()*6)],
    size:Math.random()*10+6, delay:Math.random()*2, duration:Math.random()*2+2, rotation:Math.random()*360,
  }));
  return (
    <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:400,overflow:"hidden"}}>
      {pieces.map(p=>(
        <div key={p.id} style={{position:"absolute",left:`${p.left}%`,top:"-20px",width:`${p.size}px`,height:`${p.size*0.4}px`,background:p.color,borderRadius:"2px",animation:`fall ${p.duration}s ${p.delay}s ease-in infinite`,transform:`rotate(${p.rotation}deg)`}}/>
      ))}
      {[...Array(6)].map((_,i)=>(
        <div key={`fw-${i}`} style={{position:"absolute",left:`${15+i*14}%`,top:`${10+(i%3)*15}%`,width:"60px",height:"60px",background:`radial-gradient(circle,${TEAM_COLORS[i]} 0%,transparent 70%)`,borderRadius:"50%",animation:`firework 1.2s ${i*0.3}s ease-out infinite`}}/>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL CAMPEON
// ─────────────────────────────────────────────────────────────
function CampeonModal({ campeon, allTeams, onClose }) {
  const color = getTeamColor(campeon, allTeams);
  return (
    <><Confetti/>
    <div style={{position:"fixed",inset:0,zIndex:350,background:"rgba(5,10,20,0.92)",display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem",backdropFilter:"blur(10px)"}}>
      <div style={{width:"100%",maxWidth:"460px",borderRadius:"32px",overflow:"hidden",animation:"campeonIn 0.5s cubic-bezier(.17,.67,.35,1.2) forwards",boxShadow:`0 40px 120px rgba(0,0,0,0.8),0 0 60px ${color}44`}}>
        <div style={{background:"linear-gradient(135deg,#1a0a00,#2d1500,#1a0a00)",padding:"2.5rem 2rem 1.5rem",textAlign:"center",borderBottom:`3px solid ${color}`}}>
          <div style={{fontSize:"0.72rem",fontWeight:800,letterSpacing:"0.3em",textTransform:"uppercase",color:color,marginBottom:"1rem"}}>⭐ CAMPEÓN DEL TORNEO ⭐</div>
          <div style={{fontSize:"5rem",animation:"trofeoFloat 2s ease-in-out infinite",display:"block",marginBottom:"1.5rem"}}>🏆</div>
          <div style={{width:"100px",height:"100px",borderRadius:"50%",background:`linear-gradient(135deg,${color},${color}88)`,border:`4px solid ${color}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"2.2rem",fontWeight:900,color:"white",margin:"0 auto 1rem",animation:"glowPulse 2s ease-in-out infinite"}}>{getInitials(campeon)}</div>
          <h2 style={{fontSize:"2rem",fontWeight:900,color:"white",textShadow:`0 0 30px ${color}`,marginBottom:0}}>{campeon}</h2>
        </div>
        <div style={{background:"linear-gradient(180deg,#0d1f18,#0a1510)",padding:"2rem",textAlign:"center"}}>
          <div style={{display:"flex",justifyContent:"center",gap:"2rem",marginBottom:"2rem"}}>
            {["🥇 Campeón","🏅 Título","⭐ Élite"].map((m,i)=><div key={i} style={{color:"rgba(255,255,255,0.6)",fontSize:"0.85rem"}}>{m}</div>)}
          </div>
          <button onClick={onClose} style={{width:"100%",padding:"15px",background:`linear-gradient(135deg,${color},${color}aa)`,border:"none",borderRadius:"14px",color:"white",fontWeight:800,fontSize:"1rem",cursor:"pointer"}}>🎉 ¡Felicitaciones! Cerrar</button>
        </div>
      </div>
    </div></>
  );
}

// ─────────────────────────────────────────────────────────────
// MODAL MATCH
// ─────────────────────────────────────────────────────────────
function MatchModal({ partido, allTeams, onClose, onGuardar }) {
  const [golLocal,setGolLocal]=useState(partido.golLocal??"");
  const [golVisita,setGolVisita]=useState(partido.golVisita??"");
  const [guardado,setGuardado]=useState(false);
  const colorLocal=getTeamColor(partido.local,allTeams);
  const colorVisita=getTeamColor(partido.visita,allTeams);
  const tieneResultado=partido.golLocal!==null&&partido.golLocal!==undefined;
  const handleGuardar=()=>{
    if(golLocal===""||golVisita==="")return;
    onGuardar(parseInt(golLocal),parseInt(golVisita));
    setGuardado(true); setTimeout(onClose,1200);
  };
  return (
    <div style={{position:"fixed",inset:0,zIndex:300,background:"rgba(10,20,30,0.92)",display:"flex",alignItems:"center",justifyContent:"center",padding:"1rem",backdropFilter:"blur(8px)"}}>
      <div style={{width:"100%",maxWidth:"420px",borderRadius:"28px",overflow:"hidden",boxShadow:"0 40px 100px rgba(0,0,0,0.6)",animation:"matchIn 0.35s cubic-bezier(.17,.67,.35,1.2) forwards"}}>
        <div style={{background:`linear-gradient(135deg,${colorLocal} 0%,${colorLocal}cc 45%,${colorVisita}cc 55%,${colorVisita} 100%)`,padding:"2.5rem 2rem 2rem",position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",inset:0,opacity:0.1,backgroundImage:"radial-gradient(circle at 20% 50%,white 1px,transparent 1px),radial-gradient(circle at 80% 50%,white 1px,transparent 1px)",backgroundSize:"30px 30px"}}/>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",position:"relative"}}>
            <div style={{flex:1,textAlign:"center"}}>
              <div style={{width:"72px",height:"72px",borderRadius:"50%",background:"rgba(255,255,255,0.25)",border:"3px solid rgba(255,255,255,0.6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.4rem",fontWeight:900,color:"white",margin:"0 auto 10px"}}>{getInitials(partido.local)}</div>
              <div style={{color:"white",fontWeight:800,fontSize:"0.9rem"}}>{partido.local}</div>
            </div>
            <div style={{background:"rgba(255,255,255,0.15)",border:"2px solid rgba(255,255,255,0.4)",borderRadius:"50%",width:"52px",height:"52px",display:"flex",alignItems:"center",justifyContent:"center",color:"white",fontWeight:900,fontSize:"0.85rem",flexShrink:0}}>VS</div>
            <div style={{flex:1,textAlign:"center"}}>
              <div style={{width:"72px",height:"72px",borderRadius:"50%",background:"rgba(255,255,255,0.25)",border:"3px solid rgba(255,255,255,0.6)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.4rem",fontWeight:900,color:"white",margin:"0 auto 10px"}}>{getInitials(partido.visita)}</div>
              <div style={{color:"white",fontWeight:800,fontSize:"0.9rem"}}>{partido.visita}</div>
            </div>
          </div>
          {tieneResultado&&<div style={{textAlign:"center",marginTop:"1rem"}}><div style={{color:"white",fontSize:"2.5rem",fontWeight:900,letterSpacing:"0.1em"}}>{partido.golLocal} – {partido.golVisita}</div></div>}
        </div>
        <div style={{background:"white",padding:"1.5rem 2rem 2rem"}}>
          {guardado?(
            <div style={{textAlign:"center",padding:"1rem 0"}}>
              <div style={{fontSize:"3rem",animation:"pulse 0.6s ease"}}>✅</div>
              <div style={{fontWeight:800,fontSize:"1.1rem",marginTop:"8px",color:"#2d7a5f"}}>¡Resultado guardado!</div>
            </div>
          ):(
            <>
              <div style={{textAlign:"center",marginBottom:"1.5rem",fontSize:"0.8rem",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.08em",color:"#94a39b"}}>Cargar Resultado</div>
              <div style={{display:"flex",alignItems:"center",gap:"1rem",marginBottom:"1.5rem"}}>
                <div style={{flex:1,textAlign:"center"}}>
                  <div style={{fontSize:"0.75rem",fontWeight:700,color:colorLocal,marginBottom:"6px",textTransform:"uppercase"}}>{partido.local.split(" ")[0]}</div>
                  <input type="number" min="0" max="99" value={golLocal} onChange={e=>setGolLocal(e.target.value)} style={{width:"100%",padding:"16px",textAlign:"center",fontSize:"2rem",fontWeight:900,border:`2px solid ${colorLocal}`,borderRadius:"14px",outline:"none",color:colorLocal,boxSizing:"border-box"}}/>
                </div>
                <div style={{fontSize:"1.5rem",color:"#e8f0ec",fontWeight:900,flexShrink:0}}>–</div>
                <div style={{flex:1,textAlign:"center"}}>
                  <div style={{fontSize:"0.75rem",fontWeight:700,color:colorVisita,marginBottom:"6px",textTransform:"uppercase"}}>{partido.visita.split(" ")[0]}</div>
                  <input type="number" min="0" max="99" value={golVisita} onChange={e=>setGolVisita(e.target.value)} style={{width:"100%",padding:"16px",textAlign:"center",fontSize:"2rem",fontWeight:900,border:`2px solid ${colorVisita}`,borderRadius:"14px",outline:"none",color:colorVisita,boxSizing:"border-box"}}/>
                </div>
              </div>
              <div style={{display:"flex",gap:"10px"}}>
                <button onClick={onClose} style={{flex:1,padding:"13px",border:"2px solid #e8f0ec",background:"transparent",borderRadius:"12px",cursor:"pointer",fontWeight:700,color:"#94a39b"}}>Cancelar</button>
                <button onClick={handleGuardar} style={{flex:2,padding:"13px",background:"linear-gradient(135deg,#00e5a0,#4caf87)",border:"none",borderRadius:"12px",cursor:"pointer",fontWeight:800,color:"#0d1f18"}}>⚽ Guardar Resultado</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BRACKET MATCH CARD
// ─────────────────────────────────────────────────────────────
function BracketMatch({ partido, allTeams, onClick, onSimular }) {
  const tieneResultado=partido.golLocal!==null&&partido.golLocal!==undefined;
  const ganadorLocal=tieneResultado&&partido.golLocal>partido.golVisita;
  const ganadorVisita=tieneResultado&&partido.golVisita>partido.golLocal;
  const colorLocal=getTeamColor(partido.local,allTeams);
  const colorVisita=getTeamColor(partido.visita,allTeams);
  return (
    <div style={{display:"flex",flexDirection:"column",gap:"4px"}}>
      <div onClick={onClick} style={{background:"white",borderRadius:"14px",overflow:"hidden",cursor:"pointer",border:"1.5px solid #e8f0ec",boxShadow:"0 2px 12px rgba(0,0,0,0.06)",transition:"all 0.2s",minWidth:"180px"}}
        onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow="0 8px 24px rgba(0,0,0,0.12)";e.currentTarget.style.borderColor="#4caf87";}}
        onMouseLeave={e=>{e.currentTarget.style.transform="translateY(0)";e.currentTarget.style.boxShadow="0 2px 12px rgba(0,0,0,0.06)";e.currentTarget.style.borderColor="#e8f0ec";}}>
        <div style={{display:"flex",alignItems:"center",gap:"8px",padding:"10px 12px",borderBottom:"1px solid #e8f0ec",background:ganadorLocal?"rgba(0,229,160,0.08)":"white"}}>
          <div style={{width:"28px",height:"28px",borderRadius:"50%",background:colorLocal,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.65rem",fontWeight:900,color:"white",flexShrink:0}}>{getInitials(partido.local)}</div>
          <span style={{flex:1,fontSize:"0.82rem",fontWeight:ganadorLocal?800:500,color:ganadorLocal?"#0d1f18":"#444"}}>{partido.local}</span>
          <span style={{fontWeight:900,fontSize:"1rem",color:ganadorLocal?"#00e5a0":"#94a39b",minWidth:"20px",textAlign:"right"}}>{tieneResultado?partido.golLocal:"–"}</span>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:"8px",padding:"10px 12px",background:ganadorVisita?"rgba(0,229,160,0.08)":"white"}}>
          <div style={{width:"28px",height:"28px",borderRadius:"50%",background:colorVisita,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.65rem",fontWeight:900,color:"white",flexShrink:0}}>{getInitials(partido.visita)}</div>
          <span style={{flex:1,fontSize:"0.82rem",fontWeight:ganadorVisita?800:500,color:ganadorVisita?"#0d1f18":"#444"}}>{partido.visita}</span>
          <span style={{fontWeight:900,fontSize:"1rem",color:ganadorVisita?"#00e5a0":"#94a39b",minWidth:"20px",textAlign:"right"}}>{tieneResultado?partido.golVisita:"–"}</span>
        </div>
        <div style={{padding:"4px 12px 6px",fontSize:"0.68rem",color:tieneResultado?"#2d7a5f":"#94a39b",textAlign:"center",background:tieneResultado?"rgba(0,229,160,0.05)":"transparent"}}>
          {tieneResultado?"✅ Resultado cargado":"📝 Tap para cargar"}
        </div>
      </div>
      <button onClick={e=>{e.stopPropagation();onSimular();}} style={{width:"100%",padding:"5px",background:"rgba(26,58,82,0.08)",border:"1px solid #e8f0ec",borderRadius:"8px",fontSize:"0.7rem",color:"#94a39b",cursor:"pointer",fontWeight:600,transition:"all 0.2s"}}
        onMouseEnter={e=>{e.currentTarget.style.background="#1a3a52";e.currentTarget.style.color="white";}}
        onMouseLeave={e=>{e.currentTarget.style.background="rgba(26,58,82,0.08)";e.currentTarget.style.color="#94a39b";}}>
        🎲 Simular este partido
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// BRACKET COMPLETO
// ─────────────────────────────────────────────────────────────
function TournamentBracket({ rounds, allTeams, onClickPartido, onSimularPartido }) {
  if (!rounds||rounds.length===0) return null;
  const final=rounds[rounds.length-1];
  return (
    <div style={{overflowX:"auto",padding:"2rem 1.5rem"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"center",minWidth:"fit-content",gap:"0"}}>
        <div style={{display:"flex",flexDirection:"row",alignItems:"center"}}>
          {rounds.length===1?null:rounds.slice(0,Math.ceil((rounds.length-1)/2)).map((ronda,ri)=>{
            const partidos=ronda.slice(0,Math.ceil(ronda.length/2));
            return (
              <div key={`izq-${ri}`} style={{display:"flex",flexDirection:"column",alignItems:"flex-end"}}>
                <div style={{fontSize:"0.65rem",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:"#94a39b",marginBottom:"12px",textAlign:"center",width:"100%",paddingRight:"24px"}}>{getRoundName(ri,rounds.length)}</div>
                <div style={{display:"flex",flexDirection:"column",gap:"20px"}}>
                  {partidos.map((p,pi)=>(
                    <div key={pi} style={{display:"flex",alignItems:"center"}}>
                      <BracketMatch partido={p} allTeams={allTeams} onClick={()=>onClickPartido(ri,pi)} onSimular={()=>onSimularPartido(ri,pi)}/>
                      <div style={{width:"28px",height:"2px",background:"linear-gradient(90deg,#e8f0ec,#4caf87)",flexShrink:0}}/>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{display:"flex",flexDirection:"column",alignItems:"center",padding:"0 2rem",flexShrink:0,minWidth:"240px"}}>
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",marginBottom:"16px"}}>
            <div style={{width:"90px",height:"90px",background:"linear-gradient(135deg,#f4d03f,#e67e22,#f4d03f)",borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"2.5rem",boxShadow:"0 8px 40px rgba(244,208,63,0.5)",border:"4px solid rgba(255,255,255,0.9)"}}>🏆</div>
            <div style={{fontSize:"0.68rem",fontWeight:800,color:"#e67e22",marginTop:"8px",textTransform:"uppercase",letterSpacing:"0.15em"}}>Gran Final</div>
          </div>
          {final&&final[0]&&<BracketMatch partido={final[0]} allTeams={allTeams} onClick={()=>onClickPartido(rounds.length-1,0)} onSimular={()=>onSimularPartido(rounds.length-1,0)}/>}
          {rounds.length>1&&(
            <div style={{display:"flex",justifyContent:"space-between",width:"100%",marginTop:"12px",padding:"0 8px"}}>
              <div style={{fontSize:"0.68rem",color:"#94a39b",textAlign:"center",maxWidth:"80px"}}>← Ganador<br/>lado izq.</div>
              <div style={{fontSize:"0.68rem",color:"#94a39b",textAlign:"center",maxWidth:"80px"}}>Ganador →<br/>lado der.</div>
            </div>
          )}
        </div>
        <div style={{display:"flex",flexDirection:"row-reverse",alignItems:"center"}}>
          {rounds.length===1?null:rounds.slice(0,Math.ceil((rounds.length-1)/2)).map((ronda,ri)=>{
            const partidos=ronda.slice(Math.ceil(ronda.length/2));
            if(partidos.length===0) return null;
            return (
              <div key={`der-${ri}`} style={{display:"flex",flexDirection:"column",alignItems:"flex-start"}}>
                <div style={{fontSize:"0.65rem",fontWeight:700,textTransform:"uppercase",letterSpacing:"0.1em",color:"#94a39b",marginBottom:"12px",textAlign:"center",width:"100%",paddingLeft:"24px"}}>{getRoundName(ri,rounds.length)}</div>
                <div style={{display:"flex",flexDirection:"column",gap:"20px"}}>
                  {partidos.map((p,pi)=>{
                    const realPi=Math.ceil(ronda.length/2)+pi;
                    return (
                      <div key={pi} style={{display:"flex",alignItems:"center",flexDirection:"row-reverse"}}>
                        <BracketMatch partido={p} allTeams={allTeams} onClick={()=>onClickPartido(ri,realPi)} onSimular={()=>onSimularPartido(ri,realPi)}/>
                        <div style={{width:"28px",height:"2px",background:"linear-gradient(270deg,#e8f0ec,#4caf87)",flexShrink:0}}/>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PÁGINA PRINCIPAL
// ─────────────────────────────────────────────────────────────
export default function FixturePage({ user }) {
  const { id } = useParams();
  const [torneo,setTorneo]=useState(null);
  const [cargando,setCargando]=useState(true);
  const [copiado,setCopiado]=useState(false);
  const [rounds,setRounds]=useState([]);
  const [jugadores,setJugadores]=useState({});
  const [simulado,setSimulado]=useState(false);
  const [guardando,setGuardando]=useState(false);
  const [modalPartido,setModalPartido]=useState(null);
  const [campeon,setCampeon]=useState(null);
  const navigate = useNavigate();

  const menuItems = [
    {icon:"🔍",label:"Explorar Torneo", path:"/explorar-torneo"},
    {icon:"➕",label:"Crear Torneo",     path:"/crear-torneo"},
    {icon:"🏆",label:"Mis Torneos",      path:"/mis-torneos"},
    {icon:"👟",label:"Plantel",          path:"/jugadores"},
    {icon:"🔎",label:"Buscar Partido",   path:"/buscar-partido"},
    {icon:"⚡",label:"Crear Partido",    path:"/crear-partido"},
    {icon:"📅",label:"Mis Partidos",     path:"/mis-partidos"},
    {icon:"📊",label:"Mis Estadísticas", path:"/mis-estadisticas"},
    {icon:"🔔",label:"Notificaciones",   path:"/notificaciones"},
    {icon:"⚙️",label:"Configuración",    path:"/configuracion"},
  ];

  // Firestore no permite arrays anidados → convertimos al guardar/leer
  const roundsToFirestore = (r) => r.map(ronda => ({ partidos: ronda }));
  const roundsFromFirestore = (r) => r.map(ronda => ronda.partidos || ronda);

  useEffect(() => {
    const cargar = async () => {
      try {
        const snap = await getDoc(doc(db,"torneos",id));
        if (snap.exists()) {
          const data = {id:snap.id,...snap.data()};
          setTorneo(data);
          const rawRounds = data.rounds ? roundsFromFirestore(data.rounds) : generarFixture(data.equipos||[]);
          setRounds(rawRounds);
          if (data.jugadores) setJugadores(data.jugadores);
          if (data.rounds) setSimulado(true);
          const c = getCampeon(rawRounds);
          if (c) setCampeon(null); // Solo mostrar al simular, no al cargar
        }
      } catch(e){console.error(e);}
      setCargando(false);
    };
    cargar();
  }, [id]);

  const checkCampeon = (r) => { const c=getCampeon(r); if(c) setTimeout(()=>setCampeon(c),800); };
  const handleLogout = async () => { await signOut(auth); navigate("/"); };

  const handleSimularTodo = () => {
    const equipos = torneo.equipos||[];
    const nuevosJugadores = generarTodosJugadores(equipos);
    const baseRounds = generarFixture(equipos);
    const nuevosRounds = simularResultadosConEventos(baseRounds, nuevosJugadores);
    setJugadores(nuevosJugadores);
    setRounds(nuevosRounds);
    setSimulado(true);
    checkCampeon(nuevosRounds);
  };

  const handleSortearEquipos = () => {
    const shuffled = [...(torneo.equipos||[])].sort(()=>Math.random()-0.5);
    setRounds(generarFixture(shuffled));
    setJugadores({});
    setSimulado(false);
    setCampeon(null);
  };

  const handleSimularPartido = (ri, pi) => {
    let jugActuales = jugadores;
    if (Object.keys(jugActuales).length===0) {
      jugActuales = generarTodosJugadores(torneo.equipos||[]);
      setJugadores(jugActuales);
    }
    const p=rounds[ri][pi];
    const golLocal=Math.floor(Math.random()*5), golVisita=Math.floor(Math.random()*5);
    const eventos=generarEventosPartido({...p,golLocal,golVisita},jugActuales[p.local]||[],jugActuales[p.visita]||[]);
    const nuevos=rounds.map((ronda,rIdx)=>ronda.map((p2,pIdx)=>rIdx===ri&&pIdx===pi?{...p2,golLocal,golVisita,eventos}:p2));
    setRounds(nuevos); setSimulado(true); checkCampeon(nuevos);
  };

  const handleGuardarSimulacion = async () => {
    setGuardando(true);
    try {
      await updateDoc(doc(db,"torneos",id),{rounds:roundsToFirestore(rounds),jugadores});
      alert("¡Simulación guardada con jugadores y estadísticas!");
    } catch(e){console.error(e);}
    setGuardando(false);
  };

  const abrirModal = (ri,pi) => setModalPartido({rondaIdx:ri,partidoIdx:pi,...rounds[ri][pi]});

  const guardarResultado = async (golLocal, golVisita) => {
    let jugActuales=jugadores;
    if (Object.keys(jugActuales).length===0) {
      jugActuales=generarTodosJugadores(torneo.equipos||[]);
      setJugadores(jugActuales);
    }
    const p=rounds[modalPartido.rondaIdx][modalPartido.partidoIdx];
    const eventos=generarEventosPartido({...p,golLocal,golVisita},jugActuales[p.local]||[],jugActuales[p.visita]||[]);
    const nuevos=rounds.map((ronda,ri)=>ronda.map((p2,pi)=>ri===modalPartido.rondaIdx&&pi===modalPartido.partidoIdx?{...p2,golLocal,golVisita,eventos}:p2));
    setRounds(nuevos); setSimulado(true);
    try { await updateDoc(doc(db,"torneos",id),{rounds:roundsToFirestore(nuevos),jugadores:jugActuales}); } catch(e){console.error(e);}
    checkCampeon(nuevos);
  };

  const copiarLink = () => { setCopiado(true); setTimeout(()=>setCopiado(false),2000); };

  if (cargando) return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f8faf9"}}><p style={{color:"#94a39b"}}>Cargando fixture...</p></div>;
  if (!torneo)  return <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#f8faf9"}}><p style={{color:"#94a39b"}}>Torneo no encontrado.</p></div>;

  const link=`fixturear.app/torneo/${torneo.id}`;
  const allTeams=torneo.equipos||[];
  const tieneJugadores=Object.keys(jugadores).length>0;

  return (
    <div style={{minHeight:"100vh",background:"#f8faf9"}}>

      {/* Navbar */}
      <div style={{position:"fixed",top:0,left:0,right:0,height:"64px",background:"rgba(13,34,51,0.95)",display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 2rem",zIndex:100}}>
        <span style={{color:"white",fontWeight:800,fontSize:"1.2rem"}}>⚽ FixtureAR</span>
        <div style={{display:"flex",alignItems:"center",gap:"12px"}}>
          <button onClick={()=>navigate("/")} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.4)",color:"white",padding:"8px 20px",borderRadius:"8px",cursor:"pointer",fontSize:"0.85rem",fontWeight:600}}>INICIO</button>
          <button onClick={handleLogout} style={{background:"transparent",border:"1px solid rgba(255,255,255,0.4)",color:"white",padding:"8px 20px",borderRadius:"8px",cursor:"pointer",fontSize:"0.85rem",fontWeight:600}}>CERRAR SESIÓN</button>
        </div>
      </div>

      <div style={{display:"flex",paddingTop:"64px"}}>

        {/* Sidebar */}
        <div style={{width:"200px",minHeight:"calc(100vh - 64px)",background:"#0d2233",position:"fixed",top:"64px",left:0,padding:"1.5rem 0.75rem",display:"flex",flexDirection:"column",gap:"4px"}}>
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",marginBottom:"1.25rem",paddingBottom:"1rem",borderBottom:"1px solid rgba(255,255,255,0.1)"}}>
            <div style={{width:"64px",height:"64px",borderRadius:"50%",overflow:"hidden",marginBottom:"0.5rem",border:"2px solid rgba(0,229,160,0.5)",background:"#1a3a52",display:"flex",alignItems:"center",justifyContent:"center"}}>
              {user?.photoURL?<img src={user.photoURL} alt="perfil" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:<span style={{fontSize:"1.8rem"}}>👤</span>}
            </div>
            <span style={{color:"rgba(255,255,255,0.85)",fontSize:"0.8rem",fontWeight:600,textAlign:"center"}}>{user?.displayName||"Manager"}</span>
            <span style={{color:"rgba(255,255,255,0.4)",fontSize:"0.7rem",marginTop:"2px"}}>MANAGER</span>
          </div>
          {menuItems.map((item,i)=>{
            const isActive=window.location.pathname===item.path;
            return (
              <div key={i} onClick={()=>navigate(item.path)} style={{display:"flex",alignItems:"center",gap:"8px",padding:"9px 12px",borderRadius:"8px",color:isActive?"#00e5a0":"rgba(255,255,255,0.7)",cursor:"pointer",fontSize:"0.8rem",fontWeight:isActive?700:400,background:isActive?"rgba(0,229,160,0.15)":"transparent",textTransform:"uppercase",letterSpacing:"0.04em",transition:"background 0.15s"}}>
                <span style={{fontSize:"0.9rem"}}>{item.icon}</span>{item.label}
              </div>
            );
          })}
        </div>

        {/* Contenido */}
        <main style={{flex:1,marginLeft:"200px",padding:"2rem"}}>

          {/* Header */}
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:"2rem",flexWrap:"wrap",gap:"1rem"}}>
            <div>
              <h1 style={{fontWeight:800,fontSize:"1.8rem",marginBottom:"4px"}}>Fixture – {torneo.nombre}</h1>
              <p style={{color:"#94a39b",fontSize:"0.9rem"}}>{torneo.deporte} · {torneo.modalidad} · {torneo.sede}</p>
            </div>
            <div style={{display:"flex",gap:"10px",flexWrap:"wrap"}}>
              {simulado&&(
                <button onClick={handleGuardarSimulacion} disabled={guardando}
                  style={{padding:"10px 20px",background:guardando?"#94a39b":"#00e5a0",border:"none",borderRadius:"10px",color:"#0d1f18",fontWeight:700,cursor:guardando?"not-allowed":"pointer",fontSize:"0.9rem"}}>
                  {guardando?"Guardando...":"💾 Guardar"}
                </button>
              )}
            </div>
          </div>

          {/* Stats cards */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(160px, 1fr))",gap:"1rem",marginBottom:"2rem"}}>
            {[
              {label:"Equipos",   value:allTeams.length,                          sub:"participantes"},
              {label:"Partidos",  value:allTeams.length-1,                        sub:"programados"},
              {label:"Jugadores", value:tieneJugadores?allTeams.length*11:"–",    sub:"generados"},
              {label:"Estado",    value:torneo.estado||"Activo",                  sub:"estado actual"},
            ].map((s,i)=>(
              <div key={i} style={{background:"white",borderRadius:"14px",padding:"1.25rem",border:"1px solid #e8f0ec"}}>
                <div style={{fontSize:"0.72rem",textTransform:"uppercase",color:"#94a39b",fontWeight:600,marginBottom:"4px"}}>{s.label}</div>
                <div style={{fontWeight:800,fontSize:"1.3rem",color:"#0d1f18"}}>{s.value}</div>
                <div style={{fontSize:"0.75rem",color:"#2d7a5f"}}>{s.sub}</div>
              </div>
            ))}
          </div>

          {/* Bracket */}
          <div style={{background:"white",borderRadius:"16px",border:"1px solid #e8f0ec",overflow:"hidden",marginBottom:"1.5rem"}}>
            <div style={{padding:"1.25rem 1.5rem",borderBottom:"1px solid #e8f0ec",fontWeight:700,fontSize:"1.05rem",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:"12px"}}>
              <div style={{display:"flex",alignItems:"center",gap:"8px"}}>
                🏆 Cuadro del Torneo
                <span style={{fontSize:"0.75rem",color:"#94a39b",fontWeight:400}}>— Hacé clic en un partido para cargar el resultado</span>
              </div>
              <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                <button onClick={handleSortearEquipos}
                  style={{padding:"8px 16px",background:"transparent",border:"1px solid #94a39b",borderRadius:"8px",color:"#94a39b",fontWeight:700,cursor:"pointer",fontSize:"0.82rem",transition:"all 0.2s"}}
                  onMouseEnter={e=>{e.currentTarget.style.borderColor="#00e5a0";e.currentTarget.style.color="#00e5a0";}}
                  onMouseLeave={e=>{e.currentTarget.style.borderColor="#94a39b";e.currentTarget.style.color="#94a39b";}}>
                  🔀 Sortear equipos
                </button>
                <button onClick={handleSimularTodo}
                  style={{padding:"8px 18px",background:"linear-gradient(135deg,#1a3a52,#0d2233)",border:"2px solid #00e5a0",borderRadius:"8px",color:"#00e5a0",fontWeight:800,cursor:"pointer",fontSize:"0.85rem"}}>
                  🎲 Simular Torneo Completo
                </button>
              </div>
            </div>
            <TournamentBracket rounds={rounds} allTeams={allTeams} onClickPartido={abrirModal} onSimularPartido={handleSimularPartido}/>
          </div>

          {/* Link */}
          <div style={{background:"white",borderRadius:"16px",border:"1px solid #e8f0ec",padding:"1.5rem"}}>
            <div style={{display:"flex",alignItems:"center",gap:"16px",flexWrap:"wrap"}}>
              <div style={{flex:1}}>
                <div style={{fontWeight:700,marginBottom:"8px"}}>🔗 Enlace público del torneo</div>
                <div style={{background:"#f8faf9",border:"1px dashed #4caf87",borderRadius:"10px",padding:"12px 16px",fontSize:"0.85rem",color:"#2d7a5f",fontFamily:"monospace",wordBreak:"break-all"}}>{link}</div>
              </div>
              <button onClick={copiarLink} style={{padding:"12px 24px",background:"#00e5a0",border:"none",borderRadius:"10px",fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
                {copiado?"✅ ¡Copiado!":"📋 Copiar link"}
              </button>
            </div>
          </div>
        </main>
      </div>

      {modalPartido&&<MatchModal partido={modalPartido} allTeams={allTeams} onClose={()=>setModalPartido(null)} onGuardar={guardarResultado}/>}
      {campeon&&<CampeonModal campeon={campeon} allTeams={allTeams} onClose={()=>setCampeon(null)}/>}
    </div>
  );
}