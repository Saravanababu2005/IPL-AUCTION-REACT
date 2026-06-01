import { useState, useRef } from 'react';
import { TEAM_THEMES, DEFAULT_THEME, applyTheme } from '../data/teamThemes';
import { IPL_TEAMS } from '../data/teams';

function getStats() {
  try { return JSON.parse(localStorage.getItem('ipl_stats') || '{"played":0,"wins":0,"losses":0}'); }
  catch { return { played: 0, wins: 0, losses: 0 }; }
}
function getProfile() {
  try { return JSON.parse(localStorage.getItem('ipl_profile') || 'null'); }
  catch { return null; }
}
function saveProfile(p) { localStorage.setItem('ipl_profile', JSON.stringify(p)); }

export default function Dashboard({ onSolo, onMultiplayer, hasActiveRoom, roomCode, onProfileSaved, onLogout }) {
  const saved = getProfile();
  const stats = getStats();

  const [name, setName]           = useState(saved?.name || '');
  const [avatar, setAvatar]       = useState(saved?.avatar || null);
  const [favTeam, setFavTeam]     = useState(saved?.favTeam || '');
  const [editingName, setEditingName] = useState(!saved?.name);
  const [showPicker, setShowPicker]   = useState(!saved?.favTeam);
  const fileRef = useRef();

  const theme = TEAM_THEMES[favTeam] || DEFAULT_THEME;
  const winRate = stats.played > 0 ? Math.round((stats.wins / stats.played) * 100) : 0;

  function handleSaveName() {
    if (!name.trim()) return;
    saveProfile({ name: name.trim(), avatar, favTeam });
    onProfileSaved?.();
    setEditingName(false);
  }

  function handleFile(e) {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = ev => {
      setAvatar(ev.target.result);
      saveProfile({ name, avatar: ev.target.result, favTeam });
    };
    r.readAsDataURL(f);
  }

  function handleTeamSelect(team) {
    setFavTeam(team);
    applyTheme(team);
    saveProfile({ name, avatar, favTeam: team });
    onProfileSaved?.();
    setShowPicker(false); // hide picker after selection
  }

  function handleSolo() {
    if (!name.trim()) { setEditingName(true); return; }
    saveProfile({ name: name.trim(), avatar, favTeam });
    onSolo(name.trim());
  }

  function handleMulti() {
    if (!name.trim()) { setEditingName(true); return; }
    saveProfile({ name: name.trim(), avatar, favTeam });
    onMultiplayer(name.trim());
  }

  return (
    <div className="db-root" style={{ '--t-primary': theme.primary, '--t-secondary': theme.secondary, '--t-glow': theme.glow }}>

      {/* ══ HERO PROFILE CARD ══ */}
      <div className="db-hero" style={{ background: theme.gradient }}>

        {/* Team logo watermark */}
        {favTeam && theme.logo && (
          <img src={theme.logo} className="db-watermark" alt="" aria-hidden="true" />
        )}

        {/* Top bar */}
        <div className="db-hero-top">
          <div className="db-hero-badge">
            {favTeam
              ? <><img src={theme.logo} className="db-badge-logo" alt={favTeam} /><span>{theme.short}</span></>
              : <span>🏏 IPL Auction</span>
            }
          </div>
          <div style={{ display:'flex', gap:8 }}>
            <button className="db-change-team" onClick={() => setShowPicker(v => !v)}>
              {showPicker ? '✕ Close' : '🎨 Change Team'}
            </button>
            {onLogout && (
              <button className="db-change-team" onClick={onLogout} style={{ color:'rgba(255,100,100,0.8)' }}>
                Sign Out
              </button>
            )}
          </div>
        </div>

        {/* Profile row */}
        <div className="db-hero-profile">
          {/* Avatar */}
          <div className="db-hero-avatar-wrap" onClick={() => fileRef.current?.click()} title="Change photo">
            {avatar
              ? <img src={avatar} className="db-hero-avatar" alt="profile" />
              : favTeam && theme.logo
                ? <img src={theme.logo} className="db-hero-avatar" alt={favTeam} />
                : <div className="db-hero-avatar db-hero-avatar-empty">👤</div>
            }
            <div className="db-hero-avatar-overlay">📷</div>
            <input ref={fileRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handleFile} />
          </div>

          {/* Name + team */}
          <div className="db-hero-info">
            {editingName ? (
              <div className="db-hero-name-edit">
                <input className="db-hero-input" type="text" placeholder="Your name"
                  value={name} onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSaveName()} autoFocus />
                <button className="db-hero-save-btn" onClick={handleSaveName} disabled={!name.trim()}>✓</button>
              </div>
            ) : (
              <div className="db-hero-name-row">
                <h1 className="db-hero-name">{name || 'Set Your Name'}</h1>
                <button className="db-hero-edit" onClick={() => setEditingName(true)}>✏️</button>
              </div>
            )}
            {favTeam && (
              <div className="db-hero-team-label" style={{ color: theme.primary }}>
                ❤️ {favTeam}
              </div>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="db-hero-stats">
          {[
            { label: 'Matches', value: stats.played },
            { label: 'Wins',    value: stats.wins,   highlight: true },
            { label: 'Losses',  value: stats.losses },
            { label: 'Win %',   value: winRate + '%', highlight: true },
          ].map(s => (
            <div key={s.label} className="db-hero-stat">
              <div className="db-hero-stat-val" style={s.highlight ? { color: theme.primary } : {}}>{s.value}</div>
              <div className="db-hero-stat-lbl">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ══ TEAM PICKER (shown until team selected) ══ */}
      {showPicker && (
        <div className="db-picker-card">
          <div className="db-picker-title">
            {favTeam ? 'Change Your Favourite Team' : '🏏 Pick Your Favourite Team'}
          </div>
          <div className="db-picker-grid">
            {IPL_TEAMS.map(team => {
              const t = TEAM_THEMES[team];
              const sel = favTeam === team;
              return (
                <button key={team} className={`db-picker-btn${sel ? ' db-picker-sel' : ''}`}
                  onClick={() => handleTeamSelect(team)}
                  style={sel ? { borderColor: t.primary, background: `${t.primary}22`, boxShadow: `0 0 20px ${t.glow}` } : {}}>
                  <img src={t.logo} alt={team} className="db-picker-logo"
                    style={sel ? { borderColor: t.primary, boxShadow: `0 0 10px ${t.glow}` } : {}} />
                  <span className="db-picker-short" style={sel ? { color: t.primary } : {}}>{t.short}</span>
                  <span className="db-picker-name">{team}</span>
                  {sel && <div className="db-picker-check" style={{ background: t.primary }}>✓</div>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ GAME MODE CARDS ══ */}
      <div className="db-modes">
        {/* Solo */}
        <div className="db-mode-card" style={{ borderColor: `${theme.primary}44` }}>
          <div className="db-mode-glow" style={{ background: `radial-gradient(circle at top right, ${theme.primary}22, transparent)` }} />
          <div className="db-mode-icon">🎮</div>
          <div className="db-mode-body">
            <h3 className="db-mode-title">Single Player</h3>
            <p className="db-mode-desc">Play solo — control all teams yourself. Perfect for practice.</p>
            <div className="db-mode-tags">
              <span className="db-tag">Offline</span>
              <span className="db-tag">All Teams</span>
              <span className="db-tag">Auto Timer</span>
            </div>
          </div>
          <button className="db-mode-btn" style={{ background: theme.gradient, color: '#fff', boxShadow: `0 4px 16px ${theme.glow}` }} onClick={handleSolo}>
            ▶ Start
          </button>
        </div>

        {/* Multiplayer */}
        <div className="db-mode-card" style={{ borderColor: `${theme.primary}44` }}>
          <div className="db-mode-glow" style={{ background: `radial-gradient(circle at top right, ${theme.primary}22, transparent)` }} />
          <div className="db-mode-icon">🏏</div>
          <div className="db-mode-body">
            <h3 className="db-mode-title">Multiplayer</h3>
            <p className="db-mode-desc">Play with friends online. Each player picks their own team and bids live.</p>
            <div className="db-mode-tags">
              <span className="db-tag">Online</span>
              <span className="db-tag">Real-time</span>
              <span className="db-tag">Up to 10</span>
            </div>
            {hasActiveRoom && (
              <div className="db-active-room" style={{ borderColor: `${theme.primary}44`, color: theme.primary }}>
                🟢 Room: <strong style={{ letterSpacing: 3, fontFamily: 'Courier New,monospace' }}>{roomCode}</strong>
              </div>
            )}
          </div>
          <button className="db-mode-btn" style={{ background: theme.gradient, color: '#fff', boxShadow: `0 4px 16px ${theme.glow}` }} onClick={handleMulti}>
            {hasActiveRoom ? '↩ Continue' : '🚀 Play with Friends'}
          </button>
        </div>
      </div>

      {/* ══ HOW TO PLAY ══ */}
      <div className="db-howto" style={{ borderColor: `${theme.primary}22` }}>
        <div className="db-howto-title">How to Play</div>
        <div className="db-steps">
          {[
            { n:'1', t:'Create or Join',  d:'Host creates a room and shares the code.' },
            { n:'2', t:'Pick Your Team',  d:'Each player independently selects their IPL team.' },
            { n:'3', t:'Bid on Players',  d:'Players shown one by one — bid using price buttons.' },
            { n:'4', t:'Auto Sold',       d:'Timer hits 0 → highest bidder wins automatically.' },
          ].map(s => (
            <div key={s.n} className="db-step">
              <div className="db-step-num" style={{ background: theme.primary, color: '#000' }}>{s.n}</div>
              <div>
                <div className="db-step-title">{s.t}</div>
                <div className="db-step-desc">{s.d}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
