import React, { useState, useEffect, useRef, useCallback } from 'react';
import { EQUIPOS_MUNDIAL } from './MundialData';

const FW=560, FH=340;

const BASE_HOME=[
  {x:.07,y:.50,r:'GK'},{x:.20,y:.20,r:'RB'},{x:.20,y:.38,r:'CB'},
  {x:.20,y:.62,r:'CB'},{x:.20,y:.80,r:'LB'},{x:.40,y:.28,r:'CM'},
  {x:.40,y:.50,r:'CDM'},{x:.40,y:.72,r:'CM'},{x:.65,y:.20,r:'RW'},
  {x:.65,y:.50,r:'ST'},{x:.65,y:.80,r:'LW'},
];
const BASE_AWAY=BASE_HOME.map(p=>({...p,x:1-p.x}));

const lerp=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const dist=(x1,y1,x2,y2)=>Math.sqrt((x1-x2)**2+(y1-y2)**2);

function buildMundialTeam(cod){
  const eq=EQUIPOS_MUNDIAL.find(e=>e.codigo===cod);
  if(!eq)return null;
  const slots={GK:[],DEF:[],MID:[],FWD:[]};
  eq.jugadores.forEach(j=>{
    const p=j.posicion;
    if(p==='Arquero')slots.GK.push(j);
    else if(['Defensor Central','Lateral Derecho','Lateral Izquierdo'].includes(p))slots.DEF.push(j);
    else if(['Mediocampista','Volante Ofensivo'].includes(p))slots.MID.push(j);
    else slots.FWD.push(j);
  });
  const lineup=[slots.GK[0],...slots.DEF.slice(0,4),...slots.MID.slice(0,3),...slots.FWD.slice(0,3)].filter(Boolean);
  const bench=eq.jugadores.filter(j=>!lineup.includes(j));
  return{eq,lineup,bench};
}

function shortN(n){
  if(!n)return'?';
  const p=n.trim().split(' ');
  return p.length===1?p[0].slice(0,9):p[p.length-1].length>2?p[p.length-1]:p[0];
}

function flagIso(c){
  const m={ARG:'ar',BRA:'br',URU:'uy',COL:'co',ECU:'ec',PAR:'py',VEN:'ve',USA:'us',MEX:'mx',CAN:'ca',FRA:'fr',ESP:'es',ENG:'gb-eng',GER:'de',POR:'pt',NED:'nl',BEL:'be',CRO:'hr',SUI:'ch',AUT:'at',TUR:'tr',SRB:'rs',SCO:'gb-sct',DEN:'dk',POL:'pl',UKR:'ua',HUN:'hu',MAR:'ma',SEN:'sn',NGA:'ng',RSA:'za',ALG:'dz',CMR:'cm',EGY:'eg',TUN:'tn',COD:'cd',GHA:'gh',JPN:'jp',KOR:'kr',IRN:'ir',AUS:'au',KSA:'sa',QAT:'qa',IRQ:'iq',JOR:'jo',NZL:'nz',CRC:'cr',HON:'hn'};
  return m[c]||'un';
}

