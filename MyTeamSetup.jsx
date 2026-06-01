import { useState, useEffect } from 'react';
import { IPL_TEAMS, TEAM_LOGOS, DEFAULT_BUDGET, MIN_PLAYERS_PER_TEAM, MAX_PLAYERS_PER_TEAM, MAX_FOREIGN_PER_TEAM, MIN_FOREIGN_PER_TEAM, RTM_PER_TEAM } from '../data/teams';
import { TEAM_THEMES, DEFAULT_THEME, applyTheme } from '../data/teamThemes';

export default function MyTeamSetup({ onConfirm, notify, isMultiplayer, roomCode, roomPlayers, mySocketId }) {
  const [teamName, setTeamName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploaded, setUploaded] = useState(false);
  const [soloRows, setSoloRows] = useState([
    { friendName: 'Player 1', teamName: '', avatarUrl: '' },
    { friendName: 'Player 2', teamName: '', avatarUrl: '' },
    { friendName: 'Player 3', teamName: '', avatarUrl: '' },
  ]);

  const takenTeams = roomPlayers
    .filter(p => p.socketId !== mySocketId && p.teamName)
    .map(p => p.teamName);

  // Apply theme live when team is selected
  function handleTeamChange(t) {
    setTeamName(t);
    if (!uploaded) setAvatarUrl(TEAM_LOGOS[t] || '');
    applyTheme(t); // instant theme preview
  }

  function handleFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => { setAvatarUrl(e.target.result); setUploaded(true); };
    reader.readAsDataURL(file);
  }

  function handleConfirm() {
    if (isMultiplayer) {
      if (!teamName) { notify('Select your IPL team', 'error'); return; }
      onConfirm(teamName, avatarUrl);
    } else {
      // Solo: validate all rows have teams
      const seen = new Set();
      const teams = [];
      for (let i = 0; i < soloRows.length; i++) {
        const r = soloRows[i];
        if (!r.teamName) { notify(`Select a team for ${r.friendName || 'Player ' + (i+1)}`, 'error'); return; }
        if (seen.has(r.teamName)) { notify(`${r.teamName} already selected`, 'error'); return; }
        seen.add(r.teamName);
        // ✅ Attach logo from TEAM_THEMES to ensure it's preserved through the flow
        const teamTheme = TEAM_THEMES[r.teamName] || DEFAULT_THEME;
        teams.push({
          teamName: r.teamName,
          friendName: r.friendName || `Player ${i+1}`,
          socketId: null,
          avatarDataUrl: r.avatarUrl,
          logo: teamTheme.logo, // ✅ Add logo from theme
          budget: 100, players: [], foreignCount: 0, totalPoints: 0, rtmCount: 1,
        });
      }
      onConfirm(teams, '');
    }
  }

  function updateSoloRow(i, field, value) {
    setSoloRows(prev => prev.map((r, idx) => {
      if (idx !== i) return r;
      const updated = { ...r, [field]: value };
      if (field === 'teamName') updated.avatarUrl = TEAM_LOGOS[value] || '';
      return updated;
    }));
  }

  function getSoloTaken(ownIdx) {
    return soloRows.map((r, i) => i !== ownIdx ? r.teamName : null).filter(Boolean);
  }

  return (
    <div>
      <div className="page-header">
        <h1>🏏 Select Your Team</h1>
        <p>{isMultiplayer ? `Room: ${roomCode} — pick your IPL team` : 'Pick your IPL team to start'}</p>
      </div>

      {/* Room code display for host to share */}
      {isMultiplayer && roomCode && (
        <div className="card" style={{ marginBottom:16, borderColor:'rgba(245,197,24,0.3)', textAlign:'center' }}>
          <div style={{ fontSize:12, color:'var(--muted)', marginBottom:6 }}>Share this code with friends</div>
          <div style={{ fontSize:36, fontWeight:800, color:'var(--accent2)', letterSpacing:8, fontFamily:'Courier New,monospace', marginBottom:10 }}>{roomCode}</div>
          <div style={{ display:'flex', gap:8, justifyContent:'center' }}>
            <button className="btn btn-yellow btn-sm" onClick={() => navigator.clipboard.writeText(roomCode).then(() => notify('Copied!', 'success'))}>📋 Copy Code</button>
            {navigator.share && <button className="btn btn-ghost btn-sm" onClick={() => navigator.share({ title:'IPL Auction', text:`Join my IPL Auction! Code: ${roomCode}` })}>📤 Share</button>}
          </div>
          <div style={{ fontSize:11, color:'var(--muted)', marginTop:8 }}>Uses 0 (zero) not O (letter)</div>
        </div>
      )}

      {/* Rules */}
      <div className="card" style={{ marginBottom:16, borderColor:'rgba(255,140,0,0.25)' }}>
        <div className="card-header"><span className="icon">📋</span><h2>Auction Rules</h2></div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(150px, 1fr))', gap:10 }}>
          {[
            { icon:'💰', label:'Budget', value:`Rs.${DEFAULT_BUDGET} Cr` },
            { icon:'👥', label:'Squad', value:`${MIN_PLAYERS_PER_TEAM}–${MAX_PLAYERS_PER_TEAM}` },
            { icon:'🌍', label:'Overseas', value:`Min ${MIN_FOREIGN_PER_TEAM}, Max ${MAX_FOREIGN_PER_TEAM}` },
            { icon:'🔄', label:'RTM', value:`${RTM_PER_TEAM} card` },
            { icon:'⏱️', label:'Timer', value:'15 sec' },
            { icon:'🤖', label:'Auto-Sell', value:'Timer = sold!' },
          ].map(r => (
            <div key={r.label} style={{ padding:'10px 12px', background:'rgba(255,255,255,0.03)', borderRadius:8, border:'1px solid var(--card-border)' }}>
              <div style={{ fontSize:18, marginBottom:4 }}>{r.icon}</div>
              <div style={{ fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.4px' }}>{r.label}</div>
              <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginTop:2 }}>{r.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Team picker */}
      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-header"><span className="icon">🏏</span><h2>Your IPL Team</h2></div>

        {/* Team grid — themed selection */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(130px, 1fr))', gap:10, marginBottom:16 }}>
          {IPL_TEAMS.map(t => {
            const taken = takenTeams.includes(t);
            const selected = teamName === t;
            const theme = TEAM_THEMES[t] || DEFAULT_THEME;
            return (
              <button key={t} onClick={() => !taken && handleTeamChange(t)}
                disabled={taken}
                style={{
                  padding:'14px 8px', borderRadius:12, cursor: taken ? 'not-allowed' : 'pointer',
                  background: selected ? `${theme.primary}22` : taken ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.04)',
                  border: selected ? `2px solid ${theme.primary}` : taken ? '1px solid rgba(255,255,255,0.05)' : '1px solid var(--card-border)',
                  boxShadow: selected ? `0 0 18px ${theme.glow}` : 'none',
                  opacity: taken ? 0.35 : 1,
                  display:'flex', flexDirection:'column', alignItems:'center', gap:8,
                  transition:'all 0.18s', transform: selected ? 'translateY(-2px)' : 'none',
                }}>
                {TEAM_LOGOS[t] && (
                  <img src={TEAM_LOGOS[t]} alt={t} style={{
                    width: 52, height: 52, borderRadius:'50%', objectFit:'cover',
                    border: selected ? `3px solid ${theme.primary}` : '2px solid rgba(255,255,255,0.1)',
                    boxShadow: selected ? `0 0 12px ${theme.glow}` : 'none',
                  }} />
                )}
                <span style={{ fontSize:11, fontWeight:700, color: selected ? theme.primary : taken ? 'var(--muted)' : 'var(--text)', textAlign:'center', lineHeight:1.3 }}>{t}</span>
                {taken && <span style={{ fontSize:9, color:'#ff4444', fontWeight:600 }}>Taken</span>}
                {selected && <span style={{ fontSize:9, color: theme.primary, fontWeight:700 }}>✓ Selected</span>}
              </button>
            );
          })}
        </div>

        {/* Photo upload */}
        <div className="input-group">
          <label className="input-label">Profile Photo (optional)</label>
          <input type="file" accept="image/*" onChange={e => handleFile(e.target.files[0])}
            style={{ fontSize:12, color:'var(--muted)', cursor:'pointer' }} />
        </div>

        {/* Preview */}
        {(avatarUrl || teamName) && (
          <div style={{ marginTop:16, padding:16, background:'rgba(255,255,255,0.03)', borderRadius:10, border:'1px solid var(--card-border)', display:'flex', alignItems:'center', gap:14 }}>
            {avatarUrl && <img src={avatarUrl} style={{ width:56, height:56, borderRadius:'50%', objectFit:'cover', border:'3px solid var(--accent)' }} alt="" />}
            <div>
              <div style={{ fontSize:16, fontWeight:800, color:'var(--text)' }}>{teamName || 'No team selected'}</div>
              <div style={{ fontSize:12, color:'var(--muted)', marginTop:4 }}>Budget: Rs.{DEFAULT_BUDGET} Cr • RTM: {RTM_PER_TEAM}</div>
            </div>
          </div>
        )}
      </div>

      {/* Other players' selections (multiplayer) */}
      {isMultiplayer && roomPlayers.length > 0 && (
        <div className="card" style={{ marginBottom:16 }}>
          <div className="card-header"><span className="icon">👥</span><h2>Room Players</h2>
            <span className="badge" style={{ background:'rgba(46,204,113,0.15)', color:'var(--green)', marginLeft:'auto' }}>{roomPlayers.length} joined</span>
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:10 }}>
            {roomPlayers.map((p, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:8, padding:'8px 14px', borderRadius:8, background: p.socketId === mySocketId ? 'rgba(255,140,0,0.1)' : 'rgba(255,255,255,0.04)', border:`1px solid ${p.socketId === mySocketId ? 'rgba(255,140,0,0.3)' : 'var(--card-border)'}` }}>
                {p.avatarDataUrl && <img src={p.avatarDataUrl} style={{ width:28, height:28, borderRadius:'50%', objectFit:'cover' }} alt="" />}
                <div>
                  <div style={{ fontSize:13, fontWeight:600 }}>{p.name} {p.socketId === mySocketId && <span style={{ fontSize:10, color:'var(--accent)' }}>YOU</span>} {p.isHost && <span style={{ fontSize:10, color:'#f5c518' }}>HOST</span>}</div>
                  <div style={{ fontSize:11, color: p.teamName ? 'var(--green)' : 'var(--muted)' }}>{p.teamName || 'Selecting...'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Solo mode: multiple team rows */}
      {!isMultiplayer && (
        <div className="card" style={{ marginBottom:16 }}>
          <div className="card-header">
            <span className="icon">👥</span><h2>All Teams (Solo)</h2>
            <div style={{ marginLeft:'auto', display:'flex', gap:8 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setSoloRows(prev => prev.length < 10 ? [...prev, { friendName:`Player ${prev.length+1}`, teamName:'', avatarUrl:'' }] : prev)}>+ Add</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setSoloRows(prev => prev.length > 2 ? prev.slice(0,-1) : prev)}>- Remove</button>
            </div>
          </div>
          {soloRows.map((row, i) => (
            <div key={i} style={{ display:'flex', gap:12, alignItems:'center', padding:'10px 0', borderBottom:'1px solid var(--card-border)' }}>
              {row.avatarUrl ? <img src={row.avatarUrl} style={{ width:40, height:40, borderRadius:'50%', objectFit:'cover', border:'2px solid var(--accent)', flexShrink:0 }} alt="" /> : <div style={{ width:40, height:40, borderRadius:'50%', background:'var(--surface)', border:'2px dashed var(--card-border)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>👤</div>}
              <input className="input" type="text" placeholder={`Player ${i+1} name`} value={row.friendName} onChange={e => updateSoloRow(i, 'friendName', e.target.value)} style={{ flex:1 }} />
              <select className="input" value={row.teamName} onChange={e => updateSoloRow(i, 'teamName', e.target.value)} style={{ flex:1 }}>
                <option value="">Select Team</option>
                {IPL_TEAMS.filter(t => !getSoloTaken(i).includes(t) || t === row.teamName).map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="flex-between">
          <div style={{ fontSize:13, color:'var(--muted)' }}>
            {isMultiplayer ? 'After confirming, wait for host to start the auction' : 'You will control all bid buttons in solo mode'}
          </div>
          <button className="btn btn-primary btn-lg" onClick={handleConfirm}
            disabled={isMultiplayer ? !teamName : soloRows.some(r => !r.teamName)}>
            {isMultiplayer ? 'Confirm My Team ✓' : 'Start Auction'}
          </button>
        </div>
      </div>
    </div>
  );
}
