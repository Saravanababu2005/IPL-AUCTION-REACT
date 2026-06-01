import { useState, useEffect } from 'react';
import {
  IPL_TEAMS, TEAM_LOGOS, DEFAULT_BUDGET,
  MAX_PLAYERS_PER_TEAM, MAX_FOREIGN_PER_TEAM,
  MIN_PLAYERS_PER_TEAM, MIN_FOREIGN_PER_TEAM, RTM_PER_TEAM,
} from '../data/teams';

export default function TeamSelection({
  onStartAuction, notify,
  isMultiplayer, isRoomHost,
  socket, currentRoomId,
  roomPlayers, myName,
}) {
  const [rows, setRows] = useState([]);

  // Build rows from roomPlayers — preserve existing teamName/avatar when updating
  useEffect(() => {
    if (isMultiplayer && roomPlayers.length > 0) {
      setRows(prev => roomPlayers.map((p, i) => ({
        friendName: p.name || prev[i]?.friendName || `Player ${i + 1}`,
        socketId: p.socketId,
        teamName: prev[i]?.teamName || '',
        avatarUrl: prev[i]?.avatarUrl || '',
        uploaded: prev[i]?.uploaded || false,
        isHost: p.isHost || false,
      })));
    } else if (!isMultiplayer) {
      buildSoloRows(3);
    }
  }, [roomPlayers, isMultiplayer]);

  function buildSoloRows(count) {
    setRows(Array.from({ length: count }, (_, i) => ({
      friendName: `Player ${i + 1}`,
      socketId: null,
      teamName: '',
      avatarUrl: '',
      uploaded: false,
      isHost: false,
    })));
  }

  function addSoloRow() {
    if (rows.length >= 10) { notify('Max 10 teams', 'error'); return; }
    setRows(prev => [...prev, { friendName: `Player ${prev.length + 1}`, socketId: null, teamName: '', avatarUrl: '', uploaded: false, isHost: false }]);
  }

  function removeSoloRow(i) {
    if (rows.length <= 2) { notify('Min 2 teams', 'error'); return; }
    setRows(prev => prev.filter((_, idx) => idx !== i));
  }

  function updateRow(i, field, value) {
    setRows(prev => prev.map((r, idx) => {
      if (idx !== i) return r;
      const updated = { ...r, [field]: value };
      if (field === 'teamName' && !r.uploaded) updated.avatarUrl = TEAM_LOGOS[value] || '';
      return updated;
    }));
  }

  function handleFile(i, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => setRows(prev => prev.map((r, idx) =>
      idx === i ? { ...r, avatarUrl: e.target.result, uploaded: true } : r
    ));
    reader.readAsDataURL(file);
  }

  function getAvailableTeams(ownIdx) {
    const taken = rows.map((r, i) => i !== ownIdx ? r.teamName : null).filter(Boolean);
    return IPL_TEAMS.filter(t => !taken.includes(t) || t === rows[ownIdx]?.teamName);
  }

  function handleStart() {
    const seen = new Set();
    const teams = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const friendName = r.friendName.trim() || `Player ${i + 1}`;
      if (!r.teamName) { notify(`Select a team for ${friendName}`, 'error'); return; }
      if (seen.has(r.teamName)) { notify(`${r.teamName} already selected`, 'error'); return; }
      seen.add(r.teamName);
      teams.push({
        teamName: r.teamName,
        friendName,
        socketId: r.socketId || null,   // ← key: links team to a specific player
        avatarDataUrl: r.avatarUrl,
        budget: DEFAULT_BUDGET,
        players: [],
        foreignCount: 0,
        totalPoints: 0,
        rtmCount: RTM_PER_TEAM,
      });
    }
    onStartAuction(teams);
  }

  // Guests wait
  if (isMultiplayer && !isRoomHost) {
    return (
      <div>
        <div className="page-header">
          <h1>🏏 Team Selection</h1>
          <p>Waiting for the host to assign teams</p>
        </div>
        <div className="card" style={{ textAlign:'center', padding:48 }}>
          <div style={{ fontSize:52, marginBottom:16 }}>⏳</div>
          <h2 style={{ color:'var(--accent)', marginBottom:8 }}>Waiting for Host</h2>
          <p style={{ color:'var(--muted)', fontSize:14, lineHeight:1.8 }}>
            The host is assigning IPL teams to each player.<br />
            You will be taken to the auction automatically.
          </p>
          <div style={{ marginTop:20, padding:'10px 18px', background:'rgba(61,127,255,0.08)', border:'1px solid rgba(61,127,255,0.2)', borderRadius:8, display:'inline-block', fontSize:13, color:'#3d7fff' }}>
            🎮 You will only see <strong>your own bid button</strong> during the auction
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>🏏 Team Setup</h1>
        <p>{isMultiplayer ? '👑 Assign each player their IPL team, then start' : 'Set up teams and start the auction'}</p>
      </div>

      {/* Rules card */}
      <div className="card" style={{ marginBottom:16, borderColor:'rgba(255,140,0,0.25)' }}>
        <div className="card-header">
          <span className="icon">📋</span>
          <h2>IPL Auction Rules</h2>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:10 }}>
          {[
            { icon:'💰', label:'Budget', value:`₹${DEFAULT_BUDGET} Cr` },
            { icon:'👥', label:'Squad', value:`${MIN_PLAYERS_PER_TEAM}–${MAX_PLAYERS_PER_TEAM} players` },
            { icon:'🌍', label:'Overseas', value:`Min ${MIN_FOREIGN_PER_TEAM}, Max ${MAX_FOREIGN_PER_TEAM}` },
            { icon:'🔄', label:'RTM', value:`${RTM_PER_TEAM} card/team` },
            { icon:'⏱️', label:'Timer', value:'15 sec/player' },
            { icon:'📈', label:'Bid Steps', value:'₹20L → ₹5Cr' },
          ].map(r => (
            <div key={r.label} style={{ padding:'10px 12px', background:'rgba(255,255,255,0.03)', borderRadius:8, border:'1px solid var(--card-border)' }}>
              <div style={{ fontSize:18, marginBottom:4 }}>{r.icon}</div>
              <div style={{ fontSize:11, color:'var(--muted)', textTransform:'uppercase', letterSpacing:'0.4px' }}>{r.label}</div>
              <div style={{ fontSize:13, fontWeight:700, color:'var(--text)', marginTop:2 }}>{r.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Team assignment card */}
      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-header">
          <span className="icon">👥</span>
          <h2>{isMultiplayer ? 'Assign Teams to Players' : 'Players & Teams'}</h2>
          <span className="badge" style={{ background:'rgba(255,140,0,0.15)', color:'var(--accent)' }}>
            {rows.length} team{rows.length !== 1 ? 's' : ''}
          </span>
          {/* Allow adding extra rows in both solo and multiplayer */}
          <button className="btn btn-ghost btn-sm" style={{ marginLeft:'auto' }} onClick={addSoloRow}>
            + Add Team
          </button>
        </div>

        {/* Multiplayer join status banner */}
        {isMultiplayer && (
          <div style={{ marginBottom:14, padding:'10px 14px', background:'rgba(46,204,113,0.06)', border:'1px solid rgba(46,204,113,0.2)', borderRadius:8, fontSize:13, color:'var(--muted)' }}>
            {(() => {
              const joined = rows.filter(r => r.socketId).length;
              return joined < rows.length
                ? `⏳ ${joined}/${rows.length} players connected — waiting for others to join with the room code`
                : `✅ All ${joined} players connected — assign teams and start!`;
            })()}
          </div>
        )}

        {rows.map((row, i) => (
          <div key={i} className="team-row-card" style={{ position:'relative' }}>
            {/* Avatar */}
            {row.avatarUrl
              ? <img src={row.avatarUrl} className="team-avatar" alt="" />
              : <div className="team-avatar-placeholder">{row.isHost ? '👑' : '👤'}</div>
            }

            {/* Name — always editable, pre-filled from joined player name */}
            <div className="input-group">
              <label className="input-label">
                Player {i + 1}
                {row.isHost && <span style={{ marginLeft:6, fontSize:10, color:'#f5c518', fontWeight:700 }}>HOST</span>}
                {isMultiplayer && row.socketId && !row.isHost && <span style={{ marginLeft:6, fontSize:10, color:'var(--green)', fontWeight:700 }}>JOINED</span>}
              </label>
              <input className="input" type="text"
                placeholder={isMultiplayer ? 'Waiting for player to join...' : 'Player name'}
                value={row.friendName}
                onChange={e => updateRow(i, 'friendName', e.target.value)}
                style={{ opacity: isMultiplayer && !row.socketId ? 0.5 : 1 }}
              />
            </div>

            {/* Team select */}
            <div className="input-group">
              <label className="input-label">IPL Team</label>
              <select className="input" value={row.teamName}
                onChange={e => updateRow(i, 'teamName', e.target.value)}>
                <option value="">— Select Team —</option>
                {getAvailableTeams(i).map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Photo upload */}
            <div className="input-group">
              <label className="input-label">Photo (optional)</label>
              <input type="file" accept="image/*"
                onChange={e => handleFile(i, e.target.files[0])}
                style={{ fontSize:11, color:'var(--muted)', cursor:'pointer' }} />
            </div>

            {/* Remove button (solo only) */}
            {!isMultiplayer && rows.length > 2 && (
              <button onClick={() => removeSoloRow(i)}
                style={{ position:'absolute', top:8, right:8, background:'rgba(229,57,53,0.15)', border:'1px solid rgba(229,57,53,0.3)', color:'#ef5350', borderRadius:6, padding:'2px 8px', fontSize:12, cursor:'pointer' }}>
                ✕
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Start card */}
      <div className="card">
        <div className="flex-between">
          <div style={{ color:'var(--muted)', fontSize:13, lineHeight:1.8 }}>
            ₹{DEFAULT_BUDGET} Cr budget &nbsp;•&nbsp; {MIN_PLAYERS_PER_TEAM}–{MAX_PLAYERS_PER_TEAM} players
            &nbsp;•&nbsp; Max {MAX_FOREIGN_PER_TEAM} overseas &nbsp;•&nbsp; {RTM_PER_TEAM} RTM card
          </div>
          <button className="btn btn-primary btn-lg" onClick={handleStart}>
            🏏 Start Auction
          </button>
        </div>
      </div>
    </div>
  );
}
