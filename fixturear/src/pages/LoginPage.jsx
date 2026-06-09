import React, { useState } from 'react';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase/config';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [reset,    setReset]    = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [loading,  setLoading]  = useState(false);
  const navigate = useNavigate();

  const login = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      navigate('/mis-torneos');
    } catch(err) {
      setError(err.code === 'auth/invalid-credential' ? 'Email o contraseña incorrectos' :
               err.code === 'auth/user-not-found' ? 'No existe una cuenta con ese email' :
               err.code === 'auth/too-many-requests' ? 'Demasiados intentos. Intentá más tarde.' :
               'Error al iniciar sesión');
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
    fontFamily:'sans-serif', boxSizing:'border-box',
    transition:'border-color .2s',
  };

  return (
    <div style={{ minHeight:'100vh',background:'linear-gradient(135deg,#0d2233,#1a4a3a)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem',fontFamily:"'Inter',sans-serif" }}>
      <style>{`
        *{box-sizing:border-box}
        input{font-size:16px!important}
        button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
        @media(max-width:400px){.login-box{padding:1.5rem 1.25rem!important}}
      `}</style>

      <div className="login-box" style={{ background:'white',borderRadius:24,padding:'2rem',width:'100%',maxWidth:400,boxShadow:'0 20px 60px rgba(0,0,0,0.25)' }}>
        <div style={{ textAlign:'center',marginBottom:'1.75rem' }}>
          <div style={{ fontSize:'2.5rem',marginBottom:8 }}>⚽</div>
          <h1 style={{ fontWeight:900,fontSize:'1.5rem',color:'#0d1f18',marginBottom:4 }}>
            Fixture<span style={{ color:'#00e5a0' }}>AR</span>
          </h1>
          <p style={{ color:'#94a39b',fontSize:'.85rem' }}>Iniciá sesión en tu cuenta</p>
        </div>

        {error && <div style={{ background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.3)',color:'#dc2626',borderRadius:10,padding:'10px 14px',fontSize:'.82rem',marginBottom:'1rem',textAlign:'center' }}>{error}</div>}
        {resetMsg && <div style={{ background:'rgba(0,229,160,.08)',border:'1px solid rgba(0,229,160,.3)',color:'#059669',borderRadius:10,padding:'10px 14px',fontSize:'.82rem',marginBottom:'1rem',textAlign:'center' }}>{resetMsg}</div>}

        <form onSubmit={reset ? handleReset : login}>
          <div style={{ marginBottom:'1rem' }}>
            <label style={{ fontSize:'.72rem',fontWeight:700,color:'#94a39b',display:'block',marginBottom:5,textTransform:'uppercase',letterSpacing:'.06em' }}>Email</label>
            <input style={inp} type="email" placeholder="tu@email.com" value={email} onChange={e=>setEmail(e.target.value)} required
              onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
          </div>

          {!reset && (
            <div style={{ marginBottom:'1.25rem' }}>
              <label style={{ fontSize:'.72rem',fontWeight:700,color:'#94a39b',display:'block',marginBottom:5,textTransform:'uppercase',letterSpacing:'.06em' }}>Contraseña</label>
              <input style={inp} type="password" placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)} required
                onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
            </div>
          )}

          <button type="submit" disabled={loading}
            style={{ width:'100%',padding:'13px',background:loading?'#94a39b':'#00e5a0',border:'none',borderRadius:12,fontWeight:800,cursor:loading?'not-allowed':'pointer',color:'#0d1f18',fontSize:'1rem',marginBottom:'1rem' }}>
            {loading ? 'Cargando...' : reset ? 'Enviar link de recuperación' : 'Iniciar sesión'}
          </button>
        </form>

        <div style={{ display:'flex',justifyContent:'space-between',flexWrap:'wrap',gap:8 }}>
          <button onClick={()=>{setReset(r=>!r);setError('');}} style={{ background:'transparent',border:'none',color:'#94a39b',cursor:'pointer',fontSize:'.8rem',fontWeight:600 }}>
            {reset ? '← Volver' : '¿Olvidaste tu contraseña?'}
          </button>
          <button onClick={()=>navigate('/registro')} style={{ background:'transparent',border:'none',color:'#00e5a0',cursor:'pointer',fontSize:'.8rem',fontWeight:700 }}>
            Crear cuenta →
          </button>
        </div>
      </div>
    </div>
  );
}