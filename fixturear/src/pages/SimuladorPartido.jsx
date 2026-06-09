import React, { useState, useEffect, useRef, useCallback } from 'react';
import { EQUIPOS_MUNDIAL } from './MundialData';

const FW=560, FH=340;

// ── Formaciones con roles tácticos ────────────────────────────
const BASE_HOME=[
  {x:.07,y:.50,r:'GK' },{x:.22,y:.17,r:'RB'},{x:.22,y:.37,r:'CB'},
  {x:.22,y:.63,r:'CB' },{x:.22,y:.83,r:'LB'},{x:.43,y:.24,r:'CM'},
  {x:.43,y:.50,r:'CDM'},{x:.43,y:.76,r:'CM'},{x:.67,y:.18,r:'RW'},
  {x:.67,y:.50,r:'ST' },{x:.67,y:.82,r:'LW'},
];
const BASE_AWAY=BASE_HOME.map(p=>({...p,x:1-p.x}));

const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(x1,y1,x2,y2)=>Math.sqrt((x1-x2)**2+(y1-y2)**2);

// ── Helpers Mundial ───────────────────────────────────────────
function buildMundialTeam(cod){
  const eq=EQUIPOS_MUNDIAL.find(e=>e.codigo===cod);
  if(!eq) return null;
  const slots={GK:[],DEF:[],MID:[],FWD:[]};
  eq.jugadores.forEach(j=>{
    const p=j.posicion;
    if(p==='Arquero') slots.GK.push(j);
    else if(['Defensor Central','Lateral Derecho','Lateral Izquierdo'].includes(p)) slots.DEF.push(j);
    else if(['Mediocampista','Volante Ofensivo'].includes(p)) slots.MID.push(j);
    else slots.FWD.push(j);
  });
  const lineup=[slots.GK[0],...slots.DEF.slice(0,4),...slots.MID.slice(0,3),...slots.FWD.slice(0,3)].filter(Boolean);
  const bench=eq.jugadores.filter(j=>!lineup.includes(j));
  return {eq,lineup,bench};
}
function shortN(n){if(!n)return'?';const p=n.trim().split(' ');return p.length===1?p[0].slice(0,9):p[p.length-1].length>2?p[p.length-1]:p[0];}
function flagIso(c){const m={ARG:'ar',BRA:'br',URU:'uy',COL:'co',ECU:'ec',PAR:'py',VEN:'ve',USA:'us',MEX:'mx',CAN:'ca',FRA:'fr',ESP:'es',ENG:'gb-eng',GER:'de',POR:'pt',NED:'nl',BEL:'be',CRO:'hr',SUI:'ch',AUT:'at',TUR:'tr',SRB:'rs',SCO:'gb-sct',DEN:'dk',POL:'pl',UKR:'ua',HUN:'hu',MAR:'ma',SEN:'sn',NGA:'ng',RSA:'za',ALG:'dz',CMR:'cm',EGY:'eg',TUN:'tn',COD:'cd',GHA:'gh',JPN:'jp',KOR:'kr',IRN:'ir',AUS:'au',KSA:'sa',QAT:'qa',IRQ:'iq',JOR:'jo',NZL:'nz',CRC:'cr',VEN:'ve',HON:'hn',PAR:'py'};return m[c]||'un';}

