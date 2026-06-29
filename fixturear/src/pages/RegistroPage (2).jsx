import React, { useState } from 'react';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { useNavigate } from 'react-router-dom';

export default function RegistroPage() {
  const [form,    setForm]    = useState({ nombre:'', email:'', password:'', confirmar:'', rol:'manager' });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const setF = (k, v) => setForm(f => ({ ...f, [k]:v }));

  const fuerza = (p) => {
    let s = 0;
    if(p.length >= 8) s++;
    if(/[A-Z]/.test(p)) s++;
    if(/[0-9]/.test(p)) s++;
    if(/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  };
  const pw = fuerza(form.password);
  const pwColors = ['#ef4444','#f97316','#eab308','#22c55e'];
  const pwLabels = ['Muy débil','Débil','Buena','Fuerte'];

  const registrar = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.nombre.trim()) { setError('Ingresá tu nombre'); return; }
    if (form.nombre.trim().length > 60) { setError('El nombre es demasiado largo'); return; }
    if (!/^[^@]+@[^@]+\.[^@]+$/.test(form.email.trim())) { setError('Email inválido'); return; }
    if (form.password.length < 6) { setError('La contraseña debe tener al menos 6 caracteres'); return; }
    if (form.password !== form.confirmar) { setError('Las contraseñas no coinciden'); return; }
    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, form.email.trim(), form.password);
      await updateProfile(cred.user, { displayName: form.nombre.trim() });
      await setDoc(doc(db,'usuarios',cred.user.uid), { nombre:form.nombre.trim(), email:form.email.trim(), rol:form.rol, creadoEn:new Date() });
      navigate(form.rol==='manager' ? '/mis-torneos' : '/mis-partidos');
    } catch(err) {
      setError(err.code==='auth/email-already-in-use' ? 'Ya existe una cuenta con ese email' :
               err.code==='auth/weak-password' ? 'Contraseña muy débil' : 'Error al crear la cuenta');
    }
    setLoading(false);
  };

  const inp = {
    width:'100%', padding:'12px 14px', borderRadius:12,
    border:'1.5px solid #e8f0ec', fontSize:'16px',
    background:'white', color:'#0d1f18', outline:'none',
    fontFamily:'sans-serif', boxSizing:'border-box', transition:'border-color .2s',
  };
  const lab = { fontSize:'.72rem',fontWeight:700,color:'#94a39b',display:'block',marginBottom:5,textTransform:'uppercase',letterSpacing:'.06em' };

  return (
    <div style={{ minHeight:'100vh',background:'linear-gradient(135deg,#0d2233,#1a4a3a)',display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem',fontFamily:"'Inter',sans-serif" }}>
      <style>{`
        *{box-sizing:border-box}
        input,select{font-size:16px!important}
        button{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
        @media(max-width:400px){.reg-box{padding:1.5rem 1.25rem!important}.reg-grid{grid-template-columns:1fr!important}}
      `}</style>

      <div className="reg-box" style={{ background:'white',borderRadius:24,padding:'2rem',width:'100%',maxWidth:440,boxShadow:'0 20px 60px rgba(0,0,0,0.25)',overflowY:'auto',maxHeight:'98vh' }}>
        <div style={{ textAlign:'center',marginBottom:'1.5rem' }}>
          <div style={{ fontSize:'2.2rem',marginBottom:6 }}>⚽</div>
          <h1 style={{ fontWeight:900,fontSize:'1.4rem',color:'#0d1f18',marginBottom:4 }}>Crear cuenta</h1>
          <p style={{ color:'#94a39b',fontSize:'.82rem' }}>Unite a FixtureAR gratis</p>
        </div>

        {error && <div style={{ background:'rgba(239,68,68,.08)',border:'1px solid rgba(239,68,68,.3)',color:'#dc2626',borderRadius:10,padding:'10px 14px',fontSize:'.8rem',marginBottom:'1rem',textAlign:'center' }}>{error}</div>}

        <form onSubmit={registrar}>
          <div style={{ marginBottom:'0.85rem' }}>
            <label style={lab}>Nombre completo</label>
            <input style={inp} placeholder="Tu nombre" value={form.nombre} onChange={e=>setF('nombre',e.target.value)} required
              onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
          </div>

          <div style={{ marginBottom:'0.85rem' }}>
            <label style={lab}>Email</label>
            <input style={inp} type="email" placeholder="tu@email.com" value={form.email} onChange={e=>setF('email',e.target.value)} required
              onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
          </div>

          <div className="reg-grid" style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0.75rem',marginBottom:'0.85rem' }}>
            <div>
              <label style={lab}>Contraseña</label>
              <input style={inp} type="password" placeholder="••••••" value={form.password} onChange={e=>setF('password',e.target.value)} required
                onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
            </div>
            <div>
              <label style={lab}>Confirmar</label>
              <input style={inp} type="password" placeholder="••••••" value={form.confirmar} onChange={e=>setF('confirmar',e.target.value)} required
                onFocus={e=>e.target.style.borderColor='#00e5a0'} onBlur={e=>e.target.style.borderColor='#e8f0ec'}/>
            </div>
          </div>

          {form.password && (
            <div style={{ marginBottom:'0.85rem' }}>
              <div style={{ display:'flex',gap:4,marginBottom:4 }}>
                {[0,1,2,3].map(i=><div key={i} style={{ flex:1,height:4,borderRadius:2,background:i<pw?pwColors[pw-1]:'#e8f0ec',transition:'background .3s' }}/>)}
              </div>
              <span style={{ fontSize:'.7rem',color:pw>0?pwColors[pw-1]:'#94a39b',fontWeight:600 }}>{pw>0?pwLabels[pw-1]:'Ingresá una contraseña'}</span>
            </div>
          )}

          <div style={{ marginBottom:'1.25rem' }}>
            <label style={lab}>Rol</label>
            <select style={{ ...inp,cursor:'pointer' }} value={form.rol} onChange={e=>setF('rol',e.target.value)}>
              <option value="manager">Manager — Organizo torneos</option>
              <option value="jugador">Jugador — Participo en torneos</option>
            </select>
          </div>

          <button type="submit" disabled={loading}
            style={{ width:'100%',padding:'13px',background:loading?'#94a39b':'#00e5a0',border:'none',borderRadius:12,fontWeight:800,cursor:loading?'not-allowed':'pointer',color:'#0d1f18',fontSize:'1rem',marginBottom:'1rem' }}>
            {loading ? 'Creando cuenta...' : '🚀 Crear cuenta gratis'}
          </button>
        </form>

        <div style={{ textAlign:'center' }}>
          <span style={{ color:'#94a39b',fontSize:'.82rem' }}>¿Ya tenés cuenta? </span>
          <button onClick={()=>navigate('/login')} style={{ background:'transparent',border:'none',color:'#00e5a0',cursor:'pointer',fontSize:'.82rem',fontWeight:700 }}>Iniciar sesión →</button>
        </div>
      </div>
    </div>
  );
}
