import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, setDoc, getDoc, deleteDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase/config';
import { EQUIPOS_MUNDIAL } from './MundialData';
import { useDarkMode } from '../ThemeContext';
import Layout from './Layout';

const PRIMARY = '#00e5a0';
const GOLD = '#f5c518';

const FLAG_CODES = {
  ARG:'ar',BRA:'br',URU:'uy',COL:'co',ECU:'ec',PAR:'py',VEN:'ve',
  USA:'us',MEX:'mx',CAN:'ca',CRC:'cr',HON:'hn',
  FRA:'fr',ESP:'es',ENG:'gb-eng',GER:'de',POR:'pt',NED:'nl',BEL:'be',
  CRO:'hr',SUI:'ch',AUT:'at',TUR:'tr',SRB:'rs',SCO:'gb-sct',DEN:'dk',
  POL:'pl',UKR:'ua',HUN:'hu',
  MAR:'ma',SEN:'sn',NGA:'ng',RSA:'za',ALG:'dz',CMR:'cm',
  EGY:'eg',TUN:'tn',COD:'cd',GHA:'gh',
  JPN:'jp',KOR:'kr',IRN:'ir',AUS:'au',KSA:'sa',QAT:'qa',IRQ:'iq',JOR:'jo',NZL:'nz',
};

function FlagImg({ cod, size=22 }) {
  const iso = FLAG_CODES[cod];
  const [err, setErr] = useState(false);
  const eq = EQUIPOS_MUNDIAL.find(e=>e.codigo===cod);
  if (!iso||err) return <span style={{fontSize:size*.75+'px'}}>{eq?.bandera||'🏳️'}</span>;
  return <img src={`https://flagcdn.com/w${size*2}/${iso}.png`} alt={cod} onError={()=>setErr(true)}
    style={{width:size,height:Math.round(size*.67),objectFit:'cover',borderRadius:2,border:'1px solid rgba(0,0,0,.12)',flexShrink:0,display:'inline-block'}}/>;
}

const delay = ms => new Promise(r => setTimeout(r, ms));
const GRUPOS = 'ABCDEFGHIJKL'.split('');
const RONDA_LABEL = {R32:'Ronda de 32',R16:'Octavos',QF:'Cuartos',SF:'Semifinal','3P':'3er Puesto',Final:'GRAN FINAL'};

function calcFuerza(jug) {
  if (!jug?.length) return 70;
  return Math.round(jug.map(j=>{
    const a=j.atributos;
    if(j.posicion==='Arquero') return (a.def*3+a.fis*2+a.reg)/6;
    if(['Defensor Central','Lateral Derecho','Lateral Izquierdo'].includes(j.posicion)) return (a.def*2+a.fis*2+a.pas+a.vel)/6;
    if(['Mediocampista','Volante Ofensivo'].includes(j.posicion)) return (a.pas*2+a.reg*2+a.tir+a.fis)/6;
    return (a.tir*2+a.vel*2+a.reg+a.pas)/6;
  }).reduce((a,b)=>a+b,0)/jug.length);
}

function poisson(lam){let L=Math.exp(-lam),k=0,p=1;do{k++;p*=Math.random();}while(p>L);return k-1;}

function asignarGoles(jugadores,n){
  const pool=jugadores.filter(j=>['Delantero Centro','Segunda Punta','Extremo Derecho','Extremo Izquierdo','Volante Ofensivo'].includes(j.posicion));
  const mids=jugadores.filter(j=>j.posicion==='Mediocampista');
  const all=[...pool,...pool,...mids];
  const goles=[];
  for(let i=0;i<n;i++){const s=all[Math.floor(Math.random()*all.length)];if(s)goles.push({nombre:s.nombre,dorsal:s.dorsal,minuto:Math.floor(Math.random()*90)+1});}
  return goles;
}

function getEq(cod){return EQUIPOS_MUNDIAL.find(e=>e.codigo===cod);}

function simPartido(c1,c2){
  const e1=getEq(c1),e2=getEq(c2);
  if(!e1||!e2)return null;
  const f1=calcFuerza(e1.jugadores),f2=calcFuerza(e2.jugadores),diff=(f1-f2)/100;
  const g1=poisson(Math.max(0.2,1.5+diff*2.5)),g2=poisson(Math.max(0.2,1.5-diff*2.5));
  let ganador=c1,pen=false;
  if(g1<g2)ganador=c2;
  else if(g1===g2){const s=[0,0];for(let i=0;i<5;i++){if(Math.random()>.25)s[0]++;if(Math.random()>.25)s[1]++;}ganador=s[0]>=s[1]?c1:c2;pen=true;}
  return{eq1:c1,eq2:c2,n1:e1.nombre,n2:e2.nombre,g1,g2,ganador,pen,goles1:asignarGoles(e1.jugadores,g1),goles2:asignarGoles(e2.jugadores,g2)};
}

