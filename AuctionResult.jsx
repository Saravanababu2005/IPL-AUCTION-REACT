import '../tailwind.css';
import { TEAM_THEMES, DEFAULT_THEME } from '../data/teamThemes';

const TEAM_COLOR = {
  CSK: '#f5c518',
  MI:  '#005da0',
  RCB: '#ec1c24',
  KKR: '#3a225d',
  SRH: '#f97316',
  DC:  '#003366',
  RR:  '#e8196d',
  PBKS:'#ed1b24',
  GT:  '#0b2545',
  LSG: '#06b6d4',
};

const DUMMY_TEAMS = [
  {
    rank: 1,
    teamName: 'Chennai Super Kings',
    short: 'CSK',
    logo: '/assets/logo9.jpg',
    color: TEAM_COLOR.CSK,
    totalPoints: 312,
    budget: 12.5,
    budgetRemaining: 7.5,
    players: [
      { name: 'Ruturaj Gaikwad', pic: '/assets/bat1.jpg', category: 'Batsman', price: 2.0, points: 45 },
      { name: 'Ravindra Jadeja', pic: '/assets/All1.jpg', category: 'All-Rounder', price: 5.0, points: 52 },
      { name: 'MS Dhoni', pic: '/assets/wk1.jpg', category: 'Wicket Keeper', price: 12.0, points: 48 },
      { name: 'Deepak Chahar', pic: '/assets/bowl1.jpg', category: 'Bowler', price: 1.5, points: 38 },
      { name: 'Devon Conway', pic: '/assets/bat2.jpg', category: 'Batsman', price: 1.5, points: 35 },
      { name: 'Moeen Ali', pic: '/assets/All2.jpg', category: 'All-Rounder', price: 2.0, points: 40 },
      { name: 'Daryl Mitchell', pic: '/assets/bat3.jpg', category: 'Batsman', price: 0.8, points: 32 },
      { name: 'Mukesh Choudhary', pic: '/assets/bowl2.jpg', category: 'Bowler', price: 0.5, points: 28 },
    ],
  },
];

// ✅ Helper: Get logo from team object or TEAM_THEMES fallback
function getTeamLogo(team) {
  if (!team) return null;
  if (team.logo) return team.logo;
  const theme = TEAM_THEMES[team.teamName] || DEFAULT_THEME;
  return theme.logo || null;
}

function getTeamCode(team = {}) {
  const short = String(team.short || team.teamShort || '').toUpperCase();
  if (short && TEAM_COLOR[short]) return short;
  const name = String(team.teamName || team.name || '').toUpperCase();
  if (name.includes('CSK') || name.includes('CHENNAI')) return 'CSK';
  if (name.includes('MI') || name.includes('MUMBAI')) return 'MI';
  if (name.includes('RCB') || name.includes('ROYAL')) return 'RCB';
  if (name.includes('KKR') || name.includes('KOLKATA')) return 'KKR';
  if (name.includes('SRH') || name.includes('SUNRISERS')) return 'SRH';
  if (name.includes('DC') || name.includes('DELHI')) return 'DC';
  if (name.includes('RR') || name.includes('RAJASTHAN')) return 'RR';
  if (name.includes('PBKS') || name.includes('PUNJAB')) return 'PBKS';
  if (name.includes('GT') || name.includes('GUJARAT')) return 'GT';
  if (name.includes('LSG') || name.includes('LUDHIANA')) return 'LSG';
  return null;
}

function getTeamColor(team = {}) {
  const code = getTeamCode(team);
  return TEAM_COLOR[code] || team.color || '#0f172a';
}

