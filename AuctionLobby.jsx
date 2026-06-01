import { TEAM_LOGOS } from '../data/teams';
import { TEAM_THEMES, DEFAULT_THEME } from '../data/teamThemes';

export default function AuctionLobby({ roomCode, roomPlayers, isRoomHost, onStartAuction, notify }) {
  const allReady = roomPlayers.length >= 2 && roomPlayers.every(p => p.teamName);
  const notReady = roomPlayers.filter(p => !p.teamName);

  function handleStart() {
    if (!allReady) {
      notify('All players must select a team first: ' + notReady.map(p => p.name).join(', '), 'error');
      return;
    }
    onStartAuction();
  }

  return (
    <div>
      <div className="page-header">
        <h1>🏏 Auction Lobby</h1>
        <p>Room: <strong style={{ color:'var(--accent2)', letterSpacing:4, fontFamily:'Courier New,monospace' }}>{roomCode}</strong>
          <button className="btn btn-ghost btn-sm" style={{ marginLeft:10 }}
            onClick={() => navigator.clipboard.writeText(roomCode).then(() => notify('Copied!','success'))}>
            📋
          </button>
        </p>
      </div>

      <div className="card" style={{ marginBottom:16 }}>
        <div className="card-header">
          <span className="icon">👥</span>
          <h2>Players & Teams</h2>
          <span className="badge" style={{ background: allReady ? 'rgba(46,204,113,0.15)' : 'rgba(255,152,0,0.15)', color: allReady ? 'var(--green)' : '#ff9800', marginLeft:'auto' }}>
            {roomPlayers.filter(p => p.teamName).length}/{roomPlayers.length} ready
          </span>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {roomPlayers.map((p, i) => {
            const theme = p.teamName ? (TEAM_THEMES[p.teamName] || DEFAULT_THEME) : null;
            return (
              <div key={i} style={{
                display:'flex', alignItems:'center', gap:12, padding:'14px 16px', borderRadius:12,
                background: theme ? `${theme.primary}11` : 'rgba(255,255,255,0.03)',
                border: `1px solid ${theme ? `${theme.primary}44` : 'var(--card-border)'}`,
                boxShadow: theme ? `0 0 12px ${theme.glow}` : 'none',
                transition: 'all 0.3s ease',
              }}>
                {/* Avatar / Team logo */}
                {p.avatarDataUrl
                  ? <img src={p.avatarDataUrl} style={{ width:48, height:48, borderRadius:'50%', objectFit:'cover', border:`3px solid ${theme?.primary || 'var(--card-border)'}` }} alt="" />
                  : p.teamName && TEAM_LOGOS[p.teamName]
                    ? <img src={TEAM_LOGOS[p.teamName]} style={{ width:48, height:48, borderRadius:'50%', objectFit:'cover', border:`3px solid ${theme?.primary || 'var(--card-border)'}` }} alt="" />
                    : <div style={{ width:48, height:48, borderRadius:'50%', background:'var(--surface)', border:'2px dashed var(--card-border)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>👤</div>
                }
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:15, fontWeight:700, display:'flex', alignItems:'center', gap:8 }}>
                    {p.name}
                    {p.isHost && <span style={{ fontSize:10, color:'#f5c518', fontWeight:700, background:'rgba(245,197,24,0.15)', padding:'2px 7px', borderRadius:8 }}>HOST</span>}
                  </div>
                  <div style={{ fontSize:12, marginTop:3, color: theme ? theme.primary : 'var(--muted)', fontWeight: theme ? 600 : 400 }}>
                    {p.teamName ? `✅ ${p.teamName}` : '⏳ Selecting team...'}
                  </div>
                </div>
                <div style={{ textAlign:'right' }}>
                  <div style={{ fontSize:11, color:'var(--muted)' }}>Budget</div>
                  <div style={{ fontSize:14, fontWeight:700, color: theme?.primary || 'var(--text)' }}>Rs.100 Cr</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        {isRoomHost ? (
          <div>
            <div style={{ fontSize:13, color:'var(--muted)', marginBottom:14 }}>
              {allReady
                ? '✅ All players ready! Start the auction when you are ready.'
                : `⏳ Waiting for ${notReady.map(p => p.name).join(', ')} to select their team...`}
            </div>
            <button className="btn btn-primary btn-lg btn-full" onClick={handleStart} disabled={!allReady}>
              🏏 Start Auction ({roomPlayers.length} teams)
            </button>
          </div>
        ) : (
          <div style={{ textAlign:'center', padding:16 }}>
            <div style={{ fontSize:32, marginBottom:12 }}>⏳</div>
            <div style={{ fontSize:14, color:'var(--muted)' }}>
              {allReady ? 'All ready! Waiting for host to start...' : 'Waiting for all players to select teams...'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