function computeGrupos(){
  const resultados={},tablas={};
  GRUPOS.forEach(g=>{
    const eqs=EQUIPOS_MUNDIAL.filter(e=>e.grupo===g);
    tablas[g]={};
    eqs.forEach(e=>{tablas[g][e.codigo]={nombre:e.nombre,codigo:e.codigo,PJ:0,G:0,E:0,P:0,GF:0,GC:0,Pts:0};});
    resultados[g]=[];
    for(let i=0;i<eqs.length;i++)for(let j=i+1;j<eqs.length;j++){
      const e1=eqs[i],e2=eqs[j],f1=calcFuerza(e1.jugadores),f2=calcFuerza(e2.jugadores),diff=(f1-f2)/100;
      const g1=poisson(Math.max(0.2,1.5+diff*2.5)),g2=poisson(Math.max(0.2,1.5-diff*2.5));
      resultados[g].push({eq1:e1.codigo,eq2:e2.codigo,g1,g2,n1:e1.nombre,n2:e2.nombre});
      const t1=tablas[g][e1.codigo],t2=tablas[g][e2.codigo];
      t1.PJ++;t2.PJ++;t1.GF+=g1;t1.GC+=g2;t2.GF+=g2;t2.GC+=g1;
      if(g1>g2){t1.G++;t1.Pts+=3;t2.P++;}else if(g2>g1){t2.G++;t2.Pts+=3;t1.P++;}else{t1.E++;t2.E++;t1.Pts++;t2.Pts++;}
    }
  });
  const clas={},terceros=[];
  GRUPOS.forEach(g=>{
    const t=Object.values(tablas[g]).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GC)-(a.GF-a.GC)||b.GF-a.GF);
    clas[g]={primero:t[0],segundo:t[1]};
    terceros.push({...t[2],grupo:g});
  });
  const mejores3=terceros.sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GC)-(a.GF-a.GC)).slice(0,8);
  return{resultados,tablas,clas,mejores3};
}

