import { useState } from 'react';
import {
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  resetPassword,
} from '../firebase';

export default function LoginPage({ onLogin, onGuest }) {
  const [tab, setTab]           = useState('login');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [showPwd, setShowPwd]   = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError]       = useState('');
  const [info, setInfo]         = useState('');

  function firebaseMsg(code) {
    const map = {
      'auth/user-not-found':       'No account found with this email.',
      'auth/wrong-password':       'Incorrect password.',
      'auth/invalid-email':        'Invalid email address.',
      'auth/email-already-in-use': 'Email already registered. Sign in instead.',
      'auth/weak-password':        'Password must be at least 6 characters.',
      'auth/too-many-requests':    'Too many attempts. Try again later.',
      'auth/popup-closed-by-user': 'Google sign-in was cancelled.',
      'auth/network-request-failed': 'Network error. Check your connection.',
      'auth/invalid-credential':   'Invalid email or password.',
    };
    return map[code] || 'Something went wrong. Please try again.';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(''); setInfo('');
    if (!email.trim())    { setError('Enter your email'); return; }
    if (!password.trim()) { setError('Enter your password'); return; }
    if (tab === 'register' && !username.trim()) { setError('Enter a username'); return; }
    if (tab === 'register' && password.length < 6) { setError('Password must be at least 6 characters'); return; }

    setLoading(true);
    try {
      let user;
      if (tab === 'register') {
        user = await registerWithEmail(email.trim(), password, username.trim());
      } else {
        user = await loginWithEmail(email.trim(), password);
      }
      onLogin({ name: user.displayName || user.email.split('@')[0], email: user.email, uid: user.uid });
    } catch (err) {
      setError(firebaseMsg(err.code));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(''); setInfo('');
    setGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      onLogin({ name: user.displayName || 'Google User', email: user.email, uid: user.uid });
    } catch (err) {
      setError(firebaseMsg(err.code));
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleForgot() {
    setError(''); setInfo('');
    if (!email.trim()) { setError('Enter your email above first'); return; }
    try {
      await resetPassword(email.trim());
      setInfo('Password reset email sent! Check your inbox.');
    } catch (err) {
      setError(firebaseMsg(err.code));
    }
  }

  function switchTab(t) { setTab(t); setError(''); setInfo(''); }

  return (
    <div className="lp-root">
      <div className="lp-bg" />
      <div className="lp-float lp-float-1">🏏</div>
      <div className="lp-float lp-float-2">🏆</div>
      <div className="lp-float lp-float-3">🎯</div>

      <div className="lp-card">
        {/* Logo */}
        <div className="lp-logo">
          <div className="lp-logo-icon">🏏</div>
          <div>
            <div className="lp-logo-title">IPL Auction</div>
            <div className="lp-logo-sub">Multiplayer Cricket Game</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="lp-tabs">
          <button className={`lp-tab${tab === 'login' ? ' lp-tab-active' : ''}`} onClick={() => switchTab('login')}>
            Sign In
          </button>
          <button className={`lp-tab${tab === 'register' ? ' lp-tab-active' : ''}`} onClick={() => switchTab('register')}>
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="lp-form" noValidate>

          {tab === 'register' && (
            <div className="lp-field">
              <label className="lp-label">Username</label>
              <div className="lp-input-wrap">
                <span className="lp-input-icon">👤</span>
                <input className="lp-input" type="text" placeholder="Choose a username"
                  value={username} onChange={e => setUsername(e.target.value)} autoComplete="username" />
              </div>
            </div>
          )}

          <div className="lp-field">
            <label className="lp-label">Email</label>
            <div className="lp-input-wrap">
              <span className="lp-input-icon">✉️</span>
              <input className="lp-input" type="email" placeholder="your@email.com"
                value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            </div>
          </div>

          <div className="lp-field">
            <label className="lp-label">Password</label>
            <div className="lp-input-wrap">
              <span className="lp-input-icon">🔒</span>
              <input className="lp-input" type={showPwd ? 'text' : 'password'}
                placeholder={tab === 'register' ? 'Min 6 characters' : 'Enter password'}
                value={password} onChange={e => setPassword(e.target.value)}
                autoComplete={tab === 'register' ? 'new-password' : 'current-password'} />
              <button type="button" className="lp-pwd-toggle" onClick={() => setShowPwd(v => !v)} tabIndex={-1}>
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
          </div>

          {tab === 'login' && (
            <div className="lp-row">
              <label className="lp-remember">
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="lp-checkbox" />
                <span>Remember me</span>
              </label>
              <button type="button" className="lp-forgot" onClick={handleForgot}>Forgot Password?</button>
            </div>
          )}

          {error && <div className="lp-error">⚠ {error}</div>}
          {info  && <div className="lp-info">✅ {info}</div>}

          <button type="submit" className="lp-submit" disabled={loading || googleLoading}>
            {loading
              ? <span className="lp-spinner" />
              : tab === 'login' ? '🚀 Sign In' : '✨ Create Account'
            }
          </button>
        </form>

        {/* Divider */}
        <div className="lp-divider"><span>OR</span></div>

        {/* Google */}
        <button className="lp-google" onClick={handleGoogle} disabled={loading || googleLoading}>
          {googleLoading ? <span className="lp-spinner" style={{ borderTopColor:'#4285F4' }} /> : (
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
              <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/>
              <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
              <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
            </svg>
          )}
          Continue with Google
        </button>

        {/* Guest */}
        <button className="lp-guest" onClick={onGuest} disabled={loading || googleLoading}>
          🎮 Continue as Guest
        </button>

        <p className="lp-footer">
          By continuing, you agree to our{' '}
          <button type="button" className="lp-link">Terms</button> &amp;{' '}
          <button type="button" className="lp-link">Privacy Policy</button>
        </p>
      </div>
    </div>
  );
}
