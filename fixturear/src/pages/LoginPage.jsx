import React, { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [reset,    setReset]    = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [loading,  setLoading]  = useState(false);
  const [loadingG, setLoadingG] = useState(false);
  const navigate = useNavigate();

  const handleGoogle = async () => {
    setLoadingG(true); setError('');
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      const snap = await getDoc(doc(db, 'usuarios', cred.user.uid));
      if (!snap.exists()) {
        await setDoc(doc(db, 'usuarios', cred.user.uid), {
          nombre: cred.user.displayName || 'Usuario',
          email: cred.user.email, rol: 'jugador', creadoEn: new Date(),
        });
        navigate('/mis-partidos');
      } else {
        const rol = snap.data().rol || 'jugador';
        navigate(rol === 'manager' ? '/mis-torneos' : '/mis-partidos');
      }
    } catch(err) {
      if (err.code !== 'auth/popup-closed-by-user') setError('Error al iniciar con Google.');
    }
    setLoadingG(false);
  };

  const login = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      navigate('/mis-torneos');
    } catch(err) {
      setError(
        err.code === 'auth/invalid-credential'  ? 'Email o contraseña incorrectos' :
        err.code === 'auth/user-not-found'       ? 'No existe una cuenta con ese email' :
        err.code === 'auth/too-many-requests'    ? 'Demasiados intentos. Intentá más tarde.' :
        'Error al iniciar sesión'
      );
    }
    setLoading(false);
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!email.trim()) { setError('Ingresá tu email primero'); return; }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetMsg('✅ Te enviamos un email para restablecer tu contraseña.');
      setReset(false);
    } catch { setError('No encontramos una cuenta con ese email.'); }
  };

  const inp = {
    width:'100%', padding:'13px 14px', borderRadius:12,
    border:'1.5px solid #e8f0ec', fontSize:'16px',
    background:'white', color:'#0d1f18', outline:'none',
    fontFamily:'sans-serif', boxSizing:'border-box', transition:'border-color .2s',
  };

  return (
    <div style={{ minHeight:'100vh', background:'#060e08', display:'flex', alignItems:'center', justifyContent:'center', padding:'1rem', fontFamily:"'Inter',sans-serif" }}>
      <style>{`
        *{box-sizing:border-box}
        input{font-size:16px!important}
        button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
        @media(max-width:400px){.login-box{padding:1.5rem 1.25rem!important}}
      `}</style>

      <div className="login-box" style={{ background:'white', borderRadius:24, padding:'2rem', width:'100%', maxWidth:400, boxShadow:'0 24px 64px rgba(0,0,0,0.5)', position:'relative' }}>

        {/* ✕ Cerrar — vuelve al inicio */}
        <button
          onClick={()=>navigate('/')}
          title="Volver al inicio"
          style={{
            position:'absolute', top:14, right:14,
            width:34, height:34, borderRadius:'50%',
            background:'rgba(0,0,0,.06)', border:'1.5px solid rgba(0,0,0,.1)',
            color:'#666', cursor:'pointer', fontSize:'1rem',
            display:'flex', alignItems:'center', justifyContent:'center',
            lineHeight:1, transition:'all .2s',
          }}
          onMouseEnter={e=>{e.currentTarget.style.background='rgba(239,68,68,.1)';e.currentTarget.style.borderColor='rgba(239,68,68,.3)';e.currentTarget.style.color='#dc2626';}}
          onMouseLeave={e=>{e.currentTarget.style.background='rgba(0,0,0,.06)';e.currentTarget.style.borderColor='rgba(0,0,0,.1)';e.currentTarget.style.color='#666';}}
        >✕</button>

        {/* Header */}
        <div style={{ textAlign:'center', marginBottom:'1.75rem' }}>
          <div style={{ fontSize:'2.5rem', marginBottom:8 }}>⚽</div>
          <h1 style={{ fontWeight:900, fontSize:'1.5rem', color:'#0d1f18', marginBottom:4 }}>
            Fixture<span style={{ color:'#00e5a0' }}>AR</span>
          </h1>
          <p style={{ color:'#94a39b', fontSize:'.85rem' }}>Iniciá sesión en tu cuenta</p>
        </div>

        {error   && <div style={{ background:'rgba(239,68,68,.08)', border:'1px solid rgba(239,68,68,.3)', color:'#dc2626', borderRadius:10, padding:'10px 14px', fontSize:'.82rem', marginBottom:'1rem', textAlign:'center' }}>{error}</div>}
        {resetMsg && <div style={{ background:'rgba(0,229,160,.08)', border:'1px solid rgba(0,229,160,.3)', color:'#059669', borderRadius:10, padding:'10px 14px', fontSize:'.82rem', marginBottom:'1rem', textAlign:'center' }}>{resetMsg}</div>}

        {/* Google */}
        <button onClick={handleGoogle} disabled={loadingG}
          style={{width:'100%',display:'flex',alignItems:'center',justifyContent:'center',gap:10,padding:'12px',background:loadingG?'#e0e0e0':'white',border:'1.5px solid #e8f0ec',borderRadius:12,fontWeight:700,fontSize:'.9rem',cursor:loadingG?'not-allowed':'pointer',color:'#1a1a1a',marginBottom:'1rem',transition:'all .2s',fontFamily:'Inter,sans-serif'}}
          onMouseEnter={e=>{if(!loadingG)e.currentTarget.style.background='#f0f0f0';}}
          onMouseLeave={e=>e.currentTarget.style.background=loadingG?'#e0e0e0':'white'}>
          {loadingG ? '⚽ Conectando...' : <>
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.6 20H24v8h11.1C33.5 33.1 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 2.9l5.7-5.7C34.1 6.5 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-9 20-20 0-1.3-.1-2.7-.4-4z"/>
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 19 12 24 12c3 0 5.8 1.1 7.9 2.9l5.7-5.7C34.1 6.5 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-1.9 13.5-5l-6.2-5.2C29.5 35.6 26.9 36 24 36c-5.1 0-9.5-3-11.1-7.4l-6.5 5C9.5 39.5 16.3 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20H24v8h11.1c-.9 2.5-2.6 4.6-4.8 6l6.2 5.2C40 35.8 44 30.3 44 24c0-1.3-.1-2.7-.4-4z"/>
            </svg>
            Continuar con Google
          </>}
        </button>

        <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:'1rem'}}>
          <div style={{flex:1,height:1,background:'#e8f0ec'}}/>
          <span style={{color:'#94a39b',fontSize:'.72rem',fontWeight:600}}>O CON EMAIL</span>
          <div style={{flex:1,height:1,background:'#e8f0ec'}}/>
        </div>

        <form onSubmit={reset ? handleReset : login}>
          <div style={{ marginBottom:'1rem' }}>
            <label style={{ fontSize:'.72rem', fontWeight:700, color:'#94a39b', display:'block', marginBottom:5, textTransform:'uppercase', letterSpacing:'.06em' }}>Email</label>
            <input style={inp} type="email" placeholder="tu@email.com" value={email} onChange={e=>setEmail(e.target.value)} required
              onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
          </div>

          {!reset && (
            <div style={{ marginBottom:'1.25rem' }}>
              <label style={{ fontSize:'.72rem', fontWeight:700, color:'#94a39b', display:'block', marginBottom:5, textTransform:'uppercase', letterSpacing:'.06em' }}>Contraseña</label>
              <input style={inp} type="password" placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)} required
                onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
            </div>
          )}

          <button type="submit" disabled={loading}
            style={{ width:'100%', padding:'13px', background:loading?'#94a39b':'#00e5a0', border:'none', borderRadius:12, fontWeight:800, cursor:loading?'not-allowed':'pointer', color:'#0d1f18', fontSize:'1rem', marginBottom:'1rem', fontFamily:'Inter,sans-serif', transition:'all .2s' }}>
            {loading ? 'Cargando...' : reset ? 'Enviar link de recuperación' : 'Iniciar sesión'}
          </button>
        </form>

        <div style={{ display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
          <button onClick={()=>{setReset(r=>!r);setError('');}}
            style={{ background:'transparent', border:'none', color:'#94a39b', cursor:'pointer', fontSize:'.8rem', fontWeight:600 }}>
            {reset ? '← Volver' : '¿Olvidaste tu contraseña?'}
          </button>
          <button onClick={()=>navigate('/registro')}
            style={{ background:'transparent', border:'none', color:'#00e5a0', cursor:'pointer', fontSize:'.8rem', fontWeight:700 }}>
            Crear cuenta →
          </button>
        </div>
      </div>
    </div>
  );
}