function BracketMatchCard({p,destacado=false,card,border}){
  if(!p)return(
    <div style={{background:card,borderRadius:14,overflow:'hidden',border:`1.5px dashed ${border}`,minWidth:200,padding:'18px 12px',textAlign:'center',color:'#94a39b',fontSize:'.75rem'}}>Por definir</div>
  );
  const g1win=p.g1>p.g2||(p.g1===p.g2&&p.ganador===p.eq1);
  const g2win=!g1win;
  return(
    <div style={{background:card,borderRadius:14,overflow:'hidden',border:destacado?`2px solid ${GOLD}`:`1.5px solid ${border}`,boxShadow:destacado?`0 4px 24px rgba(245,197,24,.2)`:'0 2px 12px rgba(0,0,0,.06)',minWidth:200}}>
      <div style={{display:'flex',alignItems:'center',gap:8,padding:'9px 12px',borderBottom:`1px solid ${border}`,background:g1win?'rgba(0,229,160,.08)':card}}>
        <FlagImg cod={p.eq1} size={20}/>
        <span style={{flex:1,fontSize:'.82rem',fontWeight:g1win?800:500,color:g1win?'#00e5a0':'#94a39b',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.n1}</span>
        <span style={{fontWeight:900,fontSize:'1rem',color:g1win?'#00e5a0':'#94a39b',minWidth:18,textAlign:'right'}}>{p.g1}</span>
      </div>
      <div style={{display:'flex',alignItems:'center',gap:8,padding:'9px 12px',background:g2win?'rgba(0,229,160,.08)':card}}>
        <FlagImg cod={p.eq2} size={20}/>
        <span style={{flex:1,fontSize:'.82rem',fontWeight:g2win?800:500,color:g2win?'#00e5a0':'#94a39b',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.n2}</span>
        <span style={{fontWeight:900,fontSize:'1rem',color:g2win?'#00e5a0':'#94a39b',minWidth:18,textAlign:'right'}}>{p.g2}</span>
      </div>
      {p.pen&&<div style={{padding:'3px',fontSize:'.62rem',color:'#2d7a5f',textAlign:'center',background:'rgba(0,229,160,.05)',fontWeight:700}}>PEN</div>}
    </div>
  );
}

function MundialBracket({rondas,matchesRevelados={},card,border}){
  const orden=['R32','R16','QF','SF'];
  const rondasIzq=orden.filter(r=>rondas[r]!==undefined);
  const final=rondas['Final']?.[0]||null;
  const tercero=rondas['3P']?.[0]||null;
  const getPartidos=(r)=>{const arr=rondas[r]||[];if(matchesRevelados[r]!==undefined)return arr.slice(0,matchesRevelados[r]);return arr;};
  const split=(arr)=>{const half=Math.ceil(arr.length/2);return[arr.slice(0,half),arr.slice(half)];};
  return(
    <div style={{overflowX:'auto',padding:'1.5rem',background:card,borderRadius:16,border:`1px solid ${border}`}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',minWidth:'fit-content',gap:0}}>
        <div style={{display:'flex',flexDirection:'row',alignItems:'center',gap:0}}>
          {rondasIzq.map((r,ri)=>{
            const[izq]=split(getPartidos(r));
            const espaciado=Math.pow(2,ri)*20;
            return(
              <div key={r} style={{display:'flex',flexDirection:'column',alignItems:'flex-end'}}>
                <div style={{fontSize:'.62rem',fontWeight:700,textTransform:'uppercase',letterSpacing:'.1em',color:'#94a39b',marginBottom:10,textAlign:'center',paddingRight:24}}>{RONDA_LABEL[r]}</div>
                <div style={{display:'flex',flexDirection:'column',gap:espaciado}}>
                  {izq.map((p,pi)=>(
                    <div key={pi} style={{display:'flex',alignItems:'center'}}>
                      <BracketMatchCard p={p} card={card} border={border}/>
                      <div style={{width:24,height:2,background:'linear-gradient(90deg,#e8f0ec,#4caf87)',flexShrink:0}}/>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',padding:'0 2rem',flexShrink:0,minWidth:240}}>
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',marginBottom:16}}>
            <div style={{width:80,height:80,background:'linear-gradient(135deg,#f4d03f,#e67e22,#f4d03f)',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'2.2rem',boxShadow:'0 6px 30px rgba(244,208,63,.5)',border:'4px solid rgba(255,255,255,.9)'}}>🏆</div>
            <div style={{fontSize:'.68rem',fontWeight:800,color:'#e67e22',marginTop:8,textTransform:'uppercase',letterSpacing:'.15em'}}>Gran Final</div>
          </div>
          <BracketMatchCard p={final} destacado={true} card={card} border={border}/>
          {tercero&&(
            <div style={{marginTop:24,width:'100%'}}>
              <div style={{fontSize:'.62rem',fontWeight:700,color:'#94a39b',textAlign:'center',marginBottom:8,textTransform:'uppercase',letterSpacing:'.08em'}}>🥉 3er Puesto</div>
              <BracketMatchCard p={tercero} card={card} border={border}/>
            </div>
          )}
        </div>
        <div style={{display:'flex',flexDirection:'row-reverse',alignItems:'center',gap:0}}>
          {rondasIzq.map((r,ri)=>{
            const[,der]=split(getPartidos(r));
            if(!der.length)return null;
            const espaciado=Math.pow(2,ri)*20;
            return(
              <div key={r} style={{display:'flex',flexDirection:'column',alignItems:'flex-start'}}>
                <div style={{fontSize:'.62rem',fontWeight:700,textTransform:'uppercase',letterSpacing:'.1em',color:'#94a39b',marginBottom:10,textAlign:'center',paddingLeft:24}}>{RONDA_LABEL[r]}</div>
                <div style={{display:'flex',flexDirection:'column',gap:espaciado}}>
                  {der.map((p,pi)=>(
                    <div key={pi} style={{display:'flex',alignItems:'center',flexDirection:'row-reverse'}}>
                      <BracketMatchCard p={p} card={card} border={border}/>
                      <div style={{width:24,height:2,background:'linear-gradient(270deg,#e8f0ec,#4caf87)',flexShrink:0}}/>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ModalContinuar({ronda,onSi,onNo,card,border,text,subtext}){
  const sig={R32:'Octavos de Final',R16:'Cuartos de Final',QF:'Semifinales',SF:'Gran Final'};
  return(
    <div style={{position:'fixed',inset:0,zIndex:400,background:'rgba(2,8,20,.6)',backdropFilter:'blur(8px)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem'}}>
      <div style={{background:card,borderRadius:24,padding:'2.5rem',maxWidth:420,width:'100%',boxShadow:'0 40px 80px rgba(0,0,0,.2)',textAlign:'center',border:`1px solid ${border}`}}>
        <div style={{fontSize:'2.5rem',marginBottom:12}}>⚽</div>
        <h2 style={{color:text,fontWeight:900,fontSize:'1.3rem',marginBottom:8,fontFamily:'Montserrat,sans-serif'}}>{RONDA_LABEL[ronda]} completada</h2>
        <p style={{color:subtext,fontSize:'.9rem',marginBottom:'1.5rem',lineHeight:1.6}}>
          {sig[ronda]?<>¿Continuar con los <strong style={{color:text}}>{sig[ronda]}</strong>?</>:'¿Ver el campeón?'}
        </p>
        <div style={{display:'flex',gap:10}}>
          <button onClick={onNo} style={{flex:1,padding:'13px',background:'transparent',border:`2px solid ${border}`,borderRadius:12,color:subtext,fontWeight:700,cursor:'pointer',fontSize:'.9rem'}}>Detener aquí</button>
          <button onClick={onSi} style={{flex:1,padding:'13px',background:'#00e5a0',border:'none',borderRadius:12,color:'#0d1f18',fontWeight:900,cursor:'pointer',fontSize:'.9rem',fontFamily:'Montserrat,sans-serif'}}>▶ Continuar</button>
        </div>
      </div>
    </div>
  );
}

export default function MundialPage({user,rol}){
  const { darkMode } = useDarkMode();
  const bg      = darkMode ? '#0d0d1a' : '#f8faf9';
  const card    = darkMode ? '#13131f' : 'white';
  const border  = darkMode ? '#2a2a3d' : '#e8f0ec';
  const text    = darkMode ? '#f0f0ff' : '#0d1f18';
  const subtext = darkMode ? '#6b6b8a' : '#94a39b';
  const rowAlt  = darkMode ? 'rgba(255,255,255,.03)' : '#f8faf9';
  const headerBg= darkMode ? '#1a1a2e' : '#f8faf9';

  const [fase,              setFase]              = useState('idle');
  const [grupoSel,          setGrupoSel]          = useState('A');
  const [datosGrupos,       setDatosGrupos]       = useState(null);
  const [rondasJugadas,     setRondasJugadas]     = useState({});
  const [campeon,           setCampeon]           = useState(null);
  const [topScorers,        setTopScorers]        = useState([]);
  const [animGrupo,         setAnimGrupo]         = useState(null);
  const [gruposMostrados,   setGruposMostrados]   = useState([]);
  const [matchesMostrados,  setMatchesMostrados]  = useState({});
  const [matchesRevelados,  setMatchesRevelados]  = useState({});
  const [pendingRonda,      setPendingRonda]      = useState(null);
  const [esperandoUser,     setEsperandoUser]     = useState(false);
  const [pendingData,       setPendingData]       = useState(null);
  const [cargando,          setCargando]          = useState(true);
  const [simulando,         setSimulando]         = useState(false);
  const bracketRef = useRef(null);
  const goleadoresRef = useRef({});

  useEffect(()=>{
    const cargar=async()=>{
      try{
        const snap=await getDoc(doc(db,'mundiales',user.uid));
        if(snap.exists()){
          const d=snap.data();
          setDatosGrupos({resultados:d.resultados,tablas:d.tablas,clas:d.clas,mejores3:d.mejores3});
          setRondasJugadas(d.rondas||{});setCampeon(d.campeon||null);setTopScorers(d.topScorers||[]);
          setFase(d.campeon?'campeon':'bracket');
        }
      }catch(e){console.error(e);}
      setCargando(false);
    };
    cargar();
  },[user.uid]);

  const addGoles=(goles,cod)=>{goles.forEach(g=>{const k=`${cod}_${g.dorsal}`;if(!goleadoresRef.current[k])goleadoresRef.current[k]={nombre:g.nombre,equipo:cod,goles:0};goleadoresRef.current[k].goles++;});};

  const revelarPartidos=async(ronda,total)=>{
    setMatchesRevelados(prev=>({...prev,[ronda]:0}));
    for(let i=0;i<total;i++){await delay(800);setMatchesRevelados(prev=>({...prev,[ronda]:(prev[ronda]||0)+1}));}
    await delay(1200);
  };

  const simularGrupos=async()=>{
    setSimulando(true);goleadoresRef.current={};setFase('grupos');
    setGruposMostrados([]);setMatchesMostrados({});setRondasJugadas({});setCampeon(null);setTopScorers([]);setAnimGrupo(null);setMatchesRevelados({});setPendingRonda(null);setEsperandoUser(false);setPendingData(null);
    const data=computeGrupos();setDatosGrupos(data);
    for(let gi=0;gi<GRUPOS.length;gi++){
      const g=GRUPOS[gi];setAnimGrupo(g);setGrupoSel(g);await delay(400);
      const matches=data.resultados[g];
      for(let mi=0;mi<matches.length;mi++){await delay(400);setMatchesMostrados(prev=>({...prev,[g]:(prev[g]||0)+1}));}
      await delay(600);setGruposMostrados(prev=>[...prev,g]);
    }
    setAnimGrupo(null);setSimulando(false);
    const{clas,mejores3}=data;
    const P=GRUPOS.map(g=>clas[g].primero.codigo),S=GRUPOS.map(g=>clas[g].segundo.codigo),T=mejores3.map(t=>t.codigo);
    const r32pares=[[P[0],T[0]],[S[1],S[2]],[P[2],T[1]],[S[3],S[4]],[P[4],T[2]],[S[5],S[6]],[P[6],T[3]],[S[7],S[8]],[P[8],T[4]],[S[9],S[10]],[P[10],T[5]],[P[1],S[0]],[P[3],T[6]],[P[5],T[7]],[P[7],S[11]],[P[9],P[11]]];
    const r32=r32pares.map(([c1,c2])=>simPartido(c1,c2)).filter(Boolean);
    setRondasJugadas({R32:[]});setFase('bracket');
    setTimeout(()=>bracketRef.current?.scrollIntoView({behavior:'smooth',block:'start'}),400);
    setSimulando(true);await revelarPartidos('R32',r32.length);setRondasJugadas({R32:r32});setSimulando(false);
    setPendingData({gdata:data,rondas:{R32:r32},siguiente:'R16'});setPendingRonda('R32');setEsperandoUser(true);
  };

  const handleContinuar=async()=>{
    if(!pendingData)return;setEsperandoUser(false);setSimulando(true);
    const{gdata,rondas,siguiente}=pendingData;
    if(siguiente==='R16'){
      const gans=rondas.R32.map(p=>p.ganador);const r16=[];
      for(let i=0;i<gans.length;i+=2){const p=simPartido(gans[i],gans[i+1]);if(p){r16.push(p);addGoles(p.goles1,p.eq1);addGoles(p.goles2,p.eq2);}}
      rondas.R32.forEach(p=>{addGoles(p.goles1,p.eq1);addGoles(p.goles2,p.eq2);});
      setRondasJugadas({...rondas,R16:[]});await delay(500);await revelarPartidos('R16',r16.length);
      const nuevas={...rondas,R16:r16};setRondasJugadas(nuevas);setSimulando(false);
      setPendingData({gdata,rondas:nuevas,siguiente:'QF'});setPendingRonda('R16');setTimeout(()=>setEsperandoUser(true),400);
    }else if(siguiente==='QF'){
      const gans=rondas.R16.map(p=>p.ganador);const qf=[];
      for(let i=0;i<gans.length;i+=2){const p=simPartido(gans[i],gans[i+1]);if(p){qf.push(p);addGoles(p.goles1,p.eq1);addGoles(p.goles2,p.eq2);}}
      setRondasJugadas({...rondas,QF:[]});await delay(500);await revelarPartidos('QF',qf.length);
      const nuevas={...rondas,QF:qf};setRondasJugadas(nuevas);setSimulando(false);
      setPendingData({gdata,rondas:nuevas,siguiente:'SF'});setPendingRonda('QF');setTimeout(()=>setEsperandoUser(true),400);
    }else if(siguiente==='SF'){
      const gans=rondas.QF.map(p=>p.ganador);const sf=[];
      for(let i=0;i<gans.length;i+=2){const p=simPartido(gans[i],gans[i+1]);if(p){sf.push(p);addGoles(p.goles1,p.eq1);addGoles(p.goles2,p.eq2);}}
      setRondasJugadas({...rondas,SF:[]});await delay(500);await revelarPartidos('SF',sf.length);
      const nuevas={...rondas,SF:sf};setRondasJugadas(nuevas);setSimulando(false);
      setPendingData({gdata,rondas:nuevas,siguiente:'Final'});setPendingRonda('SF');setTimeout(()=>setEsperandoUser(true),400);
    }else if(siguiente==='Final'){
      const perd=rondas.SF.map(p=>p.eq1===p.ganador?p.eq2:p.eq1),gans=rondas.SF.map(p=>p.ganador);
      const tp=simPartido(perd[0],perd[1]),fin=simPartido(gans[0],gans[1]);
      if(tp){addGoles(tp.goles1,tp.eq1);addGoles(tp.goles2,tp.eq2);}
      if(fin){addGoles(fin.goles1,fin.eq1);addGoles(fin.goles2,fin.eq2);}
      setRondasJugadas({...rondas,'3P':[],Final:[]});await delay(600);
      if(tp){setRondasJugadas(prev=>({...prev,'3P':[tp]}));await delay(2000);}
      if(fin){setRondasJugadas(prev=>({...prev,Final:[fin]}));await delay(2500);}
      const campeonData=fin?getEq(fin.ganador):null;
      const scorers=Object.values(goleadoresRef.current).sort((a,b)=>b.goles-a.goles).slice(0,20);
      setCampeon(campeonData);setTopScorers(scorers);setSimulando(false);setFase('campeon');
      setPendingRonda(null);setPendingData(null);
      guardar(gdata,{...rondas,'3P':tp?[tp]:[],Final:fin?[fin]:[]},campeonData,scorers);
    }
  };

  const handleDetener=()=>{
    setEsperandoUser(false);
    if(pendingData){const scorers=Object.values(goleadoresRef.current).sort((a,b)=>b.goles-a.goles).slice(0,20);setTopScorers(scorers);guardar(pendingData.gdata,pendingData.rondas,null,scorers);}
    setPendingRonda(null);setPendingData(null);
  };

  const guardar=async(gdata,rondas,camp,sc)=>{
    try{
      const g=gdata||datosGrupos;
      await setDoc(doc(db,'mundiales',user.uid),{...g,rondas,campeon:camp||null,topScorers:sc||[],fecha:new Date().toISOString()});
      if(camp)await addDoc(collection(db,'notificaciones'),{uid:user.uid,leida:false,manual:false,fecha:new Date().toISOString(),tipo:'resultado',titulo:`🏆 ¡${camp.nombre} es Campeón del Mundo!`,mensaje:`${camp.nombre} ganó el Mundial 2026.`});
    }catch(e){console.error(e);}
  };

  const eliminar=async()=>{
    if(!window.confirm('¿Eliminar la simulación?'))return;
    try{await deleteDoc(doc(db,'mundiales',user.uid));}catch(e){}
    setDatosGrupos(null);setRondasJugadas({});setCampeon(null);setTopScorers([]);setFase('idle');
    setPendingRonda(null);setPendingData(null);setEsperandoUser(false);
  };

  const tablaGrupo=g=>{
    if(!datosGrupos?.tablas?.[g])return[];
    return Object.values(datosGrupos.tablas[g]).sort((a,b)=>b.Pts-a.Pts||(b.GF-b.GC)-(a.GF-a.GC)||b.GF-a.GF);
  };

  return(
    <Layout user={user} rol={rol}>
      <div translate="no" style={{fontFamily:'Inter,sans-serif',minHeight:'100vh',background:bg,transition:'background .3s'}}>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@700;800;900&family=Inter:wght@400;500;600;700&display=swap');
          @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
          @keyframes glow{0%,100%{box-shadow:0 0 30px rgba(245,197,24,.2)}50%{box-shadow:0 0 60px rgba(245,197,24,.5)}}
          @keyframes champIn{0%{opacity:0;transform:scale(.85)}100%{opacity:1;transform:scale(1)}}
          .champ-in{animation:champIn .8s ease forwards}
          .champ-glow{animation:glow 2s ease-in-out infinite}
          .title-f{font-family:Montserrat,sans-serif}
          @media(max-width:767px){.grupos-grid{grid-template-columns:1fr!important}}
        `}</style>

        {/* Header */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'1.5rem',flexWrap:'wrap',gap:'1rem'}}>
          <div>
            <h1 style={{fontWeight:900,fontSize:'1.5rem',color:text,marginBottom:2}} className="title-f">🌍 Mundial 2026</h1>
            <p style={{color:subtext,fontSize:'.85rem'}}>USA · CANADA · MEXICO</p>
          </div>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            {(datosGrupos||campeon)&&!simulando&&(
              <button onClick={eliminar} style={{background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.2)',color:'#ef4444',padding:'8px 14px',borderRadius:8,cursor:'pointer',fontSize:'.78rem',fontWeight:600}}>🗑️ Reiniciar</button>
            )}
            {!simulando&&(
              <button onClick={simularGrupos} style={{background:GOLD,border:'none',color:'#000',padding:'10px 20px',borderRadius:8,cursor:'pointer',fontSize:'.85rem',fontWeight:800,fontFamily:'Montserrat,sans-serif',boxShadow:'0 4px 16px rgba(245,197,24,.3)'}}>
                {fase==='idle'?'▶ Simular Mundial':'🔄 Re-simular'}
              </button>
            )}
            {simulando&&(
              <div style={{color:'#2d7a5f',fontSize:'.85rem',fontWeight:700,display:'flex',alignItems:'center',gap:6,background:'rgba(0,229,160,.08)',padding:'8px 14px',borderRadius:8,border:'1px solid rgba(0,229,160,.2)'}}>
                <span style={{display:'inline-block',animation:'spin .8s linear infinite'}}>⚽</span>Simulando...
              </div>
            )}
          </div>
        </div>

        {cargando?(
          <div style={{textAlign:'center',padding:'5rem',color:'#2d7a5f'}}>
            <div style={{fontSize:'3rem',animation:'spin 1s linear infinite',display:'inline-block'}}>⚽</div>
            <p style={{marginTop:'1rem',fontWeight:600}}>Cargando...</p>
          </div>
        ):fase==='idle'?(
          <div style={{textAlign:'center',padding:'5rem 2rem',background:card,borderRadius:20,border:`1px solid ${border}`,boxShadow:'0 2px 16px rgba(0,0,0,.06)'}}>
            <div style={{fontSize:'5rem',marginBottom:'1rem'}}>🌍</div>
            <h2 className="title-f" style={{color:text,fontWeight:900,marginBottom:8,fontSize:'1.8rem'}}>Mundial 2026</h2>
            <p style={{color:subtext,marginBottom:'1.5rem',maxWidth:420,margin:'0 auto 1.5rem',lineHeight:1.6}}>48 selecciones con jugadores reales. Ronda por ronda, vos decidís cuándo continuar.</p>
            <button onClick={simularGrupos} style={{padding:'15px 40px',background:GOLD,border:'none',borderRadius:12,fontWeight:900,cursor:'pointer',color:'#000',fontSize:'1.05rem',fontFamily:'Montserrat,sans-serif',boxShadow:'0 4px 20px rgba(245,197,24,.3)'}}>▶ Simular Mundial 2026</button>
          </div>
        ):(
          <>
            {datosGrupos&&(
              <div style={{marginBottom:'2rem'}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:'1rem'}}>
                  <span className="title-f" style={{fontWeight:800,fontSize:'1rem',color:text}}>📊 Fase de Grupos</span>
                  {animGrupo&&<span style={{color:'#2d7a5f',fontSize:'.75rem',fontWeight:700}}>Simulando grupo {animGrupo}...</span>}
                  {!animGrupo&&<span style={{background:'rgba(0,229,160,.1)',color:'#2d7a5f',fontSize:'.68rem',fontWeight:700,padding:'2px 10px',borderRadius:100,border:'1px solid rgba(0,229,160,.3)'}}>✓ Completada</span>}
                </div>
                <div style={{background:card,borderRadius:16,border:`1px solid ${border}`,overflow:'hidden',boxShadow:'0 2px 16px rgba(0,0,0,.06)'}}>
                  <div style={{padding:'1rem 1.25rem',borderBottom:`1px solid ${border}`,display:'flex',gap:6,flexWrap:'wrap',background:headerBg}}>
                    {GRUPOS.map(g=>{
                      const done=gruposMostrados.includes(g)||(datosGrupos&&fase!=='grupos');
                      return(
                        <button key={g} onClick={()=>setGrupoSel(g)}
                          style={{padding:'6px 12px',borderRadius:8,fontSize:'.72rem',fontWeight:700,cursor:'pointer',letterSpacing:'.06em',transition:'all .15s',opacity:(!animGrupo||done||animGrupo===g)?1:.35,position:'relative',background:grupoSel===g?'#00e5a0':card,color:grupoSel===g?'#0d1f18':text,border:grupoSel===g?'1.5px solid #00e5a0':`1.5px solid ${border}`}}>
                          {g}
                          {done&&grupoSel!==g&&<span style={{position:'absolute',top:-3,right:-3,width:6,height:6,borderRadius:'50%',background:PRIMARY,display:'block'}}/>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grupos-grid" style={{display:'grid',gridTemplateColumns:'minmax(0,1.2fr) minmax(0,1fr)'}}>
                    <div style={{borderRight:`1px solid ${border}`}}>
                      <div style={{padding:'12px 16px',borderBottom:`1px solid ${border}`,background:headerBg,display:'flex',alignItems:'center',gap:8}}>
                        <span style={{color:'#e67e22',fontWeight:800,fontSize:'.85rem',fontFamily:'Montserrat,sans-serif'}}>GRUPO {grupoSel}</span>
                        <span style={{color:subtext,fontSize:'.68rem',fontWeight:600}}>CLASIFICACIÓN</span>
                      </div>
                      <table style={{width:'100%',borderCollapse:'collapse',fontSize:'.8rem'}}>
                        <thead><tr style={{background:headerBg}}>
                          {['#','EQUIPO','PJ','G','E','P','GF','GC','DG','PTS'].map(h=>(
                            <th key={h} style={{padding:'7px 6px',textAlign:h==='EQUIPO'||h==='#'?'left':'center',color:subtext,fontWeight:700,fontSize:'.62rem',letterSpacing:'.08em',borderBottom:`1px solid ${border}`}}>{h}</th>
                          ))}
                        </tr></thead>
                        <tbody>
                          {tablaGrupo(grupoSel).map((row,idx)=>(
                            <tr key={row.codigo} style={{background:idx<2?'rgba(0,229,160,.04)':card,borderBottom:`1px solid ${border}`}}>
                              <td style={{padding:'8px 6px',color:idx===0?'#e67e22':idx===1?'#2d7a5f':subtext,fontWeight:800,fontSize:'.75rem'}}>{idx+1}</td>
                              <td style={{padding:'8px 4px'}}>
                                <div style={{display:'flex',alignItems:'center',gap:6}}>
                                  {idx<2&&<div style={{width:3,height:14,borderRadius:2,background:idx===0?'#e67e22':PRIMARY,flexShrink:0}}/>}
                                  <FlagImg cod={row.codigo} size={20}/>
                                  <span style={{color:idx<2?text:'#94a39b',fontWeight:idx<2?700:400,fontSize:'.75rem',whiteSpace:'nowrap'}}>{row.nombre}</span>
                                </div>
                              </td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:subtext}}>{row.PJ}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:'#22c55e',fontWeight:600}}>{row.G}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:subtext}}>{row.E}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:'#ef4444',fontWeight:600}}>{row.P}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:text}}>{row.GF}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:text}}>{row.GC}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',color:row.GF-row.GC>0?'#22c55e':row.GF-row.GC<0?'#ef4444':subtext}}>{row.GF-row.GC>0?'+':''}{row.GF-row.GC}</td>
                              <td style={{padding:'8px 6px',textAlign:'center',fontWeight:900,color:'#e67e22',fontSize:'.88rem'}}>{row.Pts}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div>
                      <div style={{padding:'12px 16px',borderBottom:`1px solid ${border}`,background:headerBg}}>
                        <span style={{color:'#2d7a5f',fontWeight:700,fontSize:'.68rem',letterSpacing:'.1em'}}>RESULTADOS — GRUPO {grupoSel}</span>
                      </div>
                      <div style={{padding:'10px 12px'}}>
                        {(()=>{
                          const src=datosGrupos?.resultados?.[grupoSel]||[];
                          const isComplete=gruposMostrados.includes(grupoSel)||(datosGrupos&&fase!=='grupos');
                          const count=animGrupo&&!isComplete?(matchesMostrados[grupoSel]||0):src.length;
                          return src.slice(0,count).map((p,i)=>(
                            <div key={i} style={{display:'flex',alignItems:'center',gap:6,padding:'8px 10px',borderRadius:8,background:i%2===0?rowAlt:card,border:`1px solid ${border}`,marginBottom:5}}>
                              <FlagImg cod={p.eq1} size={18}/>
                              <span style={{flex:1,fontSize:'.75rem',color:p.g1>p.g2?text:subtext,fontWeight:p.g1>p.g2?700:400,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.n1}</span>
                              <div style={{background:'#0d2233',color:'white',padding:'3px 10px',borderRadius:6,fontWeight:800,fontSize:'.82rem',flexShrink:0,minWidth:44,textAlign:'center'}}>{p.g1}–{p.g2}</div>
                              <span style={{flex:1,fontSize:'.75rem',color:p.g2>p.g1?text:subtext,fontWeight:p.g2>p.g1?700:400,textAlign:'right',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{p.n2}</span>
                              <FlagImg cod={p.eq2} size={18}/>
                            </div>
                          ));
                        })()}
                        {animGrupo===grupoSel&&<div style={{color:PRIMARY,fontSize:'.72rem',fontWeight:700,textAlign:'center',padding:8}}>⚽ Simulando...</div>}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(fase==='bracket'||fase==='campeon')&&Object.keys(rondasJugadas).length>0&&(
              <div ref={bracketRef} style={{marginBottom:'2rem'}}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:'1rem'}}>
                  <span className="title-f" style={{fontWeight:800,fontSize:'1rem',color:text}}>⚡ Fase Eliminatoria</span>
                  {simulando&&<span style={{color:'#2d7a5f',fontSize:'.75rem',fontWeight:700,display:'flex',alignItems:'center',gap:4}}><span style={{animation:'spin .8s linear infinite',display:'inline-block'}}>⚽</span>Simulando...</span>}
                  {!simulando&&fase==='campeon'&&<span style={{background:'rgba(0,229,160,.1)',color:'#2d7a5f',fontSize:'.68rem',fontWeight:700,padding:'2px 10px',borderRadius:100,border:'1px solid rgba(0,229,160,.3)'}}>✓ Completada</span>}
                </div>
                <MundialBracket rondas={rondasJugadas} matchesRevelados={matchesRevelados} card={card} border={border}/>
              </div>
            )}

            {fase==='campeon'&&campeon&&(
              <div style={{maxWidth:640,margin:'0 auto',marginBottom:'2rem'}}>
                <div className="champ-in champ-glow" style={{background:card,borderRadius:24,padding:'3rem 2rem',textAlign:'center',border:`3px solid ${GOLD}`,boxShadow:'0 8px 40px rgba(245,197,24,.15)',position:'relative',overflow:'hidden'}}>
                  <div style={{position:'absolute',top:0,left:0,right:0,height:4,background:`linear-gradient(90deg,transparent,${GOLD},transparent)`}}/>
                  <div style={{display:'inline-block',background:'rgba(245,197,24,.12)',border:`1px solid ${GOLD}`,borderRadius:20,padding:'4px 16px',marginBottom:16}}>
                    <span style={{color:'#e67e22',fontSize:'.68rem',fontWeight:800,letterSpacing:'.18em'}}>CAMPEÓN DEL MUNDO · FIFA 2026</span>
                  </div>
                  <div style={{fontSize:'4rem',marginBottom:10,filter:'drop-shadow(0 0 20px rgba(245,197,24,.5))'}}>🏆</div>
                  <div style={{marginBottom:12,display:'flex',justifyContent:'center'}}><FlagImg cod={campeon.codigo} size={56}/></div>
                  <h1 className="title-f" style={{color:text,fontSize:'2.2rem',fontWeight:900,marginBottom:4,textTransform:'uppercase'}}>{campeon.nombre}</h1>
                  <p style={{color:'#2d7a5f',fontSize:'.85rem',fontWeight:600,letterSpacing:'.08em',marginBottom:'1.5rem'}}>{campeon.continente} · MEDIA {calcFuerza(campeon.jugadores)}</p>
                  <button onClick={simularGrupos} style={{padding:'12px 28px',background:PRIMARY,border:'none',borderRadius:10,fontWeight:800,cursor:'pointer',color:'#0d1f18',fontSize:'.9rem',fontFamily:'Montserrat,sans-serif'}}>🔄 Re-simular</button>
                </div>
                {topScorers.length>0&&(
                  <div style={{background:card,borderRadius:16,padding:'1.25rem',border:`1px solid ${border}`,marginTop:'1rem',boxShadow:'0 2px 12px rgba(0,0,0,.06)'}}>
                    <div className="title-f" style={{color:'#2d7a5f',fontSize:'.7rem',fontWeight:800,letterSpacing:'.1em',marginBottom:'1rem'}}>⚽ GOLEADORES DEL TORNEO</div>
                    {topScorers.slice(0,10).map((s,i)=>{
                      const eq=getEq(s.equipo);
                      return(
                        <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'7px 8px',borderRadius:8,background:i<3?'rgba(0,229,160,.04)':'transparent',marginBottom:4}}>
                          <div style={{width:24,height:24,borderRadius:6,background:i===0?GOLD:i===1?'rgba(192,192,192,.3)':i===2?'rgba(205,127,50,.3)':'rgba(0,229,160,.1)',color:i===0?'#000':'#2d7a5f',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.72rem',fontWeight:800,flexShrink:0}}>{i+1}</div>
                          <FlagImg cod={s.equipo} size={18}/>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{color:text,fontWeight:600,fontSize:'.8rem',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{s.nombre}</div>
                            <div style={{color:subtext,fontSize:'.62rem'}}>{eq?.nombre}</div>
                          </div>
                          <div style={{background:'rgba(0,229,160,.12)',color:'#2d7a5f',borderRadius:8,padding:'3px 10px',fontWeight:800,fontSize:'.8rem',flexShrink:0}}>{s.goles} ⚽</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {esperandoUser&&pendingRonda&&(
          <ModalContinuar ronda={pendingRonda} onSi={handleContinuar} onNo={handleDetener} card={card} border={border} text={text} subtext={subtext}/>
        )}
      </div>
    </Layout>
  );
}