// ── Campo visual ──────────────────────────────────────────────
function Campo({players,ball,showNames}){
  return(
    <div style={{position:'relative',width:'100%',paddingBottom:'60.7%',overflow:'hidden',borderRadius:14,boxShadow:'0 12px 40px rgba(0,0,0,.7)'}}>
      {/* SVG campo */}
      <svg style={{position:'absolute',inset:0,width:'100%',height:'100%'}} viewBox={`0 0 ${FW} ${FH}`}>
        <defs>
          <pattern id="gr2" x="0" y="0" width="48" height={FH} patternUnits="userSpaceOnUse">
            <rect width="24" height={FH} fill="#1e7a2e"/><rect x="24" width="24" height={FH} fill="#217d31"/>
          </pattern>
          <filter id="ps"><feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="rgba(0,0,0,.7)"/></filter>
          <radialGradient id="flashG" cx="50%" cy="50%"><stop offset="0%" stopColor="rgba(255,230,80,.7)"/><stop offset="80%" stopColor="rgba(255,230,80,0)"/></radialGradient>
        </defs>
        <rect width={FW} height={FH} fill="url(#gr2)"/>
        <rect x="8" y="8" width={FW-16} height={FH-16} fill="none" stroke="rgba(255,255,255,.6)" strokeWidth="2"/>
        <line x1={FW/2} y1="8" x2={FW/2} y2={FH-8} stroke="rgba(255,255,255,.55)" strokeWidth="1.8"/>
        <circle cx={FW/2} cy={FH/2} r="52" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.8"/>
        <circle cx={FW/2} cy={FH/2} r="3.5" fill="rgba(255,255,255,.6)"/>
        {/* Áreas */}
        <rect x="8" y={FH*.2} width="80" height={FH*.6} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.55)" strokeWidth="1.8"/>
        <rect x="8" y={FH*.36} width="26" height={FH*.28} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.3"/>
        <rect x={FW-88} y={FH*.2} width="80" height={FH*.6} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.55)" strokeWidth="1.8"/>
        <rect x={FW-34} y={FH*.36} width="26" height={FH*.28} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.3"/>
        {/* Arcos */}
        <rect x="4" y={FH*.39} width="5" height={FH*.22} fill="rgba(255,255,255,.25)" stroke="white" strokeWidth="2.5"/>
        <rect x={FW-9} y={FH*.39} width="5" height={FH*.22} fill="rgba(255,255,255,.25)" stroke="white" strokeWidth="2.5"/>
        {/* Puntos penal */}
        <circle cx="55" cy={FH/2} r="3" fill="rgba(255,255,255,.6)"/>
        <circle cx={FW-55} cy={FH/2} r="3" fill="rgba(255,255,255,.6)"/>
        {/* Semicirculos */}
        <path d={`M 88 ${FH*.29} A 54 54 0 0 1 88 ${FH*.71}`} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.4"/>
        <path d={`M ${FW-88} ${FH*.29} A 54 54 0 0 0 ${FW-88} ${FH*.71}`} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.4"/>
        {/* Corners */}
        {[[8,8,8,20,20,8],[FW-8,8,FW-8,20,FW-20,8],[8,FH-8,8,FH-20,20,FH-8],[FW-8,FH-8,FW-8,FH-20,FW-20,FH-8]].map(([x1,y1,x2,y2,x3,y3],i)=>(
          <path key={i} d={`M${x1} ${y1} Q${x2} ${y2} ${x3} ${y3}`} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.3"/>
        ))}
      </svg>

      {/* Jugadores A — divs con CSS transition */}
      {players.filter(p=>p.team==='A').map((p,i)=>(
        <div key={`a${i}`} style={{
          position:'absolute',
          left:`calc(${p.x*100}% - 16px)`,
          top:`calc(${p.y*100}% - 16px)`,
          transition:'left .22s ease, top .22s ease',
          zIndex:10,
        }}>
          {p.hasBall&&<div style={{position:'absolute',inset:-6,borderRadius:'50%',border:'2.5px solid #99d599',opacity:.7,animation:'pulse2 1.2s infinite'}}/>}
          <div style={{width:32,height:32,borderRadius:'50%',background:p.r==='GK'?'#0c3d6e':'#1d4ed8',border:'2.5px solid white',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 3px 8px rgba(0,0,0,.7)',userSelect:'none'}}>
            <span style={{color:'white',fontWeight:900,fontSize:10}}>{p.n}</span>
          </div>
          {showNames&&p.nombre&&<div style={{position:'absolute',top:33,left:'50%',transform:'translateX(-50%)',whiteSpace:'nowrap',color:'rgba(255,255,255,.95)',fontSize:9,fontWeight:700,textShadow:'0 1px 3px rgba(0,0,0,.9)',background:'rgba(0,0,0,.4)',borderRadius:4,padding:'1px 4px'}}>{shortN(p.nombre)}</div>}
        </div>
      ))}

      {/* Jugadores B */}
      {players.filter(p=>p.team==='B').map((p,i)=>(
        <div key={`b${i}`} style={{
          position:'absolute',
          left:`calc(${p.x*100}% - 16px)`,
          top:`calc(${p.y*100}% - 16px)`,
          transition:'left .22s ease, top .22s ease',
          zIndex:10,
        }}>
          {p.hasBall&&<div style={{position:'absolute',inset:-6,borderRadius:'50%',border:'2.5px solid #ffb4ab',opacity:.7,animation:'pulse2 1.2s infinite'}}/>}
          <div style={{width:32,height:32,borderRadius:'50%',background:p.r==='GK'?'#7c0f0f':'#b91c1c',border:'2.5px solid white',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 3px 8px rgba(0,0,0,.7)',userSelect:'none'}}>
            <span style={{color:'white',fontWeight:900,fontSize:10}}>{p.n}</span>
          </div>
          {showNames&&p.nombre&&<div style={{position:'absolute',top:33,left:'50%',transform:'translateX(-50%)',whiteSpace:'nowrap',color:'rgba(255,255,255,.95)',fontSize:9,fontWeight:700,textShadow:'0 1px 3px rgba(0,0,0,.9)',background:'rgba(0,0,0,.4)',borderRadius:4,padding:'1px 4px'}}>{shortN(p.nombre)}</div>}
        </div>
      ))}

      {/* PELOTA — emoji real ⚽ */}
      <div style={{
        position:'absolute',
        left:`calc(${ball.x*100}% - 14px)`,
        top:`calc(${ball.y*100}% - 14px)`,
        transition:'left .12s linear, top .12s linear',
        zIndex:20,
        fontSize:28,
        lineHeight:1,
        filter:'drop-shadow(0 3px 6px rgba(0,0,0,.8))',
        userSelect:'none',
        pointerEvents:'none',
      }}>⚽</div>
    </div>
  );
}

// ── Componente principal ──────────────────────────────────────
export default function SimuladorPartido({partido,onClose,onGuardar}){
  const nomA=partido?.equipoLocal||'Local';
  const nomB=partido?.equipoVisitante||'Visitante';
  const mA=partido?.equipoLocalMundial?buildMundialTeam(partido.equipoLocalMundial):null;
  const mB=partido?.equipoVisitanteMundial?buildMundialTeam(partido.equipoVisitanteMundial):null;

  // Formaciones reales con nombres
  const lineup=(team)=>{
    const base=team==='A'?BASE_HOME:BASE_AWAY;
    const data=team==='A'?mA:mB;
    return base.map((slot,i)=>{
      const j=data?.lineup[i];
      return{...slot,team,n:j?.dorsal||i+1,nombre:j?.nombre||null,hasBall:false};
    });
  };

  const [fase,setFase]=useState('pre');
  const [vel,setVel]=useState(1);
  const [marcador,setMarcador]=useState([0,0]);
  const [minuto,setMinuto]=useState(0);
  const [events,setEvents]=useState([]);
  const [stats,setStats]=useState({posA:50,tirA:0,tirB:0,alA:0,alB:0,corA:0,corB:0,falA:0,falB:0});
  const [goalPopup,setGoalPopup]=useState(null);
  const [players,setPlayers]=useState([...lineup('A'),...lineup('B')]);
  const [ball,setBall]=useState({x:.5,y:.5});
  const [subModal,setSubModal]=useState(null);
  const [subsCount,setSubsCount]=useState({A:0,B:0});
  const [subsLog,setSubsLog]=useState([]);

  const simRef=useRef(null);
  const intervalRef=useRef(null);
  const goalTRef=useRef(null);

  function initState(){
    const pA=lineup('A'), pB=lineup('B');
    simRef.current={
      pA:pA.map(p=>({...p,cx:p.x,cy:p.y})),
      pB:pB.map(p=>({...p,cx:p.x,cy:p.y})),
      ball:{x:.5,y:.5,tx:.5,ty:.5},
      poss:'A', pbTeam:'A', pbIdx:9,
      phase:'kickoff', tick:0,
      min:0, marc:[0,0],
      events:[],
      posA:50,tirA:0,tirB:0,alA:0,alB:0,corA:0,corB:0,falA:0,falB:0,
      posFramesA:0,posFramesB:0,
      cDelay:0,
    };
  }

  // ── Calcula targets de posición ──────────────────────────────
  function calcTargets(s){
    const po=s.poss,fA=po==='A';
    const bx=s.ball.x, by=s.ball.y;
    const ballShift=(bx-.5)*.3;

    const setT=(arr,isAtt,isTeamA)=>{
      const base=isTeamA?BASE_HOME:BASE_AWAY;
      const fwd=isTeamA?1:-1;
      arr.forEach((p,i)=>{
        const b=base[i];
        let tx=b.x, ty=b.y;
        if(isAtt){
          switch(b.r){
            case'GK': tx=b.x; ty=clamp(by,.3,.7); break;
            case'RB': tx=clamp(b.x+fwd*(.07+ballShift),.05,.93); ty=clamp(b.y+(by<.4?-.06:.03),.06,.5); break;
            case'LB': tx=clamp(b.x+fwd*(.07+ballShift),.05,.93); ty=clamp(b.y+(by>.6?.06:-.03),.5,.94); break;
            case'CB': tx=clamp(b.x+fwd*(.05+ballShift*0.5),.05,.7); ty=clamp(b.y+rand(-.025,.025),.1,.9); break;
            case'CDM': tx=clamp(b.x+fwd*(.08+ballShift*.6),.1,.88); ty=clamp(b.y+rand(-.04,.04),.1,.9); break;
            case'CM': tx=clamp(b.x+fwd*(.14+ballShift*.8),.12,.92); ty=clamp(b.y+rand(-.05,.05),.08,.92); break;
            case'RW': tx=clamp(b.x+fwd*(.22+ballShift),.25,.96); ty=clamp(.13+rand(-.04,.07),.05,.35); break; // banda alta
            case'LW': tx=clamp(b.x+fwd*(.22+ballShift),.25,.96); ty=clamp(.87+rand(-.07,.04),.65,.95); break; // banda baja
            case'ST': tx=clamp(b.x+fwd*(.26+ballShift+rand(-.04,.08)),.3,.97); ty=clamp(by+rand(-.1,.1),.1,.9); break;
            default: tx=clamp(b.x+fwd*.12,.04,.96); ty=clamp(b.y+rand(-.04,.04),.04,.96);
          }
        } else {
          // Defensivo: bloque compacto
          const drop={GK:0,CB:-.04,RB:-.06,LB:-.06,CDM:-.02,CM:-.10,RW:-.16,LW:-.16,ST:-.20}[b.r]||-.08;
          switch(b.r){
            case'GK': tx=b.x; ty=clamp(by,.3,.7); break;
            case'RW': tx=clamp(b.x+fwd*(drop+ballShift*.5),.1,.9); ty=clamp(b.y+rand(-.04,.04),.07,.45); break;
            case'LW': tx=clamp(b.x+fwd*(drop+ballShift*.5),.1,.9); ty=clamp(b.y+rand(-.04,.04),.55,.93); break;
            default: tx=clamp(b.x+fwd*(drop+ballShift*.5),.04,.96); ty=clamp(b.y+rand(-.04,.04),.05,.95);
          }
        }
        // Pressing: si estoy cerca del portador, voy a marcarlo
        if(!isAtt&&s.pbTeam){
          const holder=(s.pbTeam==='A'?s.pA:s.pB)[s.pbIdx];
          if(holder&&dist(p.cx,p.cy,holder.cx,holder.cy)<.22&&b.r!=='GK'){
            tx=clamp(holder.cx+rand(-.07,.07),.04,.96);
            ty=clamp(holder.cy+rand(-.07,.07),.04,.96);
          }
        }
        p.tx=tx; p.ty=ty;
      });
    };
    setT(s.pA, fA, true);
    setT(s.pB, !fA, false);
  }

  // ── Tick de simulación ────────────────────────────────────────
  function tick(){
    const s=simRef.current; if(!s||!s.running) return;
    s.tick++; s.min=Math.min(90,s.min+.55);
    const po=s.poss,ph=s.phase;
    const tpl=t=>t==='A'?s.pA:s.pB;
    const chg=(ph,po2)=>{s.phase=ph;if(po2)s.poss=po2;s.tick=0;};
    const addEv=(tipo,txt)=>{s.events=[{min:Math.round(s.min),tipo,txt},...s.events].slice(0,30);};
    const getScorer=(t)=>{
      const data=t==='A'?mA:mB; if(!data) return null;
      const pool=data.lineup.filter(j=>['Delantero Centro','Segunda Punta','Extremo Derecho','Extremo Izquierdo','Volante Ofensivo'].includes(j?.posicion));
      return pool.length?shortN(pool[Math.floor(Math.random()*pool.length)].nombre):null;
    };

    // Posesión real por frames
    if(s.pbTeam==='A') s.posFramesA++; else if(s.pbTeam==='B') s.posFramesB++;
    const tot=s.posFramesA+s.posFramesB||1;
    s.posA=Math.round(s.posFramesA/tot*100);

    // Mover pelota hacia portador
    const holder=s.pbTeam?tpl(s.pbTeam)[s.pbIdx]:null;
    if(holder&&ph!=='shotFly'){
      const fwd=(po==='A'?.025:-.025);
      s.ball.tx=clamp(holder.cx+fwd,.02,.98);
      s.ball.ty=clamp(holder.cy,.03,.97);
    }

    // ── Calcular targets de jugadores ──
    calcTargets(s);

    // ── Lógica de partido ──
    if(ph==='kickoff'){
      s.ball.tx=.5; s.ball.ty=.5;
      if(s.tick>18) chg('buildup',po);
    }
    else if(ph==='buildup'){
      // Pase cada 8-10 ticks
      if(s.tick%9===0&&Math.random()<.75){
        const team=tpl(po); const opts=team.map((_,i)=>i).filter(i=>i!==s.pbIdx&&i!==0);
        const ni=opts[Math.floor(Math.random()*opts.length)];
        s.pbTeam=po; s.pbIdx=ni;
        // Pelota vuela hacia destino
        s.ball.tx=clamp(team[ni].cx+rand(-.03,.03),.02,.98);
        s.ball.ty=clamp(team[ni].cy+rand(-.02,.02),.03,.97);
      }
      if(s.tick>50) chg(Math.random()<.72?'attack':'buildup',po==='A'?'B':'A');
    }
    else if(ph==='attack'){
      if(s.tick%6===0&&Math.random()<.7){
        // Pase rápido entre medios/delanteros
        const team=tpl(po);
        const fwds=team.map((_,i)=>i).filter(i=>{const r=BASE_HOME[i]?.r;return['ST','RW','LW','CM'].includes(r)&&i!==s.pbIdx;});
        if(fwds.length){const ni=fwds[Math.floor(Math.random()*fwds.length)];s.pbTeam=po;s.pbIdx=ni;}
      }
      if(s.tick>35){
        const r=Math.random();
        if(r<.55){ // Disparo
          const gx=po==='A'?.97:.03; const gy=rand(.4,.6);
          s.ball.tx=gx; s.ball.ty=gy;
          s.phase='shotFly'; s.shotPo=po; s.tick=0;
          s.pbTeam=null; s.pbIdx=null;
          po==='A'?s.tirA++:s.tirB++;
        }
        else if(r<.65){addEv('corner','🚩 Corner — '+(po==='A'?nomA:nomB));chg('corner',po);}
        else if(r<.75){addEv('falta','🤝 Falta — '+(po==='A'?nomB:nomA));po==='A'?s.falB++:s.falA++;chg('foul',po==='A'?'B':'A');}
        else chg('buildup',po==='A'?'B':'A');
      }
    }
    else if(ph==='shotFly'){
      // Esperar que la pelota llegue al arco (~4 ticks)
      if(s.tick>4){
        const onT=Math.random()<.52, isGol=onT&&Math.random()<.42;
        if(s.shotPo==='A'){if(onT)s.alA++;}else{if(onT)s.alB++;}
        if(isGol){
          const scorer=getScorer(s.shotPo);
          addEv('gol','⚽ GOL — '+(s.shotPo==='A'?nomA:nomB)+'!'+(scorer?` (${scorer})`:''));
          s.marc=s.shotPo==='A'?[s.marc[0]+1,s.marc[1]]:[s.marc[0],s.marc[1]+1];
          const popup={scorer,team:s.shotPo==='A'?nomA:nomB,min:Math.round(s.min),score:s.marc.join(' - ')};
          setTimeout(()=>{setGoalPopup(popup);if(goalTRef.current)clearTimeout(goalTRef.current);goalTRef.current=setTimeout(()=>setGoalPopup(null),4500);},50);
          setMarcador([...s.marc]);
          chg('goal',s.shotPo);
        } else {
          // GK saca
          s.ball.tx=s.shotPo==='A'?.18:.82; s.ball.ty=rand(.3,.7);
          const def=s.shotPo==='A'?'B':'A';
          s.pbTeam=def; s.pbIdx=3;
          if(onT&&Math.random()<.4){addEv('corner','🚩 Corner — '+(s.shotPo==='A'?nomA:nomB));chg('corner',s.shotPo);}
          else chg('buildup',def);
        }
      }
    }
    else if(ph==='goal'){
      if(s.tick>50){
        s.ball.tx=.5;s.ball.ty=.5;
        s.pA.forEach((p,i)=>{p.tx=BASE_HOME[i]?.x||p.tx;p.ty=BASE_HOME[i]?.y||p.ty;});
        s.pB.forEach((p,i)=>{p.tx=BASE_AWAY[i]?.x||p.tx;p.ty=BASE_AWAY[i]?.y||p.ty;});
        const next=po==='A'?'B':'A';
        s.pbTeam=next;s.pbIdx=9;chg('kickoff',next);
      }
    }
    else if(ph==='corner'){
      const cx=po==='A'?.985:.015,cy=s.tick%2===0?.03:.97;
      if(s.tick===1){s.pbTeam=po;s.pbIdx=7;s.ball.tx=cx;s.ball.ty=cy;po==='A'?s.corA++:s.corB++;}
      if(s.tick>22){s.ball.tx=po==='A'?rand(.68,.88):rand(.12,.32);s.ball.ty=rand(.38,.62);s.pbTeam=po;s.pbIdx=9;chg('attack',po);}
    }
    else if(ph==='foul'){if(s.tick>16) chg('buildup',po==='A'?'B':'A');}

    // ── Interpolar posiciones de jugadores ──
    const LR=.18;
    s.pA.forEach(p=>{p.cx=lerp(p.cx,p.tx||p.cx,LR);p.cy=lerp(p.cy,p.ty||p.cy,LR);p.hasBall=s.pbTeam==='A'&&s.pA.indexOf(p)===s.pbIdx;});
    s.pB.forEach(p=>{p.cx=lerp(p.cx,p.tx||p.cx,LR);p.cy=lerp(p.cy,p.ty||p.cy,LR);p.hasBall=s.pbTeam==='B'&&s.pB.indexOf(p)===s.pbIdx;});
    // Interpolar pelota
    const BS=ph==='shotFly'?.35:.20;
    s.ball.x=lerp(s.ball.x,s.ball.tx,BS); s.ball.y=lerp(s.ball.y,s.ball.ty,BS);

    // Fin del partido
    if(s.min>=90){s.running=false;setFase('fin');}

    // Actualizar display
    setPlayers([...s.pA.map(p=>({...p,x:p.cx,y:p.cy})),...s.pB.map(p=>({...p,x:p.cx,y:p.cy}))]);
    setBall({x:s.ball.x,y:s.ball.y});
    setMinuto(Math.round(s.min));
    setStats({posA:s.posA,tirA:s.tirA,tirB:s.tirB,alA:s.alA,alB:s.alB,corA:s.corA,corB:s.corB,falA:s.falA,falB:s.falB});
    setEvents([...s.events]);
  }

  const iniciar=useCallback(()=>{
    initState();
    simRef.current.running=true;
    if(intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current=setInterval(()=>tick(),Math.max(16,200/vel));
    setFase('jugando');setGoalPopup(null);setMarcador([0,0]);setMinuto(0);setEvents([]);
    setStats({posA:50,tirA:0,tirB:0,alA:0,alB:0,corA:0,corB:0,falA:0,falB:0});
    setSubsCount({A:0,B:0});setSubsLog([]);
    setPlayers([...lineup('A'),...lineup('B')]);setBall({x:.5,y:.5});
  },[vel]);

  useEffect(()=>{
    if(simRef.current){
      if(intervalRef.current) clearInterval(intervalRef.current);
      if(simRef.current.running) intervalRef.current=setInterval(()=>tick(),Math.max(16,200/vel));
    }
  },[vel]);

  useEffect(()=>()=>{if(intervalRef.current)clearInterval(intervalRef.current);if(goalTRef.current)clearTimeout(goalTRef.current);},[]);

  const doSub=(team,outIdx,inPlayer)=>{
    const s=simRef.current; if(!s) return;
    const arr=team==='A'?s.pA:s.pB;
    arr[outIdx]={...arr[outIdx],nombre:inPlayer.nombre,n:inPlayer.dorsal};
    const nm=team==='A'?nomA:nomB;
    const outN=shortN(arr[outIdx].nombre)||`#${arr[outIdx].n}`;
    s.events=[{min:Math.round(s.min),tipo:'cambio',txt:`🔄 Cambio ${nm}: ↑${shortN(inPlayer.nombre)} ↓${outN}`},...s.events].slice(0,30);
    setSubsCount(prev=>({...prev,[team]:prev[team]+1}));
    setSubsLog(prev=>[...prev,{team,in:inPlayer.nombre}]);
    setSubModal(null);
  };

  const bench=(team)=>{
    const data=team==='A'?mA:mB; if(!data) return [];
    const used=subsLog.filter(s=>s.team===team).map(s=>s.in);
    return data.bench.filter(p=>p&&!used.includes(p.nombre)).slice(0,12);
  };
  const guardar=()=>{onGuardar&&onGuardar({g1:simRef.current?.marc[0]||0,g2:simRef.current?.marc[1]||0});onClose();};

  const C={bg:'#021806',surfH:'#182f1b',glass:'rgba(11,70,25,0.4)',border:'rgba(255,255,255,0.1)',bv:'rgba(65,73,63,0.4)',gold:'#ffe16d',pr:'#99d599',err:'#ffb4ab',os:'#cdeacc',osv:'#c1c9bc'};
  const gc={background:C.glass,backdropFilter:'blur(12px)',WebkitBackdropFilter:'blur(12px)',border:`1px solid ${C.border}`,borderRadius:14};

  return(
    <div style={{position:'fixed',inset:0,background:C.bg,zIndex:400,overflowY:'auto',fontFamily:"'Inter',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800;900&family=Inter:wght@400;500;700&display=swap');
        @keyframes pulse2{0%,100%{transform:scale(1);opacity:.7}50%{transform:scale(1.6);opacity:0}}
        @keyframes goalPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}85%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(.9)}}
        .gp{animation:goalPop 4.5s ease forwards}
        .ev-s::-webkit-scrollbar{width:3px}.ev-s::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:2px}
        @keyframes ld{0%,100%{opacity:1}50%{opacity:.15}}.ld{animation:ld 1s infinite}
        @media(max-width:1024px){.sg{grid-template-columns:1fr!important}}
        @media(max-width:560px){.sname{font-size:.75rem!important}.snum{font-size:2.4rem!important}}
      `}</style>

      {/* HEADER */}
      <div style={{background:'rgba(9,36,14,.97)',borderBottom:`1px solid ${C.bv}`,padding:'.65rem 1.25rem',display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:20,boxShadow:'0 4px 0 rgba(0,0,0,.4)'}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{color:C.gold,fontWeight:800,fontSize:'1.05rem',fontFamily:'Montserrat,sans-serif',fontStyle:'italic'}}>FixtureAR</span>
          <div style={{height:20,width:1,background:'rgba(255,255,255,.15)'}}/>
          <span style={{color:C.pr,fontSize:'.8rem',fontWeight:600}}>{nomA} vs {nomB}</span>
        </div>
        <div style={{display:'flex',gap:5,alignItems:'center'}}>
          {fase==='jugando'&&[1,2,3].map(v=>(
            <button key={v} onClick={()=>setVel(v)} style={{padding:'4px 9px',borderRadius:6,border:'none',fontWeight:800,fontSize:'.68rem',cursor:'pointer',fontFamily:'Montserrat,sans-serif',background:vel===v?C.pr:'rgba(255,255,255,.1)',color:vel===v?'#003910':'rgba(255,255,255,.45)'}}>
              {v}×
            </button>
          ))}
          <button onClick={onClose} style={{background:'rgba(255,255,255,.07)',border:'none',color:'rgba(255,255,255,.45)',width:30,height:30,borderRadius:'50%',cursor:'pointer',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center',marginLeft:4}}>✕</button>
        </div>
      </div>

      {/* MARCADOR */}
      <div style={{background:'linear-gradient(135deg,rgba(9,36,14,.9),rgba(8,16,28,.9))',padding:'.8rem 1.5rem',borderBottom:`1px solid ${C.bv}`,position:'sticky',top:52,zIndex:15}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',maxWidth:1200,margin:'0 auto',gap:'1rem',flexWrap:'wrap'}}>
          {/* Team A */}
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:6,flex:1,minWidth:80}}>
            <div style={{width:58,height:58,borderRadius:'50%',background:C.surfH,border:`2px solid ${C.pr}`,overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center'}}>
              {mA?<img src={`https://flagcdn.com/w80/${flagIso(partido.equipoLocalMundial)}.png`} style={{width:'100%',height:'100%',objectFit:'cover'}} onError={e=>e.target.style.display='none'} alt=""/>
                :<div style={{width:'100%',height:'100%',background:'#1d4ed8',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.6rem'}}>🔵</div>}
            </div>
            <span className="sname" style={{color:C.os,fontWeight:700,fontSize:'.82rem',fontFamily:'Montserrat,sans-serif',textAlign:'center',maxWidth:110,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{nomA.toUpperCase()}</span>
            {fase==='jugando'&&mA&&subsCount.A<3&&<button onClick={()=>setSubModal('A')} style={{padding:'2px 8px',background:'rgba(153,213,153,.12)',border:'1px solid rgba(153,213,153,.3)',borderRadius:6,color:C.pr,fontSize:'.62rem',fontWeight:700,cursor:'pointer'}}>🔄 Cambio ({3-subsCount.A})</button>}
          </div>
          {/* Score */}
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,minWidth:130}}>
            <div style={{display:'flex',alignItems:'center',gap:5,background:'rgba(255,219,60,.12)',border:'1px solid rgba(255,219,60,.3)',padding:'3px 10px',borderRadius:20}}>
              <div className="ld" style={{width:7,height:7,borderRadius:'50%',background:'#ef4444'}}/>
              <span style={{color:C.gold,fontSize:'.63rem',fontWeight:800,letterSpacing:'.12em',fontFamily:'Montserrat,sans-serif'}}>LIVE</span>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:'1rem'}}>
              <span className="snum" style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'2.8rem',color:C.gold,lineHeight:1}}>{marcador[0]}</span>
              <span style={{color:'rgba(255,255,255,.2)',fontSize:'1.4rem',fontWeight:300}}>—</span>
              <span className="snum" style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'2.8rem',color:C.gold,lineHeight:1}}>{marcador[1]}</span>
            </div>
            <span style={{color:fase==='fin'?C.gold:C.pr,fontWeight:700,fontFamily:'Montserrat,sans-serif',fontSize:'.78rem'}}>
              {fase==='pre'?'PRE-PARTIDO':fase==='fin'?'⏱ FINAL':`⏱ ${minuto}'`}
            </span>
            {fase==='jugando'&&<div style={{height:3,background:'rgba(255,255,255,.1)',borderRadius:2,width:110,overflow:'hidden'}}><div style={{height:'100%',width:`${(minuto/90)*100}%`,background:C.pr,transition:'width .4s'}}/></div>}
          </div>
          {/* Team B */}
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:6,flex:1,minWidth:80}}>
            <div style={{width:58,height:58,borderRadius:'50%',background:C.surfH,border:`2px solid ${C.bv}`,overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center'}}>
              {mB?<img src={`https://flagcdn.com/w80/${flagIso(partido.equipoVisitanteMundial)}.png`} style={{width:'100%',height:'100%',objectFit:'cover'}} onError={e=>e.target.style.display='none'} alt=""/>
                :<div style={{width:'100%',height:'100%',background:'#b91c1c',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.6rem'}}>🔴</div>}
            </div>
            <span className="sname" style={{color:C.os,fontWeight:700,fontSize:'.82rem',fontFamily:'Montserrat,sans-serif',textAlign:'center',maxWidth:110,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{nomB.toUpperCase()}</span>
            {fase==='jugando'&&mB&&subsCount.B<3&&<button onClick={()=>setSubModal('B')} style={{padding:'2px 8px',background:'rgba(255,180,171,.1)',border:'1px solid rgba(255,180,171,.3)',borderRadius:6,color:C.err,fontSize:'.62rem',fontWeight:700,cursor:'pointer'}}>🔄 Cambio ({3-subsCount.B})</button>}
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="sg" style={{maxWidth:1200,margin:'0 auto',padding:'1rem 1.25rem 2rem',display:'grid',gridTemplateColumns:'1fr 300px',gap:16,alignItems:'start'}}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}>

          {/* PRE */}
          {fase==='pre'&&<section style={{...gc,padding:'2.5rem',textAlign:'center'}}>
            <div style={{fontSize:'3.5rem',marginBottom:'1rem'}}>⚽</div>
            <h2 style={{color:'white',fontWeight:900,fontSize:'1.35rem',fontFamily:'Montserrat,sans-serif',marginBottom:8}}>{nomA} vs {nomB}</h2>
            <p style={{color:C.osv,fontSize:'.85rem',marginBottom:'1.5rem'}}>{partido?.sede||'Campo neutral'}</p>
            <div style={{display:'flex',gap:8,justifyContent:'center',marginBottom:'1.25rem'}}>
              {[1,2,3].map(v=>(
                <button key={v} onClick={()=>setVel(v)} style={{padding:'9px 20px',borderRadius:8,border:`1px solid ${v===vel?C.pr:C.border}`,fontWeight:800,fontSize:'.85rem',cursor:'pointer',fontFamily:'Montserrat,sans-serif',background:v===vel?'rgba(153,213,153,.15)':'transparent',color:v===vel?C.pr:C.osv}}>
                  {v}× velocidad
                </button>
              ))}
            </div>
            <button onClick={iniciar} style={{padding:'14px 48px',background:C.pr,border:'none',borderRadius:8,fontWeight:900,fontSize:'1rem',cursor:'pointer',color:'#003910',fontFamily:'Montserrat,sans-serif',boxShadow:'0 4px 16px rgba(153,213,153,.3)'}}>▶ INICIAR PARTIDO</button>
          </section>}

          {/* CAMPO */}
          {(fase==='jugando'||fase==='fin')&&(
            <section style={{...gc,overflow:'hidden',padding:'10px 10px 0'}}>
              <div style={{position:'relative'}}>
                <Campo players={players} ball={ball} showNames={!!(mA||mB)}/>
                {/* POPUP GOL */}
                {goalPopup&&(
                  <div className="gp" style={{position:'absolute',top:'50%',left:'50%',zIndex:50,textAlign:'center',background:'linear-gradient(135deg,rgba(2,24,6,.98),rgba(9,18,32,.98))',border:'2px solid #ffe16d',borderRadius:22,padding:'1.5rem 2.5rem',boxShadow:'0 0 80px rgba(255,219,60,.5)',minWidth:240}}>
                    <div style={{fontSize:'3rem',marginBottom:4}}>⚽</div>
                    <div style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'2.2rem',color:'#ffe16d',letterSpacing:'.06em'}}>¡ G O L !</div>
                    {goalPopup.scorer&&<div style={{color:'white',fontWeight:700,fontSize:'1.1rem',marginTop:6}}>{goalPopup.scorer}</div>}
                    <div style={{color:C.pr,fontSize:'.88rem',marginTop:3}}>{goalPopup.team} · {goalPopup.min}'</div>
                    <div style={{marginTop:10,background:'rgba(255,219,60,.15)',border:'1px solid rgba(255,219,60,.4)',borderRadius:10,padding:'6px 20px',display:'inline-block'}}>
                      <span style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'1.6rem',color:'#ffe16d'}}>{goalPopup.score}</span>
                    </div>
                  </div>
                )}
              </div>
              {/* Leyenda + botones fin */}
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 12px',borderTop:`1px solid ${C.border}`,marginTop:6}}>
                <div style={{display:'flex',gap:'1.25rem'}}>
                  {[['#1d4ed8',nomA],['#b91c1c',nomB]].map(([c,n],i)=>(
                    <div key={i} style={{display:'flex',alignItems:'center',gap:5,fontSize:'.68rem',color:C.osv,fontWeight:600}}>
                      <div style={{width:10,height:10,borderRadius:'50%',background:c}}/>{n.toUpperCase().slice(0,12)}
                    </div>
                  ))}
                </div>
                {fase==='fin'&&<div style={{display:'flex',gap:8}}>
                  <button onClick={guardar} style={{padding:'7px 16px',background:C.pr,border:'none',borderRadius:8,fontWeight:800,cursor:'pointer',color:'#003910',fontSize:'.8rem',fontFamily:'Montserrat,sans-serif'}}>✅ Guardar</button>
                  <button onClick={iniciar} style={{padding:'7px 14px',background:'rgba(255,255,255,.08)',border:`1px solid ${C.border}`,borderRadius:8,fontWeight:600,cursor:'pointer',color:C.osv,fontSize:'.78rem'}}>🔄 Repetir</button>
                </div>}
              </div>
            </section>
          )}

          {/* Timeline */}
          {(fase==='jugando'||fase==='fin')&&<section style={{...gc,padding:'1rem 1.25rem'}}>
            <div style={{position:'relative',height:8,background:C.surfH,borderRadius:4,marginBottom:8}}>
              <div style={{position:'absolute',left:0,top:0,height:'100%',width:`${(minuto/90)*100}%`,background:C.pr,borderRadius:4,transition:'width .4s'}}/>
              {events.filter(e=>e.tipo==='gol').map((e,i)=>(
                <div key={i} title={e.txt} style={{position:'absolute',left:`${(e.min/90)*100}%`,top:'-7px',width:20,height:20,background:C.gold,borderRadius:'50%',border:`2px solid ${C.bg}`,transform:'translateX(-50%)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.72rem',cursor:'pointer',boxShadow:'0 0 8px rgba(255,219,60,.5)'}}>⚽</div>
              ))}
              {events.filter(e=>e.tipo==='cambio').map((e,i)=>(
                <div key={i} title={e.txt} style={{position:'absolute',left:`${(e.min/90)*100}%`,top:'-5px',width:14,height:14,background:'#60a5fa',borderRadius:'50%',border:`2px solid ${C.bg}`,transform:'translateX(-50%)',fontSize:'.55rem',display:'flex',alignItems:'center',justifyContent:'center'}}>🔄</div>
              ))}
            </div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:'.58rem',color:C.osv}}>
              <span>0'</span><div style={{display:'flex',gap:10}}><span>⚽ Gol</span><span>🔄 Cambio</span></div><span>90'</span>
            </div>
          </section>}
        </div>

        {/* PANEL DERECHO */}
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          <section style={{...gc,padding:'1.3rem'}}>
            <h3 style={{fontFamily:'Montserrat,sans-serif',fontWeight:700,fontSize:'.95rem',color:C.gold,marginBottom:'1rem',paddingBottom:'.65rem',borderBottom:`1px solid ${C.bv}`}}>ESTADÍSTICAS</h3>
            {[['Posesión',`${stats.posA}%`,`${100-stats.posA}%`,stats.posA,100-stats.posA],
              ['Tiros',stats.tirA,stats.tirB,stats.tirA,stats.tirB],
              ['Al arco',stats.alA,stats.alB,stats.alA,stats.alB],
              ['Corners',stats.corA,stats.corB,stats.corA,stats.corB],
              ['Faltas',stats.falA,stats.falB,stats.falA,stats.falB]
            ].map(([lb,a,b,va,vb])=>{
              const t=(+va+(+vb))||1;
              return(<div key={lb} style={{marginBottom:'1rem'}}>
                <div style={{display:'flex',justifyContent:'space-between',marginBottom:5}}>
                  <span style={{fontWeight:800,color:C.pr,fontSize:'.88rem',minWidth:30}}>{a}</span>
                  <span style={{color:'rgba(205,234,204,.4)',fontSize:'.66rem',fontWeight:700,letterSpacing:'.06em',textTransform:'uppercase'}}>{lb}</span>
                  <span style={{fontWeight:800,color:C.err,fontSize:'.88rem',minWidth:30,textAlign:'right'}}>{b}</span>
                </div>
                <div style={{height:6,background:'rgba(255,255,255,.08)',borderRadius:3,overflow:'hidden',display:'flex'}}>
                  <div style={{width:`${va/t*100}%`,background:C.pr,transition:'width .5s'}}/>
                  <div style={{flex:1,background:C.err}}/>
                </div>
              </div>);
            })}
          </section>
          <section style={{...gc,padding:'1.3rem'}}>
            <h3 style={{fontFamily:'Montserrat,sans-serif',fontWeight:700,fontSize:'.95rem',color:C.gold,marginBottom:'1rem',paddingBottom:'.65rem',borderBottom:`1px solid ${C.bv}`}}>EVENTOS</h3>
            <div className="ev-s" style={{maxHeight:280,overflowY:'auto',position:'relative'}}>
              <div style={{position:'absolute',left:13,top:4,bottom:4,width:2,background:C.bv}}/>
              {events.length===0?<p style={{color:'rgba(255,255,255,.2)',fontSize:'.75rem',paddingLeft:30}}>Esperando...</p>
                :events.map((e,i)=>{
                  const isG=e.tipo==='gol',isC=e.tipo==='cambio';
                  return(<div key={i} style={{display:'flex',gap:8,marginBottom:12,alignItems:'flex-start',position:'relative',zIndex:1}}>
                    <div style={{width:28,height:28,borderRadius:'50%',background:isG?'rgba(11,70,25,.9)':isC?'rgba(96,165,250,.15)':'rgba(255,255,255,.07)',border:`1px solid ${isG?'rgba(153,213,153,.6)':isC?'rgba(96,165,250,.4)':C.border}`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,fontSize:'.82rem'}}>
                      {isG?'⚽':isC?'🔄':'🟨'}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',justifyContent:'space-between',gap:4}}>
                        <span style={{color:isG?C.os:'rgba(255,255,255,.65)',fontWeight:isG?700:400,fontSize:'.75rem',lineHeight:1.4}}>{e.txt}</span>
                        <span style={{color:C.osv,fontSize:'.62rem',fontWeight:700,flexShrink:0,fontFamily:'Montserrat,sans-serif'}}>{e.min}'</span>
                      </div>
                    </div>
                  </div>);
                })}
            </div>
          </section>
        </div>
      </div>

      {/* MODAL CAMBIO */}
      {subModal&&(
        <div onClick={()=>setSubModal(null)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.8)',zIndex:500,display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#0d1a10',border:`1px solid ${C.border}`,borderRadius:'20px 20px 0 0',width:'100%',maxWidth:480,maxHeight:'80vh',overflow:'hidden',display:'flex',flexDirection:'column',boxShadow:'0 -8px 40px rgba(0,0,0,.5)'}}>
            <div style={{padding:'10px 0 0',display:'flex',justifyContent:'center'}}><div style={{width:36,height:4,borderRadius:2,background:C.bv}}/></div>
            <div style={{padding:'1rem 1.5rem',borderBottom:`1px solid ${C.bv}`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{color:'white',fontWeight:800,fontSize:'.95rem',fontFamily:'Montserrat,sans-serif'}}>🔄 Cambio — {subModal==='A'?nomA:nomB}</span>
              <button onClick={()=>setSubModal(null)} style={{background:'none',border:'none',color:C.osv,cursor:'pointer',fontSize:'1.2rem'}}>✕</button>
            </div>
            <div style={{flex:1,overflowY:'auto',padding:'1rem 1.5rem'}}>
              <p style={{color:C.osv,fontSize:'.8rem',marginBottom:'.75rem'}}>Elegí quién entra:</p>
              {bench(subModal).map((player,i)=>{
                const lineup_i=(simRef.current?.[subModal==='A'?'pA':'pB']||[]).findIndex(p=>p.r==='ST'||p.r==='RW'||p.r==='LW');
                return(
                  <div key={i} onClick={()=>{const arr=simRef.current?.[subModal==='A'?'pA':'pB']||[];const idx=arr.findIndex((p,pi)=>pi!==0&&pi>4);doSub(subModal,lineup_i>0?lineup_i:9,player);}}
                    style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',borderRadius:10,cursor:'pointer',marginBottom:6,background:'rgba(255,255,255,.04)',border:`1px solid ${C.border}`,transition:'background .15s'}}
                    onMouseEnter={e=>e.currentTarget.style.background='rgba(153,213,153,.08)'}
                    onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.04)'}>
                    <div style={{width:28,height:28,borderRadius:6,background:'#065f46',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.75rem',fontWeight:900,color:'white',flexShrink:0}}>{player.dorsal}</div>
                    <div style={{flex:1}}>
                      <div style={{color:'white',fontWeight:600,fontSize:'.85rem'}}>{player.nombre}</div>
                      <div style={{color:C.osv,fontSize:'.65rem'}}>{player.posicion}</div>
                    </div>
                    <span style={{color:C.pr,fontSize:'.75rem',fontWeight:700}}>Entra ›</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}