function Campo({players,ball,showNames}){
  return(
    <div style={{position:'relative',width:'100%',paddingBottom:'60.7%',overflow:'hidden',borderRadius:14,boxShadow:'0 12px 40px rgba(0,0,0,.7)'}}>
      <svg style={{position:'absolute',inset:0,width:'100%',height:'100%'}} viewBox={`0 0 ${FW} ${FH}`}>
        <defs>
          <pattern id="gr2" x="0" y="0" width="56" height={FH} patternUnits="userSpaceOnUse">
            <rect width="28" height={FH} fill="#1a7228"/><rect x="28" width="28" height={FH} fill="#1d7a2c"/>
          </pattern>
        </defs>
        <rect width={FW} height={FH} fill="url(#gr2)"/>
        <rect x="8" y="8" width={FW-16} height={FH-16} fill="none" stroke="rgba(255,255,255,.65)" strokeWidth="2"/>
        <line x1={FW/2} y1="8" x2={FW/2} y2={FH-8} stroke="rgba(255,255,255,.55)" strokeWidth="1.8"/>
        <circle cx={FW/2} cy={FH/2} r="52" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.8"/>
        <circle cx={FW/2} cy={FH/2} r="4" fill="rgba(255,255,255,.65)"/>
        <rect x="8" y={FH*.2} width="82" height={FH*.6} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.6)" strokeWidth="1.8"/>
        <rect x="8" y={FH*.36} width="28" height={FH*.28} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.3"/>
        <rect x={FW-90} y={FH*.2} width="82" height={FH*.6} fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.6)" strokeWidth="1.8"/>
        <rect x={FW-36} y={FH*.36} width="28" height={FH*.28} fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.3"/>
        <rect x="3" y={FH*.39} width="6" height={FH*.22} fill="rgba(255,255,255,.2)" stroke="white" strokeWidth="2.5"/>
        <rect x={FW-9} y={FH*.39} width="6" height={FH*.22} fill="rgba(255,255,255,.2)" stroke="white" strokeWidth="2.5"/>
        <circle cx="58" cy={FH/2} r="3" fill="rgba(255,255,255,.65)"/>
        <circle cx={FW-58} cy={FH/2} r="3" fill="rgba(255,255,255,.65)"/>
        <path d={`M 90 ${FH*.28} A 56 56 0 0 1 90 ${FH*.72}`} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.4"/>
        <path d={`M ${FW-90} ${FH*.28} A 56 56 0 0 0 ${FW-90} ${FH*.72}`} fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.4"/>
        {[[8,8,22,8,8,22],[FW-8,8,FW-22,8,FW-8,22],[8,FH-8,22,FH-8,8,FH-22],[FW-8,FH-8,FW-22,FH-8,FW-8,FH-22]].map(([x1,y1,x2,y2,x3,y3],i)=>(
          <path key={i} d={`M${x1} ${y1} Q${x2} ${y2} ${x3} ${y3}`} fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="1.5"/>
        ))}
      </svg>

      {players.filter(p=>p.team==='A').map((p,i)=>(
        <div key={`a${i}`} style={{position:'absolute',left:`calc(${p.x*100}% - 16px)`,top:`calc(${p.y*100}% - 16px)`,transition:'left .18s ease-out, top .18s ease-out',zIndex:10,pointerEvents:'none'}}>
          {p.hasBall&&<div style={{position:'absolute',inset:-7,borderRadius:'50%',border:'2px solid rgba(100,220,140,.8)',opacity:.8,animation:'pulse2 1s infinite'}}/>}
          <div style={{width:32,height:32,borderRadius:'50%',background:p.r==='GK'?'#0c3d6e':'#1e40af',border:'2.5px solid rgba(255,255,255,.9)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 2px 8px rgba(0,0,0,.8)'}}>
            <span style={{color:'white',fontWeight:900,fontSize:10,lineHeight:1}}>{p.n}</span>
          </div>
          {showNames&&p.nombre&&<div style={{position:'absolute',top:34,left:'50%',transform:'translateX(-50%)',whiteSpace:'nowrap',color:'white',fontSize:8.5,fontWeight:700,textShadow:'0 1px 4px rgba(0,0,0,1)',background:'rgba(0,0,0,.5)',borderRadius:3,padding:'1px 4px'}}>{shortN(p.nombre)}</div>}
        </div>
      ))}

      {players.filter(p=>p.team==='B').map((p,i)=>(
        <div key={`b${i}`} style={{position:'absolute',left:`calc(${p.x*100}% - 16px)`,top:`calc(${p.y*100}% - 16px)`,transition:'left .18s ease-out, top .18s ease-out',zIndex:10,pointerEvents:'none'}}>
          {p.hasBall&&<div style={{position:'absolute',inset:-7,borderRadius:'50%',border:'2px solid rgba(255,140,130,.8)',opacity:.8,animation:'pulse2 1s infinite'}}/>}
          <div style={{width:32,height:32,borderRadius:'50%',background:p.r==='GK'?'#7c1a1a':'#b91c1c',border:'2.5px solid rgba(255,255,255,.9)',display:'flex',alignItems:'center',justifyContent:'center',boxShadow:'0 2px 8px rgba(0,0,0,.8)'}}>
            <span style={{color:'white',fontWeight:900,fontSize:10,lineHeight:1}}>{p.n}</span>
          </div>
          {showNames&&p.nombre&&<div style={{position:'absolute',top:34,left:'50%',transform:'translateX(-50%)',whiteSpace:'nowrap',color:'white',fontSize:8.5,fontWeight:700,textShadow:'0 1px 4px rgba(0,0,0,1)',background:'rgba(0,0,0,.5)',borderRadius:3,padding:'1px 4px'}}>{shortN(p.nombre)}</div>}
        </div>
      ))}

      <div style={{position:'absolute',left:`calc(${ball.x*100}% - 13px)`,top:`calc(${ball.y*100}% - 13px)`,transition:'left .08s linear, top .08s linear',zIndex:20,fontSize:26,lineHeight:1,filter:'drop-shadow(0 2px 4px rgba(0,0,0,.9))',userSelect:'none',pointerEvents:'none'}}>⚽</div>
    </div>
  );
}