export default function AuctionResult({ ranked, teams, onPlayAgain }) {
  // ✅ Safety check: ensure we have valid data
  const source = Array.isArray(ranked) && ranked.length > 0 ? ranked : Array.isArray(teams) && teams.length > 0 ? teams : DUMMY_TEAMS;
  
  if (!source || source.length === 0) {
    return (
      <div style={{minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#071026'}}>
        <div style={{textAlign: 'center', padding: '40px'}}>
          <div style={{fontSize: 48, marginBottom: 16}}>🏏</div>
          <h2 style={{fontSize: 24, fontWeight: 'bold', marginBottom: 8, color: '#e6eef6'}}>Loading Results...</h2>
          <p style={{color: '#98a6b3'}}>Preparing final standings</p>
        </div>
      </div>
    );
  }

  const sortedTeams = Array.from(source).sort((a, b) => (a.rank || 0) - (b.rank || 0));
  const winner = sortedTeams[0] || source[0] || DUMMY_TEAMS[0];
  const runnerUp = sortedTeams[1] || null;
  const topThree = sortedTeams.slice(0, 3);
  const winnerTheme = TEAM_THEMES[winner.teamName] || DEFAULT_THEME;

  // Team Logo Component with Fallback
  function TeamLogo({ team, size = 80 }) {
    const logo = getTeamLogo(team);
    const containerSize = size;
    const imgStyle = { height: containerSize, width: containerSize, objectFit: 'contain' };
    
    if (!logo) {
      const initials = team?.teamName 
        ? team.teamName.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase()
        : '?';
      return (
        <div style={{
          height: containerSize,
          width: containerSize,
          borderRadius: '50%',
          background: '#e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: containerSize / 2.5,
          fontWeight: 'bold',
          color: '#64748b',
        }}>
          {initials}
        </div>
      );
    }

    return (
      <div style={{height: containerSize, width: containerSize, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', border: `3px solid ${winnerTheme.primary}`}}>
        <img src={logo} alt={team?.teamName || 'team logo'} style={imgStyle} onError={(e) => {
          e.currentTarget.onerror = null;
          const initials = team?.teamName ? team.teamName.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() : '?';
          e.currentTarget.style.display = 'none';
          e.currentTarget.parentElement.style.background = '#e2e8f0';
          e.currentTarget.parentElement.style.fontSize = containerSize / 2.5 + 'px';
          e.currentTarget.parentElement.style.fontWeight = 'bold';
          e.currentTarget.parentElement.style.color = '#64748b';
          e.currentTarget.parentElement.textContent = initials;
        }} />
      </div>
    );
  }

  // Player Card Component
  function PlayerCard({ player }) {
    return (
      <div style={{
        background: 'rgba(13, 27, 42, 0.85)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '12px',
        padding: '12px',
        textAlign: 'center',
        backdropFilter: 'blur(16px)',
        transition: 'all 0.3s ease',
        cursor: 'pointer',
      }} onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = `0 12px 24px rgba(255,140,0,0.2)`;
      }} onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'none';
      }}>
        <div style={{width: '100%', height: '80px', borderRadius: '8px', overflow: 'hidden', background: '#0a1929', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <img src={player.pic || '/assets/player-placeholder.png'} alt={player.name} style={{width: '100%', height: '100%', objectFit: 'cover'}} onError={(e) => {e.currentTarget.src = '/assets/player-placeholder.png';}} />
        </div>
        <div style={{fontSize: '12px', fontWeight: '700', color: '#e6eef6', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{player.name}</div>
        <div style={{fontSize: '10px', color: '#98a6b3', marginBottom: '6px', textTransform: 'uppercase'}}>{player.category || player.role || 'All-Rounder'}</div>
        {player.price && (
          <div style={{display: 'flex', justifyContent: 'space-between', fontSize: '10px', gap: '4px'}}>
            <div style={{flex: 1, padding: '4px 6px', background: 'rgba(255,140,0,0.1)', borderRadius: '4px', color: '#ff8c00', fontWeight: '600'}}>₹{player.price}Cr</div>
            {player.points && <div style={{flex: 1, padding: '4px 6px', background: 'rgba(245,197,24,0.1)', borderRadius: '4px', color: '#f5c518', fontWeight: '600'}}>{player.points}pts</div>}
          </div>
        )}
      </div>
    );
  }

  // Stat Box Component
  function StatBox({ label, value, color = '#ff8c00' }) {
    return (
      <div style={{
        background: 'rgba(13, 27, 42, 0.7)',
        border: `1px solid rgba(${color.match(/\d+/g).join(', ')}, 0.2)`,
        borderRadius: '10px',
        padding: '12px',
        textAlign: 'center',
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{fontSize: '11px', color: '#98a6b3', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px'}}>{label}</div>
        <div style={{fontSize: '16px', fontWeight: '800', color, marginBottom: '2px'}}>{value}</div>
      </div>
    );
  }

  return (
    <div style={{minHeight: '100vh', background: '#071026', padding: '20px 16px', position: 'relative'}}>
      {/* Background gradient overlay */}
      <div style={{position: 'fixed', inset: 0, background: 'url(\'/assets/background.jpg\') no-repeat center center / cover', filter: 'blur(6px) brightness(0.4)', zIndex: -2}} />
      <div style={{position: 'fixed', inset: 0, background: `${winnerTheme.gradient}`, opacity: 0.15, zIndex: -1, pointerEvents: 'none'}} />

      <div style={{maxWidth: '1200px', margin: '0 auto', position: 'relative', zIndex: 1}}>
        
        {/* Page Header */}
        <div style={{textAlign: 'center', marginBottom: '32px', paddingTop: '16px'}}>
          <div style={{fontSize: '32px', marginBottom: '12px'}}>🏆</div>
          <h1 style={{fontSize: '32px', fontWeight: '800', color: winnerTheme.primary, letterSpacing: '1px', textShadow: `0 0 30px ${winnerTheme.glow}`, margin: '0 0 8px 0'}}>AUCTION RESULTS</h1>
          <p style={{fontSize: '14px', color: '#98a6b3', margin: 0}}>Final Standings & Squad Details</p>
        </div>

        {/* Winner Section - Center Stage */}
        <div style={{
          background: 'rgba(13, 27, 42, 0.92)',
          border: `2px solid ${winnerTheme.primary}`,
          borderRadius: '20px',
          padding: '32px 24px',
          backdropFilter: 'blur(16px)',
          boxShadow: `0 0 40px ${winnerTheme.glow}`,
          marginBottom: '28px',
          textAlign: 'center',
        }}>
          {/* Trophy Badge */}
          <div style={{display: 'inline-block', padding: '8px 16px', background: `${winnerTheme.primary}22`, border: `1px solid ${winnerTheme.primary}`, borderRadius: '20px', marginBottom: '16px', color: winnerTheme.primary, fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px'}}>
            🥇 CHAMPION
          </div>

          {/* Winner Logo */}
          <div style={{display: 'flex', justifyContent: 'center', marginBottom: '20px'}}>
            <TeamLogo team={winner} size={120} />
          </div>

          {/* Winner Name */}
          <h2 style={{fontSize: '32px', fontWeight: '800', color: '#e6eef6', margin: '0 0 8px 0'}}>{winner.teamName}</h2>
          <div style={{fontSize: '14px', color: winnerTheme.primary, fontWeight: '600', marginBottom: '24px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>
            Winning Team
          </div>

          {/* Winner Stats Grid */}
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px'}}>
            <StatBox label="Total Points" value={winner.totalPoints || winner.points || 0} color={winnerTheme.primary} />
            <StatBox label="Players" value={(winner.players || []).length} color="#2ecc71" />
            <StatBox label="Budget Used" value={`₹${(winner.budget || 0).toFixed(1)}Cr`} color="#3d7fff" />
            <StatBox label="Remaining" value={`₹${(winner.budgetRemaining || (100 - (winner.budget || 0))).toFixed(1)}Cr`} color="#f5c518" />
          </div>
        </div>

        {/* Runner-Up Section */}
        {runnerUp && (
          <div style={{
            background: 'rgba(13, 27, 42, 0.75)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px',
            padding: '24px',
            backdropFilter: 'blur(12px)',
            marginBottom: '28px',
          }}>
            <div style={{display: 'flex', alignItems: 'center', gap: '24px', flexWrap: 'wrap'}}>
              {/* Runner-Up Logo */}
              <div style={{display: 'flex', justifyContent: 'center', minWidth: '100px'}}>
                <TeamLogo team={runnerUp} size={80} />
              </div>

              {/* Runner-Up Info */}
              <div style={{flex: 1, minWidth: '200px'}}>
                <div style={{fontSize: '12px', color: '#98a6b3', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '4px'}}>🥈 Runner-Up</div>
                <h3 style={{fontSize: '24px', fontWeight: '800', color: '#e6eef6', margin: '0 0 12px 0'}}>{runnerUp.teamName}</h3>
                <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '8px'}}>
                  <div style={{padding: '8px', background: 'rgba(255,140,0,0.1)', borderRadius: '8px', textAlign: 'center'}}>
                    <div style={{fontSize: '10px', color: '#98a6b3'}}>Points</div>
                    <div style={{fontSize: '14px', fontWeight: '700', color: '#ff8c00'}}>{runnerUp.totalPoints || runnerUp.points || 0}</div>
                  </div>
                  <div style={{padding: '8px', background: 'rgba(245,197,24,0.1)', borderRadius: '8px', textAlign: 'center'}}>
                    <div style={{fontSize: '10px', color: '#98a6b3'}}>Players</div>
                    <div style={{fontSize: '14px', fontWeight: '700', color: '#f5c518'}}>{(runnerUp.players || []).length}</div>
                  </div>
                  <div style={{padding: '8px', background: 'rgba(61,127,255,0.1)', borderRadius: '8px', textAlign: 'center'}}>
                    <div style={{fontSize: '10px', color: '#98a6b3'}}>Budget</div>
                    <div style={{fontSize: '14px', fontWeight: '700', color: '#3d7fff'}}>₹{(runnerUp.budget || 0).toFixed(1)}Cr</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Winning Squad Section */}
        <div style={{
          background: 'rgba(13, 27, 42, 0.75)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '16px',
          padding: '24px',
          backdropFilter: 'blur(12px)',
          marginBottom: '28px',
        }}>
          <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px'}}>
            <span style={{fontSize: '20px'}}>👥</span>
            <h3 style={{fontSize: '18px', fontWeight: '700', color: '#e6eef6', margin: 0}}>Winning Squad</h3>
            <span style={{marginLeft: 'auto', fontSize: '12px', color: '#98a6b3', background: 'rgba(255,140,0,0.1)', padding: '4px 10px', borderRadius: '12px'}}>{(winner.players || []).length} players</span>
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
            gap: '12px',
          }}>
            {(winner.players || []).map((p, i) => (
              <PlayerCard key={`${p.name}-${i}`} player={p} />
            ))}
          </div>
        </div>

        {/* Runner-Up Squad Section */}
        {runnerUp && (
          <div style={{
            background: 'rgba(13, 27, 42, 0.75)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '16px',
            padding: '24px',
            backdropFilter: 'blur(12px)',
            marginBottom: '28px',
          }}>
            <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px'}}>
              <span style={{fontSize: '20px'}}>👥</span>
              <h3 style={{fontSize: '18px', fontWeight: '700', color: '#e6eef6', margin: 0}}>Runner-Up Squad</h3>
              <span style={{marginLeft: 'auto', fontSize: '12px', color: '#98a6b3', background: 'rgba(192,192,192,0.1)', padding: '4px 10px', borderRadius: '12px'}}>{(runnerUp.players || []).length} players</span>
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
              gap: '12px',
            }}>
              {(runnerUp.players || []).map((p, i) => (
                <PlayerCard key={`${p.name}-${i}`} player={p} />
              ))}
            </div>
          </div>
        )}

        {/* Final Standings Leaderboard */}
        <div style={{
          background: 'rgba(13, 27, 42, 0.75)',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: '16px',
          padding: '24px',
          backdropFilter: 'blur(12px)',
          marginBottom: '28px',
        }}>
          <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px'}}>
            <span style={{fontSize: '20px'}}>📊</span>
            <h3 style={{fontSize: '18px', fontWeight: '700', color: '#e6eef6', margin: 0}}>Final Standings</h3>
          </div>
          <div style={{overflowX: 'auto'}}>
            <table style={{width: '100%', borderCollapse: 'collapse', fontSize: '13px'}}>
              <thead>
                <tr style={{borderBottom: '1px solid rgba(255,255,255,0.08)'}}>
                  <th style={{padding: '12px', textAlign: 'left', color: '#98a6b3', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Rank</th>
                  <th style={{padding: '12px', textAlign: 'left', color: '#98a6b3', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Team</th>
                  <th style={{padding: '12px', textAlign: 'center', color: '#98a6b3', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Points</th>
                  <th style={{padding: '12px', textAlign: 'center', color: '#98a6b3', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Players</th>
                  <th style={{padding: '12px', textAlign: 'right', color: '#98a6b3', fontWeight: '600', fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.5px'}}>Budget</th>
                </tr>
              </thead>
              <tbody>
                {topThree.map((team, idx) => {
                  const teamTheme = TEAM_THEMES[team.teamName] || DEFAULT_THEME;
                  const medals = ['🥇', '🥈', '🥉'];
                  return (
                    <tr key={idx} style={{
                      borderBottom: '1px solid rgba(255,255,255,0.04)',
                      background: idx === 0 ? 'rgba(245,197,24,0.08)' : idx === 1 ? 'rgba(192,192,192,0.08)' : 'rgba(205,127,50,0.08)',
                    }}>
                      <td style={{padding: '12px', color: teamTheme.primary, fontWeight: '700', fontSize: '14px'}}>{medals[idx]} #{idx + 1}</td>
                      <td style={{padding: '12px', color: '#e6eef6'}}>
                        <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                          <TeamLogo team={team} size={28} />
                          <span>{team.teamName}</span>
                        </div>
                      </td>
                      <td style={{padding: '12px', textAlign: 'center', color: teamTheme.primary, fontWeight: '700'}}>{team.totalPoints || team.points || 0}</td>
                      <td style={{padding: '12px', textAlign: 'center', color: '#98a6b3'}}>{(team.players || []).length}</td>
                      <td style={{padding: '12px', textAlign: 'right', color: '#3d7fff', fontWeight: '600'}}>₹{(team.budget || 0).toFixed(1)}Cr</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{display: 'flex', gap: '12px', justifyContent: 'center', marginBottom: '28px', flexWrap: 'wrap'}}>
          {onPlayAgain && (
            <button onClick={onPlayAgain} style={{
              padding: '12px 28px',
              background: winnerTheme.primary,
              color: '#071026',
              border: 'none',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }} onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = `0 8px 24px ${winnerTheme.glow}`;
            }} onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}>
              🎯 Play Again
            </button>
          )}
          <button onClick={() => window.print()} style={{
            padding: '12px 28px',
            background: 'rgba(13, 27, 42, 0.85)',
            color: '#e6eef6',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: '10px',
            fontSize: '14px',
            fontWeight: '700',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            backdropFilter: 'blur(10px)',
          }} onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.3)';
          }} onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
          }}>
            🖨️ Print Results
          </button>
        </div>
      </div>
    </div>
  );
}