export default function SimuladorPartido({partido,onClose,onGuardar}){
  const nomA=partido?.equipoLocal||'Local';
  const nomB=partido?.equipoVisitante||'Visitante';
  const mA=partido?.equipoLocalMundial?buildMundialTeam(partido.equipoLocalMundial):null;
  const mB=partido?.equipoVisitanteMundial?buildMundialTeam(partido.equipoVisitanteMundial):null;

  const makeLineup=(team)=>{
    const base=team==='A'?BASE_HOME:BASE_AWAY;
    const data=team==='A'?mA:mB;
    return base.map((slot,i)=>{
      const j=data?.lineup[i];
      return{...slot,team,n:j?.dorsal||i+1,nombre:j?.nombre||null,hasBall:false,cx:slot.x,cy:slot.y,tx:slot.x,ty:slot.y};
    });
  };

  const [fase,setFase]=useState('pre');
  const [vel,setVel]=useState(1);
  const [marcador,setMarcador]=useState([0,0]);
  const [minuto,setMinuto]=useState(0);
  const [events,setEvents]=useState([]);
  const [stats,setStats]=useState({posA:50,tirA:0,tirB:0,alA:0,alB:0,corA:0,corB:0,falA:0,falB:0});
  const [goalPopup,setGoalPopup]=useState(null);
  const [players,setPlayers]=useState([]);
  const [ball,setBall]=useState({x:.5,y:.5});
  const [subModal,setSubModal]=useState(null);
  const [subsCount,setSubsCount]=useState({A:0,B:0});
  const [subsLog,setSubsLog]=useState([]);

  const S=useRef(null); // simulation state
  const iRef=useRef(null);
  const goalTRef=useRef(null);

  const calcTargets=useCallback((s)=>{
    const att=s.poss;
    const bx=s.ball.x, by=s.ball.y;

    const processTeam=(arr,isAtt,isHome)=>{
      const base=isHome?BASE_HOME:BASE_AWAY;
      const dir=isHome?1:-1;
      arr.forEach((p,i)=>{
        const b=base[i];
        let tx,ty;
        const drift=rand(-.015,.015);
        const driftY=rand(-.015,.015);

        if(isAtt){
          // Equipo atacante: se abre hacia el arco rival
          switch(b.r){
            case'GK': tx=clamp(b.x+dir*.02,.04,.18); ty=clamp(by,.32,.68); break;
            case'CB': tx=clamp(b.x+dir*(.15+(bx-.5)*dir*.2),.1,.65); ty=clamp(b.y+(by-.5)*.15+driftY,.12,.88); break;
            case'RB': tx=clamp(b.x+dir*(.18+(bx-.5)*dir*.15),.1,.88); ty=clamp(.18+(by-.5)*.1+drift,.06,.44); break;
            case'LB': tx=clamp(b.x+dir*(.18+(bx-.5)*dir*.15),.1,.88); ty=clamp(.82+(by-.5)*.1+drift,.56,.94); break;
            case'CDM': tx=clamp(bx*dir*.4+b.x,.22,.72); ty=clamp(by*.3+.35+drift,.18,.82); break;
            case'CM': tx=clamp(bx*dir*.5+b.x*.5,.28,.82); ty=clamp(b.y+(by-b.y)*.4+driftY,.1,.9); break;
            case'RW': tx=clamp(bx*dir*.3+.55,.4,.96); ty=clamp(.12+(by-.5)*.05+drift,.04,.36); break;
            case'LW': tx=clamp(bx*dir*.3+.55,.4,.96); ty=clamp(.88+(by-.5)*.05+drift,.64,.96); break;
            case'ST': tx=clamp(bx*dir*.2+.6,.45,.97); ty=clamp(by*.4+.3+drift,.12,.88); break;
            default:  tx=clamp(b.x+dir*.1,.1,.9); ty=clamp(b.y+driftY,.1,.9);
          }
        } else {
          // Equipo defensivo: bloque compacto, pressing al portador
          const holder=(att==='A'?s.pA:s.pB)[s.pbIdx];
          const pressD=holder?dist(p.cx,p.cy,holder.cx,holder.cy):1;
          const press=b.r!=='GK'&&pressD<.25;

          if(press&&holder){
            tx=clamp(holder.cx+(rand(-.08,.08)),.05,.95);
            ty=clamp(holder.cy+(rand(-.08,.08)),.05,.95);
          } else {
            switch(b.r){
              case'GK': tx=clamp(b.x-dir*.02,.04,.18); ty=clamp(by,.32,.68); break;
              case'CB': tx=clamp(b.x-dir*.05,.08,.55); ty=clamp(b.y+(by-.5)*.1+driftY,.12,.88); break;
              case'RB': tx=clamp(b.x-dir*.02,.06,.5); ty=clamp(.2+driftY,.06,.48); break;
              case'LB': tx=clamp(b.x-dir*.02,.06,.5); ty=clamp(.8+driftY,.52,.94); break;
              case'CDM': tx=clamp(b.x-dir*.12,.18,.62); ty=clamp(b.y+(by-.5)*.2+driftY,.18,.82); break;
              case'CM': tx=clamp(b.x-dir*.18,.14,.68); ty=clamp(b.y+(by-.5)*.25+driftY,.1,.9); break;
              case'RW': tx=clamp(b.x-dir*.22,.1,.7); ty=clamp(.18+driftY,.06,.42); break;
              case'LW': tx=clamp(b.x-dir*.22,.1,.7); ty=clamp(.82+driftY,.58,.94); break;
              case'ST': tx=clamp(b.x-dir*.28,.1,.72); ty=clamp(by*.3+.35+drift,.18,.82); break;
              default:  tx=clamp(b.x-dir*.1,.1,.9); ty=clamp(b.y+driftY,.1,.9);
            }
          }
        }
        // Esparcir jugadores cercanos (anti-clustering)
        arr.forEach((q,j)=>{
          if(j===i)return;
          const d=dist(tx,ty,q.cx,q.cy);
          if(d<.07){tx+=rand(-.04,.04);ty+=rand(-.04,.04);}
        });
        p.tx=clamp(tx,.03,.97); p.ty=clamp(ty,.03,.97);
      });
    };

    processTeam(s.pA, att==='A', true);
    processTeam(s.pB, att==='B', false);
  },[]);

  const tick=useCallback(()=>{
    const s=S.current; if(!s||!s.running)return;
    s.tick++; s.min=Math.min(90,s.min+.45);
    const po=s.poss, ph=s.phase;
    const tpl=t=>t==='A'?s.pA:s.pB;
    const chg=(p2,po2)=>{s.phase=p2;if(po2)s.poss=po2;s.tick=0;};

    const addEv=(tipo,txt)=>{
      s.newEvent={min:Math.round(s.min),tipo,txt};
      s.events=[s.newEvent,...s.events].slice(0,30);
    };

    const getScorer=t=>{
      const data=t==='A'?mA:mB; if(!data)return null;
      const pool=data.lineup.filter(j=>j&&['Delantero Centro','Segunda Punta','Extremo Derecho','Extremo Izquierdo','Volante Ofensivo'].includes(j.posicion));
      return pool.length?shortN(pool[Math.floor(Math.random()*pool.length)].nombre):null;
    };

    // Posesión
    if(s.pbTeam==='A')s.posFramesA++;else if(s.pbTeam==='B')s.posFramesB++;
    const tot=(s.posFramesA+s.posFramesB)||1;
    s.posA=Math.round(s.posFramesA/tot*100);

    // Mover pelota hacia portador
    const holder=s.pbTeam?tpl(s.pbTeam)[s.pbIdx]:null;
    if(holder&&ph!=='shotFly'&&ph!=='cornerFly'){
      const fwd=po==='A'?.018:-.018;
      const wobble=rand(-.008,.008);
      s.ball.tx=clamp(holder.cx+fwd,.02,.98);
      s.ball.ty=clamp(holder.cy+wobble,.02,.98);
    }

    calcTargets(s);

    // ── Fases de juego ──
    if(ph==='kickoff'){
      s.ball.tx=.5; s.ball.ty=.5;
      if(s.tick>12){s.pbTeam=po;s.pbIdx=9;chg('buildup',po);}
    }
    else if(ph==='buildup'){
      // Pases cortos frecuentes
      if(s.tick%7===0&&Math.random()<.8){
        const team=tpl(po);
        const opts=team.map((_,i)=>i).filter(i=>i!==s.pbIdx);
        const ni=opts[Math.floor(Math.random()*opts.length)];
        s.pbTeam=po; s.pbIdx=ni;
        s.ball.tx=clamp(team[ni].cx+rand(-.02,.02),.02,.98);
        s.ball.ty=clamp(team[ni].cy+rand(-.015,.015),.02,.98);
      }
      // Pierde posesión ocasionalmente
      if(s.tick>30&&Math.random()<.12){
        const opp=po==='A'?'B':'A';
        s.pbTeam=opp; s.pbIdx=Math.floor(Math.random()*6)+5;
        chg('buildup',opp); return;
      }
      if(s.tick>45) chg(Math.random()<.68?'attack':'buildup', po);
    }
    else if(ph==='attack'){
      // Pases rápidos en ataque
      if(s.tick%5===0&&Math.random()<.75){
        const team=tpl(po);
        const fwdRoles=['ST','RW','LW','CM','CDM'];
        const fwds=team.map((_,i)=>i).filter(i=>fwdRoles.includes(BASE_HOME[i]?.r)&&i!==s.pbIdx);
        if(fwds.length){const ni=fwds[Math.floor(Math.random()*fwds.length)];s.pbTeam=po;s.pbIdx=ni;}
      }
      if(s.tick>28){
        const r=Math.random();
        if(r<.48){
          // Tiro
          const gx=po==='A'?.975:.025;
          const gy=rand(.38,.62);
          s.ball.tx=gx; s.ball.ty=gy;
          s.phase='shotFly'; s.shotPo=po; s.tick=0; s.pbTeam=null; s.pbIdx=null;
          po==='A'?s.tirA++:s.tirB++;
        } else if(r<.58){
          addEv('corner','🚩 Corner — '+(po==='A'?nomA:nomB));
          s.pbTeam=po; chg('corner',po);
        } else if(r<.70){
          addEv('falta','🟨 Falta — '+(po==='A'?nomB:nomA));
          po==='A'?s.falB++:s.falA++;
          chg('foul', po==='A'?'B':'A');
        } else {
          // Pérdida de balón
          const opp=po==='A'?'B':'A';
          s.pbTeam=opp; s.pbIdx=Math.floor(Math.random()*5)+1;
          chg('buildup',opp);
        }
      }
    }
    else if(ph==='shotFly'){
      const BS=.42;
      s.ball.x=lerp(s.ball.x,s.ball.tx,BS);
      s.ball.y=lerp(s.ball.y,s.ball.ty,BS);
      if(s.tick>5){
        const onT=Math.random()<.50, isGol=onT&&Math.random()<.38;
        if(s.shotPo==='A'){if(onT)s.alA++;}else{if(onT)s.alB++;}
        if(isGol){
          const scorer=getScorer(s.shotPo);
          const txt='⚽ GOL — '+(s.shotPo==='A'?nomA:nomB)+'!'+(scorer?` (${scorer})`:'');
          addEv('gol',txt);
          s.marc=s.shotPo==='A'?[s.marc[0]+1,s.marc[1]]:[s.marc[0],s.marc[1]+1];
          const popup={scorer,team:s.shotPo==='A'?nomA:nomB,min:Math.round(s.min),score:`${s.marc[0]} - ${s.marc[1]}`};
          setTimeout(()=>{
            setGoalPopup(popup);
            if(goalTRef.current)clearTimeout(goalTRef.current);
            goalTRef.current=setTimeout(()=>setGoalPopup(null),4000);
          },50);
          chg('goal',s.shotPo);
        } else {
          const def=s.shotPo==='A'?'B':'A';
          s.ball.tx=s.shotPo==='A'?.16:.84; s.ball.ty=rand(.35,.65);
          s.pbTeam=def; s.pbIdx=0; // GK saca
          if(onT&&Math.random()<.35){
            addEv('corner','🚩 Corner — '+(s.shotPo==='A'?nomA:nomB));
            chg('corner',s.shotPo);
          } else {
            chg('buildup',def);
          }
        }
      }
    }
    else if(ph==='goal'){
      if(s.tick>55){
        s.ball.tx=.5; s.ball.ty=.5;
        s.pA.forEach((p,i)=>{p.tx=BASE_HOME[i]?.x||.5;p.ty=BASE_HOME[i]?.y||.5;});
        s.pB.forEach((p,i)=>{p.tx=BASE_AWAY[i]?.x||.5;p.ty=BASE_AWAY[i]?.y||.5;});
        const next=po==='A'?'B':'A';
        s.pbTeam=next; s.pbIdx=9;
        chg('kickoff',next);
      }
    }
    else if(ph==='corner'){
      const cx=po==='A'?.99:.01, cy=s.tick%2===0?.02:.98;
      if(s.tick===1){
        s.pbTeam=po; s.pbIdx=8;
        s.ball.tx=cx; s.ball.ty=cy;
        po==='A'?s.corA++:s.corB++;
      }
      if(s.tick>20){
        s.ball.tx=po==='A'?rand(.62,.85):rand(.15,.38);
        s.ball.ty=rand(.35,.65);
        s.pbTeam=po; s.pbIdx=9;
        chg('attack',po);
      }
    }
    else if(ph==='foul'){
      if(s.tick>18) chg('buildup',po==='A'?'B':'A');
    }

    // ── Interpolación suave de jugadores ──
    const LR=.14; // lerp rate — más bajo = más suave
    s.pA.forEach((p,i)=>{
      p.cx=lerp(p.cx,p.tx,LR)+(rand(-.002,.002)); // micro-jitter
      p.cy=lerp(p.cy,p.ty,LR)+(rand(-.002,.002));
      p.hasBall=s.pbTeam==='A'&&i===s.pbIdx;
    });
    s.pB.forEach((p,i)=>{
      p.cx=lerp(p.cx,p.tx,LR)+(rand(-.002,.002));
      p.cy=lerp(p.cy,p.ty,LR)+(rand(-.002,.002));
      p.hasBall=s.pbTeam==='B'&&i===s.pbIdx;
    });

    // Pelota
    if(ph!=='shotFly'){
      const BL=.22;
      s.ball.x=lerp(s.ball.x,s.ball.tx,BL);
      s.ball.y=lerp(s.ball.y,s.ball.ty,BL);
    }

    if(s.min>=90){s.running=false;}

    // ── Actualizar React ──
    setPlayers([
      ...s.pA.map(p=>({...p,x:p.cx,y:p.cy})),
      ...s.pB.map(p=>({...p,x:p.cx,y:p.cy})),
    ]);
    setBall({x:s.ball.x,y:s.ball.y});
    setMinuto(Math.round(s.min));
    setMarcador([s.marc[0],s.marc[1]]);
    setStats({posA:s.posA,tirA:s.tirA,tirB:s.tirB,alA:s.alA,alB:s.alB,corA:s.corA,corB:s.corB,falA:s.falA,falB:s.falB});
    setEvents([...s.events]);
    if(s.min>=90) setFase('fin');
  },[calcTargets,mA,mB,nomA,nomB]);

  const iniciar=useCallback(()=>{
    const pA=makeLineup('A'), pB=makeLineup('B');
    S.current={
      pA,pB,
      ball:{x:.5,y:.5,tx:.5,ty:.5},
      poss:'A',pbTeam:'A',pbIdx:9,
      phase:'kickoff',tick:0,
      min:0,marc:[0,0],events:[],newEvent:null,
      posA:50,tirA:0,tirB:0,alA:0,alB:0,corA:0,corB:0,falA:0,falB:0,
      posFramesA:0,posFramesB:0,running:true,
    };
    if(iRef.current)clearInterval(iRef.current);
    iRef.current=setInterval(tick,Math.max(16,180/1));
    setFase('jugando');
    setMarcador([0,0]);setMinuto(0);setEvents([]);
    setStats({posA:50,tirA:0,tirB:0,alA:0,alB:0,corA:0,corB:0,falA:0,falB:0});
    setGoalPopup(null);setSubsCount({A:0,B:0});setSubsLog([]);
    setPlayers([...pA.map(p=>({...p,x:p.cx,y:p.cy})),...pB.map(p=>({...p,x:p.cx,y:p.cy}))]);
    setBall({x:.5,y:.5});
  },[tick]);

  const [velLocal,setVelLocal]=useState(1);
  useEffect(()=>{
    if(S.current?.running){
      if(iRef.current)clearInterval(iRef.current);
      iRef.current=setInterval(tick,Math.max(16,180/velLocal));
    }
    setVel(velLocal);
  },[velLocal,tick]);

  useEffect(()=>()=>{
    if(iRef.current)clearInterval(iRef.current);
    if(goalTRef.current)clearTimeout(goalTRef.current);
  },[]);

  const doSub=(team,inPlayer)=>{
    const s=S.current; if(!s)return;
    const arr=team==='A'?s.pA:s.pB;
    const outIdx=arr.findIndex((_,i)=>i>0&&i<arr.length-1);
    if(outIdx<0)return;
    const outN=shortN(arr[outIdx].nombre)||`#${arr[outIdx].n}`;
    arr[outIdx]={...arr[outIdx],nombre:inPlayer.nombre,n:inPlayer.dorsal};
    const nm=team==='A'?nomA:nomB;
    const txt=`🔄 ${nm}: ↑${shortN(inPlayer.nombre)} ↓${outN}`;
    s.events=[{min:Math.round(s.min),tipo:'cambio',txt},...s.events].slice(0,30);
    setSubsCount(prev=>({...prev,[team]:prev[team]+1}));
    setSubsLog(prev=>[...prev,{team,in:inPlayer.nombre}]);
    setEvents([...s.events]);
    setSubModal(null);
  };

  const bench=team=>{
    const data=team==='A'?mA:mB; if(!data)return[];
    const used=subsLog.filter(s=>s.team===team).map(s=>s.in);
    return data.bench.filter(p=>p&&!used.includes(p.nombre)).slice(0,12);
  };

  const guardar=()=>{
    onGuardar&&onGuardar({g1:S.current?.marc[0]||0,g2:S.current?.marc[1]||0});
    onClose();
  };

  // Colores
  const BG='#021806', CARD='rgba(11,70,25,0.45)', BORDER='rgba(255,255,255,.1)';
  const GOLD='#ffe16d', GRN='#00e5a0', RED='#ffb4ab';
  const TEXT='rgba(210,238,210,.9)', SUB='rgba(210,238,210,.4)';
  const gc={background:CARD,backdropFilter:'blur(10px)',WebkitBackdropFilter:'blur(10px)',border:`1px solid ${BORDER}`,borderRadius:14};

  return(
    <div style={{position:'fixed',inset:0,background:BG,zIndex:400,overflowY:'auto',fontFamily:"'Inter',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Inter:wght@400;500;700&display=swap');
        @keyframes pulse2{0%,100%{transform:scale(1);opacity:.6}50%{transform:scale(1.8);opacity:0}}
        @keyframes goalPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}88%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-50%) scale(.9)}}
        @keyframes ld{0%,100%{opacity:1}50%{opacity:.1}}
        .gp{animation:goalPop 4s ease forwards}
        .ld{animation:ld 1s infinite}
        .ev-s::-webkit-scrollbar{width:3px}.ev-s::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:2px}
        @media(max-width:1024px){.sg{grid-template-columns:1fr!important}}
      `}</style>

      {/* HEADER */}
      <div style={{background:'rgba(2,12,4,.97)',borderBottom:`1px solid ${BORDER}`,padding:'.6rem 1.25rem',display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:20,boxShadow:'0 4px 12px rgba(0,0,0,.5)'}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{color:GOLD,fontWeight:800,fontSize:'1rem',fontFamily:'Montserrat,sans-serif',fontStyle:'italic'}}>FixtureAR</span>
          <div style={{height:18,width:1,background:'rgba(255,255,255,.15)'}}/>
          <span style={{color:GRN,fontSize:'.78rem',fontWeight:600}}>{nomA} vs {nomB}</span>
        </div>
        <div style={{display:'flex',gap:5,alignItems:'center'}}>
          {fase==='jugando'&&[1,2,3].map(v=>(
            <button key={v} onClick={()=>setVelLocal(v)}
              style={{padding:'5px 10px',borderRadius:8,border:'none',fontWeight:800,fontSize:'.72rem',cursor:'pointer',fontFamily:'Montserrat,sans-serif',background:velLocal===v?GRN:'rgba(255,255,255,.1)',color:velLocal===v?'#003910':'rgba(255,255,255,.5)',transition:'all .15s'}}>
              {v}×
            </button>
          ))}
          <button onClick={onClose}
            style={{background:'rgba(255,255,255,.08)',border:`1px solid ${BORDER}`,color:'rgba(255,255,255,.5)',width:32,height:32,borderRadius:'50%',cursor:'pointer',fontSize:'1rem',display:'flex',alignItems:'center',justifyContent:'center',marginLeft:6}}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(239,68,68,.25)';e.currentTarget.style.color='#fca5a5';}}
            onMouseLeave={e=>{e.currentTarget.style.background='rgba(255,255,255,.08)';e.currentTarget.style.color='rgba(255,255,255,.5)';}}>✕</button>
        </div>
      </div>

      {/* MARCADOR */}
      <div style={{background:'linear-gradient(135deg,rgba(4,20,6,.95),rgba(6,12,24,.95))',padding:'.75rem 1.5rem',borderBottom:`1px solid ${BORDER}`,position:'sticky',top:50,zIndex:15}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',maxWidth:1200,margin:'0 auto',gap:'1rem',flexWrap:'wrap'}}>
          {/* Team A */}
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,flex:1,minWidth:80}}>
            <div style={{width:54,height:54,borderRadius:'50%',background:'rgba(255,255,255,.06)',border:`2px solid ${GRN}`,overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center'}}>
              {mA?<img src={`https://flagcdn.com/w80/${flagIso(partido.equipoLocalMundial)}.png`} style={{width:'100%',height:'100%',objectFit:'cover'}} onError={e=>e.target.style.display='none'} alt=""/>
                :<div style={{width:'100%',height:'100%',background:'#1e40af',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.5rem'}}>🔵</div>}
            </div>
            <span style={{color:TEXT,fontWeight:700,fontSize:'.78rem',fontFamily:'Montserrat,sans-serif',textAlign:'center',maxWidth:100,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{nomA.toUpperCase()}</span>
            {fase==='jugando'&&mA&&subsCount.A<3&&<button onClick={()=>setSubModal('A')} style={{padding:'2px 8px',background:'rgba(0,229,160,.1)',border:`1px solid rgba(0,229,160,.3)`,borderRadius:6,color:GRN,fontSize:'.6rem',fontWeight:700,cursor:'pointer'}}>🔄 ({3-subsCount.A})</button>}
          </div>
          {/* Score */}
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:4,minWidth:140}}>
            <div style={{display:'flex',alignItems:'center',gap:5,background:'rgba(255,219,60,.1)',border:'1px solid rgba(255,219,60,.25)',padding:'2px 10px',borderRadius:20}}>
              <div className="ld" style={{width:6,height:6,borderRadius:'50%',background:'#ef4444'}}/>
              <span style={{color:GOLD,fontSize:'.6rem',fontWeight:800,letterSpacing:'.12em',fontFamily:'Montserrat,sans-serif'}}>LIVE</span>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:'1rem'}}>
              <span style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'3rem',color:GOLD,lineHeight:1}}>{marcador[0]}</span>
              <span style={{color:'rgba(255,255,255,.15)',fontSize:'1.2rem'}}>—</span>
              <span style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'3rem',color:GOLD,lineHeight:1}}>{marcador[1]}</span>
            </div>
            <span style={{color:fase==='fin'?GOLD:GRN,fontWeight:700,fontFamily:'Montserrat,sans-serif',fontSize:'.75rem'}}>
              {fase==='pre'?'PRE-PARTIDO':fase==='fin'?'⏱ FINAL':`⏱ ${minuto}'`}
            </span>
            {fase==='jugando'&&<div style={{height:3,background:'rgba(255,255,255,.08)',borderRadius:2,width:120}}><div style={{height:'100%',width:`${(minuto/90)*100}%`,background:GRN,transition:'width .5s',borderRadius:2}}/></div>}
          </div>
          {/* Team B */}
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,flex:1,minWidth:80}}>
            <div style={{width:54,height:54,borderRadius:'50%',background:'rgba(255,255,255,.06)',border:`2px solid ${RED}`,overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center'}}>
              {mB?<img src={`https://flagcdn.com/w80/${flagIso(partido.equipoVisitanteMundial)}.png`} style={{width:'100%',height:'100%',objectFit:'cover'}} onError={e=>e.target.style.display='none'} alt=""/>
                :<div style={{width:'100%',height:'100%',background:'#b91c1c',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.5rem'}}>🔴</div>}
            </div>
            <span style={{color:TEXT,fontWeight:700,fontSize:'.78rem',fontFamily:'Montserrat,sans-serif',textAlign:'center',maxWidth:100,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{nomB.toUpperCase()}</span>
            {fase==='jugando'&&mB&&subsCount.B<3&&<button onClick={()=>setSubModal('B')} style={{padding:'2px 8px',background:'rgba(255,180,171,.1)',border:`1px solid rgba(255,180,171,.3)`,borderRadius:6,color:RED,fontSize:'.6rem',fontWeight:700,cursor:'pointer'}}>🔄 ({3-subsCount.B})</button>}
          </div>
        </div>
      </div>

      {/* BODY */}
      <div className="sg" style={{maxWidth:1200,margin:'0 auto',padding:'1rem 1.25rem 2rem',display:'grid',gridTemplateColumns:'1fr 290px',gap:14,alignItems:'start'}}>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>

          {fase==='pre'&&(
            <section style={{...gc,padding:'2.5rem',textAlign:'center'}}>
              <div style={{fontSize:'3rem',marginBottom:'1rem'}}>⚽</div>
              <h2 style={{color:'white',fontWeight:900,fontSize:'1.3rem',fontFamily:'Montserrat,sans-serif',marginBottom:8}}>{nomA} vs {nomB}</h2>
              <p style={{color:SUB,fontSize:'.85rem',marginBottom:'1.5rem'}}>{partido?.sede||'Campo neutral'}</p>
              <div style={{display:'flex',gap:8,justifyContent:'center',marginBottom:'1.25rem',flexWrap:'wrap'}}>
                {[1,2,3].map(v=>(
                  <button key={v} onClick={()=>setVelLocal(v)}
                    style={{padding:'9px 18px',borderRadius:8,border:`1px solid ${v===velLocal?GRN:BORDER}`,fontWeight:800,fontSize:'.85rem',cursor:'pointer',fontFamily:'Montserrat,sans-serif',background:v===velLocal?'rgba(0,229,160,.15)':'transparent',color:v===velLocal?GRN:SUB,transition:'all .15s'}}>
                    {v}× velocidad
                  </button>
                ))}
              </div>
              <button onClick={iniciar}
                style={{padding:'13px 44px',background:GRN,border:'none',borderRadius:10,fontWeight:900,fontSize:'1rem',cursor:'pointer',color:'#003910',fontFamily:'Montserrat,sans-serif',boxShadow:`0 4px 16px rgba(0,229,160,.3)`}}>
                ▶ INICIAR PARTIDO
              </button>
            </section>
          )}

          {(fase==='jugando'||fase==='fin')&&(
            <section style={{...gc,overflow:'hidden',padding:'10px 10px 0'}}>
              <div style={{position:'relative'}}>
                <Campo players={players} ball={ball} showNames={!!(mA||mB)}/>
                {goalPopup&&(
                  <div className="gp" style={{position:'absolute',top:'50%',left:'50%',zIndex:50,textAlign:'center',background:'linear-gradient(135deg,rgba(2,20,4,.99),rgba(6,12,28,.99))',border:`2px solid ${GOLD}`,borderRadius:20,padding:'1.25rem 2rem',boxShadow:`0 0 60px rgba(255,219,60,.6)`,minWidth:220}}>
                    <div style={{fontSize:'2.5rem',marginBottom:3}}>⚽</div>
                    <div style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'2rem',color:GOLD,letterSpacing:'.08em'}}>¡ G O L !</div>
                    {goalPopup.scorer&&<div style={{color:'white',fontWeight:700,fontSize:'1rem',marginTop:5}}>{goalPopup.scorer}</div>}
                    <div style={{color:GRN,fontSize:'.82rem',marginTop:3}}>{goalPopup.team} · {goalPopup.min}'</div>
                    <div style={{marginTop:8,background:'rgba(255,219,60,.15)',border:`1px solid rgba(255,219,60,.4)`,borderRadius:8,padding:'5px 16px',display:'inline-block'}}>
                      <span style={{fontFamily:'Montserrat,sans-serif',fontWeight:900,fontSize:'1.5rem',color:GOLD}}>{goalPopup.score}</span>
                    </div>
                  </div>
                )}
              </div>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 12px',borderTop:`1px solid ${BORDER}`,marginTop:6}}>
                <div style={{display:'flex',gap:'1.25rem'}}>
                  {[['#1e40af',nomA],['#b91c1c',nomB]].map(([c,n],i)=>(
                    <div key={i} style={{display:'flex',alignItems:'center',gap:5,fontSize:'.66rem',color:SUB,fontWeight:600}}>
                      <div style={{width:10,height:10,borderRadius:'50%',background:c}}/>{n.toUpperCase().slice(0,12)}
                    </div>
                  ))}
                </div>
                {fase==='fin'&&(
                  <div style={{display:'flex',gap:8}}>
                    <button onClick={guardar} style={{padding:'7px 14px',background:GRN,border:'none',borderRadius:8,fontWeight:800,cursor:'pointer',color:'#003910',fontSize:'.78rem',fontFamily:'Montserrat,sans-serif'}}>✅ Guardar</button>
                    <button onClick={iniciar} style={{padding:'7px 12px',background:'rgba(255,255,255,.07)',border:`1px solid ${BORDER}`,borderRadius:8,fontWeight:600,cursor:'pointer',color:SUB,fontSize:'.75rem'}}>🔄 Repetir</button>
                  </div>
                )}
              </div>
            </section>
          )}

          {(fase==='jugando'||fase==='fin')&&(
            <section style={{...gc,padding:'.9rem 1.1rem'}}>
              <div style={{position:'relative',height:7,background:'rgba(255,255,255,.07)',borderRadius:4,marginBottom:7}}>
                <div style={{position:'absolute',left:0,top:0,height:'100%',width:`${(minuto/90)*100}%`,background:GRN,borderRadius:4,transition:'width .5s'}}/>
                {events.filter(e=>e.tipo==='gol').map((e,i)=>(
                  <div key={i} title={e.txt} style={{position:'absolute',left:`${(e.min/90)*100}%`,top:'-7px',width:19,height:19,background:GOLD,borderRadius:'50%',border:`2px solid ${BG}`,transform:'translateX(-50%)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.68rem',boxShadow:`0 0 8px rgba(255,219,60,.5)`}}>⚽</div>
                ))}
                {events.filter(e=>e.tipo==='cambio').map((e,i)=>(
                  <div key={i} title={e.txt} style={{position:'absolute',left:`${(e.min/90)*100}%`,top:'-5px',width:13,height:13,background:'#60a5fa',borderRadius:'50%',border:`2px solid ${BG}`,transform:'translateX(-50%)',fontSize:'.5rem',display:'flex',alignItems:'center',justifyContent:'center'}}>🔄</div>
                ))}
              </div>
              <div style={{display:'flex',justifyContent:'space-between',fontSize:'.56rem',color:SUB}}>
                <span>0'</span><div style={{display:'flex',gap:8}}><span>⚽ Gol</span><span>🔄 Cambio</span></div><span>90'</span>
              </div>
            </section>
          )}
        </div>

        {/* PANEL DERECHO */}
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          <section style={{...gc,padding:'1.2rem'}}>
            <h3 style={{fontFamily:'Montserrat,sans-serif',fontWeight:700,fontSize:'.85rem',color:GOLD,marginBottom:'.9rem',paddingBottom:'.55rem',borderBottom:`1px solid rgba(255,255,255,.08)`}}>ESTADÍSTICAS</h3>
            {[
              ['POSESIÓN',`${stats.posA}%`,`${100-stats.posA}%`,stats.posA,100-stats.posA],
              ['TIROS',stats.tirA,stats.tirB,stats.tirA,stats.tirB],
              ['AL ARCO',stats.alA,stats.alB,stats.alA,stats.alB],
              ['CORNERS',stats.corA,stats.corB,stats.corA,stats.corB],
              ['FALTAS',stats.falA,stats.falB,stats.falA,stats.falB],
            ].map(([lb,a,b,va,vb])=>{
              const t=(Number(va)+Number(vb))||1;
              return(
                <div key={lb} style={{marginBottom:'.85rem'}}>
                  <div style={{display:'flex',justifyContent:'space-between',marginBottom:4,alignItems:'center'}}>
                    <span style={{fontWeight:800,color:GRN,fontSize:'.88rem',minWidth:28}}>{a}</span>
                    <span style={{color:SUB,fontSize:'.6rem',fontWeight:700,letterSpacing:'.06em'}}>{lb}</span>
                    <span style={{fontWeight:800,color:RED,fontSize:'.88rem',minWidth:28,textAlign:'right'}}>{b}</span>
                  </div>
                  <div style={{height:5,background:'rgba(255,255,255,.07)',borderRadius:3,overflow:'hidden',display:'flex'}}>
                    <div style={{width:`${(Number(va)/t)*100}%`,background:GRN,transition:'width .6s ease',borderRadius:'3px 0 0 3px'}}/>
                    <div style={{flex:1,background:RED,borderRadius:'0 3px 3px 0'}}/>
                  </div>
                </div>
              );
            })}
          </section>

          <section style={{...gc,padding:'1.2rem'}}>
            <h3 style={{fontFamily:'Montserrat,sans-serif',fontWeight:700,fontSize:'.85rem',color:GOLD,marginBottom:'.9rem',paddingBottom:'.55rem',borderBottom:`1px solid rgba(255,255,255,.08)`}}>EVENTOS</h3>
            <div className="ev-s" style={{maxHeight:260,overflowY:'auto'}}>
              {events.length===0?(
                <p style={{color:'rgba(255,255,255,.18)',fontSize:'.72rem',paddingLeft:8,fontStyle:'italic'}}>Esperando eventos...</p>
              ):events.map((e,i)=>{
                const isG=e.tipo==='gol',isC=e.tipo==='cambio';
                return(
                  <div key={i} style={{display:'flex',gap:8,marginBottom:10,alignItems:'flex-start'}}>
                    <div style={{width:26,height:26,borderRadius:'50%',background:isG?'rgba(0,100,30,.8)':isC?'rgba(96,165,250,.15)':'rgba(255,255,255,.06)',border:`1px solid ${isG?'rgba(0,229,160,.5)':isC?'rgba(96,165,250,.35)':'rgba(255,255,255,.1)'}`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,fontSize:'.78rem'}}>
                      {isG?'⚽':isC?'🔄':'🟨'}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',justifyContent:'space-between',gap:4}}>
                        <span style={{color:isG?'rgba(180,255,200,.9)':'rgba(255,255,255,.6)',fontWeight:isG?700:400,fontSize:'.72rem',lineHeight:1.4}}>{e.txt}</span>
                        <span style={{color:SUB,fontSize:'.6rem',fontWeight:700,flexShrink:0,fontFamily:'Montserrat,sans-serif'}}>{e.min}'</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* MODAL CAMBIO */}
      {subModal&&(
        <div onClick={()=>setSubModal(null)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.82)',zIndex:500,display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#071208',border:`1px solid ${BORDER}`,borderRadius:'20px 20px 0 0',width:'100%',maxWidth:460,maxHeight:'75vh',overflow:'hidden',display:'flex',flexDirection:'column'}}>
            <div style={{padding:'10px 0 0',display:'flex',justifyContent:'center'}}><div style={{width:36,height:4,borderRadius:2,background:'rgba(255,255,255,.15)'}}/></div>
            <div style={{padding:'.9rem 1.4rem',borderBottom:`1px solid ${BORDER}`,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <span style={{color:'white',fontWeight:800,fontSize:'.9rem',fontFamily:'Montserrat,sans-serif'}}>🔄 Cambio — {subModal==='A'?nomA:nomB}</span>
              <button onClick={()=>setSubModal(null)} style={{background:'none',border:'none',color:SUB,cursor:'pointer',fontSize:'1.1rem'}}>✕</button>
            </div>
            <div style={{flex:1,overflowY:'auto',padding:'.9rem 1.4rem'}}>
              <p style={{color:SUB,fontSize:'.78rem',marginBottom:'.65rem'}}>Elegí quién entra:</p>
              {bench(subModal).map((player,i)=>(
                <div key={i} onClick={()=>doSub(subModal,player)}
                  style={{display:'flex',alignItems:'center',gap:10,padding:'9px 12px',borderRadius:10,cursor:'pointer',marginBottom:5,background:'rgba(255,255,255,.04)',border:`1px solid ${BORDER}`,transition:'background .15s'}}
                  onMouseEnter={e=>e.currentTarget.style.background='rgba(0,229,160,.08)'}
                  onMouseLeave={e=>e.currentTarget.style.background='rgba(255,255,255,.04)'}>
                  <div style={{width:26,height:26,borderRadius:6,background:'#065f46',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.72rem',fontWeight:900,color:'white',flexShrink:0}}>{player.dorsal}</div>
                  <div style={{flex:1}}>
                    <div style={{color:'white',fontWeight:600,fontSize:'.82rem'}}>{player.nombre}</div>
                    <div style={{color:SUB,fontSize:'.62rem'}}>{player.posicion}</div>
                  </div>
                  <span style={{color:GRN,fontSize:'.72rem',fontWeight:700}}>Entra ›</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}