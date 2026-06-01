import { useEffect, useState } from 'react';
import { TEAM_THEMES, DEFAULT_THEME } from '../data/teamThemes';

// ── Pure helpers ──────────────────────────────────────────────────────────────

export function resolveViewer(myTeamIndex, teams, ranked) {
  if (!ranked || ranked.length === 0) return { viewerTeam: null, viewerRank: null };
  if (myTeamIndex === -1) return { viewerTeam: ranked[0], viewerRank: 1 };
  if (!teams || myTeamIndex < 0 || myTeamIndex >= teams.length) {
    return { viewerTeam: null, viewerRank: null };
  }
  const myTeamName = teams[myTeamIndex].teamName;
  const found = ranked.find(r => r.teamName === myTeamName);
  if (!found) return { viewerTeam: null, viewerRank: null };
  return { viewerTeam: found, viewerRank: found.rank };
}

const RANK_THEMES = {
  1: { primary: '#f5c518', gradient: 'linear-gradient(135deg,#1a3a00,#3d6b00,#f5c518)', badge: '🏆 VICTORY',    glow: 'rgba(245,197,24,0.4)'   },
  2: { primary: '#c0c0c0', gradient: 'linear-gradient(135deg,#1a1a2e,#2e2e4a,#c0c0c0)', badge: '🥈 Runner-Up',  glow: 'rgba(192,192,192,0.35)'  },
  3: { primary: '#cd7f32', gradient: 'linear-gradient(135deg,#1a0d00,#3d2000,#cd7f32)', badge: '🥉 Third Place', glow: 'rgba(205,127,50,0.35)'   },
};

export function getRankTheme(rank) {
  return RANK_THEMES[rank] || {
    primary: '#8899aa',
    gradient: 'linear-gradient(135deg,#071026,#0d1b2a)',
    badge: '📋 Results',
    glow: 'rgba(136,153,170,0.25)',
  };
}

const RANK_MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

// ── Sub-components ────────────────────────────────────────────────────────────

function ConfettiAnimation() {
  const COLORS = ['#f5c518', '#ff4444', '#44ff88', '#4488ff', '#ff88ff', '#ffaa00'];
  const particles = Array.from({ length: 40 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    delay: Math.random() * 3,
    color: COLORS[i % COLORS.length],
    size: 6 + Math.random() * 8,
    duration: 3 + Math.random() * 2,
  }));

  return (
    <div className="vs-confetti-container" aria-hidden="true" role="presentation">
      {particles.map(p => (
        <div
          key={p.id}
          className="vs-confetti-particle"
          style={{
            left: p.left + '%',
            animationDelay: p.delay + 's',
            animationDuration: p.duration + 's',
            background: p.color,
            width: p.size + 'px',
            height: p.size + 'px',
          }}
        />
      ))}
    </div>
  );
}

function Avatar({ avatarDataUrl, teamName, className, style, altText }) {
  const theme = TEAM_THEMES[teamName] || DEFAULT_THEME;
  if (avatarDataUrl) {
    return <img src={avatarDataUrl} className={className} style={style} alt={altText || teamName} />;
  }
  if (theme.logo) {
    return <img src={theme.logo} className={className} style={style} alt={teamName} />;
  }
  return (
    <div className={className + ' vs-avatar-empty'} style={style} aria-label={altText || teamName}>
      👤
    </div>
  );
}

function HeroPanel({ viewerTeam, viewerRank, rankTheme }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setTimeout(() => setMounted(true), 50); }, []);

  const teamTheme = TEAM_THEMES[viewerTeam.teamName] || DEFAULT_THEME;
  const budgetSpent = (100 - (viewerTeam.budget || 0)).toFixed(2) + 'Cr';
  const players = viewerTeam.players || [];

  const stats = [
    { label: 'Total Points',    value: viewerTeam.totalPoints || 0 },
    { label: 'Players Acquired', value: players.length },
    { label: 'Overseas',        value: viewerTeam.foreignCount || 0 },
    { label: 'Budget Spent',    value: budgetSpent },
    { label: 'Final Score',     value: viewerTeam.finalScore },
  ];

  return (
    <div
      className={'vs-hero' + (mounted ? ' vs-hero-mounted' : '')}
      style={{ background: rankTheme.gradient, boxShadow: `0 12px 48px ${rankTheme.glow}` }}
    >
      {teamTheme.logo && (
        <img src={teamTheme.logo} className="vs-watermark" alt="" aria-hidden="true" />
      )}

      <div className="vs-hero-content">
        {viewerRank === 1 && (
          <div className="vs-crown" aria-hidden="true">👑</div>
        )}

        <div
          className="vs-rank-badge"
          style={{ background: rankTheme.primary + '22', color: rankTheme.primary, border: `1px solid ${rankTheme.primary}55` }}
          aria-label={`Rank ${viewerRank} - ${rankTheme.badge}`}
        >
          {rankTheme.badge}
        </div>

        <Avatar
          avatarDataUrl={viewerTeam.avatarDataUrl}
          teamName={viewerTeam.teamName}
          className="vs-winner-avatar"
          style={{ borderColor: rankTheme.primary, boxShadow: `0 0 40px ${rankTheme.glow}` }}
          altText={viewerTeam.friendName}
        />

        <h1 className="vs-winner-name">{viewerTeam.friendName}</h1>
        <div className="vs-winner-team" style={{ color: rankTheme.primary }}>{viewerTeam.teamName}</div>

        <div className="vs-stats-grid">
          {stats.map(s => (
            <div key={s.label} className="vs-stat-card">
              <div className="vs-stat-value" style={{ color: rankTheme.primary }}>{s.value}</div>
              <div className="vs-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ScoreBar({ label, value, max, color }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'rgba(255,255,255,0.6)', marginBottom: 3 }}>
        <span>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{value}</span>
      </div>
      <div style={{ height: 5, borderRadius: 4, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
        <div className="vs-score-bar-fill" style={{ width: pct + '%', background: color }} />
      </div>
    </div>
  );
}

function RankingsTable({ ranked, myTeamIndex, teams, rankTheme, isSolo }) {
  const [expandedIdx, setExpandedIdx] = useState(null);

  const maxScore  = Math.max(...ranked.map(t => t.finalScore  || 0), 1);
  const maxPoints = Math.max(...ranked.map(t => t.totalPoints || 0), 1);

  const isViewerRow = (team) => {
    if (isSolo) return false;
    if (!teams || myTeamIndex < 0 || myTeamIndex >= teams.length) return false;
    return team.teamName === teams[myTeamIndex].teamName;
  };

  return (
    <div className="vs-rankings">
      <div className="vs-section-title">Final Standings</div>
      {ranked.map((team, i) => {
        const theme = TEAM_THEMES[team.teamName] || DEFAULT_THEME;
        const isMe = isViewerRow(team);
        const isExpanded = expandedIdx === i;
        const medal = RANK_MEDALS[team.rank];
        const badgeLabel = medal || ('#' + team.rank);

        return (
          <div
            key={i}
            className="vs-rank-card"
            style={{
              border: `1px solid ${isMe ? rankTheme.primary + '88' : theme.primary + '33'}`,
              background: isMe ? rankTheme.primary + '11' : 'rgba(13,27,42,0.85)',
              boxShadow: isMe ? `0 0 24px ${rankTheme.glow}` : 'none',
              animationDelay: (i * 80) + 'ms',
            }}
          >
            {/* Rank row */}
            <div className="vs-rank-row" onClick={() => setExpandedIdx(isExpanded ? null : i)}>
              <div
                className="vs-rank-medal"
                style={{
                  background: team.rank <= 3 ? theme.primary + '22' : 'rgba(255,255,255,0.06)',
                  color: team.rank <= 3 ? theme.primary : 'var(--muted)',
                  border: `1px solid ${team.rank <= 3 ? theme.primary + '55' : 'var(--card-border)'}`,
                }}
              >
                {badgeLabel}
              </div>

              <Avatar
                avatarDataUrl={team.avatarDataUrl}
                teamName={team.teamName}
                className="vs-rank-avatar"
                style={{ borderColor: theme.primary }}
                altText={team.friendName}
              />

              <div className="vs-rank-info">
                <div className="vs-rank-name">
                  {team.friendName}
                  {isMe && (
                    <span className="vs-you-badge" style={{ background: rankTheme.primary + '33', color: rankTheme.primary }}>
                      YOU
                    </span>
                  )}
                </div>
                <div className="vs-rank-team" style={{ color: theme.primary }}>{team.teamName}</div>
              </div>

              <div className="vs-rank-score">
                <div style={{ fontSize: 22, fontWeight: 800, color: theme.primary }}>{team.finalScore}</div>
                <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>Score</div>
              </div>

              <button
                className="vs-expand-btn"
                aria-expanded={isExpanded ? 'true' : 'false'}
                aria-label={isExpanded ? 'Collapse squad' : 'Expand squad'}
                onClick={e => { e.stopPropagation(); setExpandedIdx(isExpanded ? null : i); }}
              >
                {isExpanded ? '▲' : '▼'}
              </button>
            </div>

            {/* Score bars */}
            <div className="vs-score-bars">
              <ScoreBar label="Player Points" value={team.totalPoints || 0} max={maxPoints} color={theme.primary} />
              <ScoreBar label="Final Score"   value={team.finalScore  || 0} max={maxScore}  color={theme.primary} />
            </div>

            {/* Expanded squad */}
            {isExpanded && (
              <div className="vs-squad-expand">
                <div className="vs-squad-title" style={{ color: theme.primary }}>Squad</div>
                {['Batsman', 'Bowler', 'All-Rounder', 'Wicket Keeper', 'Spinner'].map(cat => {
                  const catPlayers = (team.players || []).filter(p =>
                    p.category?.toLowerCase().includes(cat.toLowerCase().split(' ')[0])
                  );
                  if (catPlayers.length === 0) return null;
                  return (
                    <div key={cat} className="vs-squad-cat">
                      <div className="vs-squad-cat-label">{cat}s</div>
                      <div className="vs-squad-players">
                        {catPlayers.map((p, j) => (
                          <span key={j} className="vs-player-chip" style={{ borderColor: theme.primary + '44' }}>
                            {p.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ScoringLegend() {
  const items = [
    { icon: '⭐', label: 'Player Points',     desc: 'Sum of all acquired players\' ratings' },
    { icon: '🌍', label: 'Overseas Bonus',    desc: '+2 pts per overseas player (max 8)' },
    { icon: '👥', label: 'Full Squad Bonus',  desc: '+10 pts for squads with 18+ players' },
    { icon: '💰', label: 'Budget Efficiency', desc: '+0.1 pts per crore spent on players' },
  ];
  return (
    <div className="vs-legend card">
      <div className="card-header">
        <span className="icon">📊</span>
        <h2>How Scores Are Calculated</h2>
      </div>
      <div className="vs-legend-grid">
        {items.map(s => (
          <div key={s.label} className="vs-legend-item">
            <span style={{ fontSize: 20 }} aria-hidden="true">{s.icon}</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>{s.label}</div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>{s.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function VictoryScreen({ ranked, teams, myTeamIndex, onPlayAgain }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { setTimeout(() => setVisible(true), 50); }, []);

  const { viewerTeam, viewerRank } = resolveViewer(myTeamIndex, teams, ranked);

  // Fallback
  if (!viewerTeam) {
    return (
      <div className="vs-root" style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.5s ease' }}>
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📋</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text)' }}>Results unavailable</div>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 8 }}>No ranking data found for this session.</div>
          {onPlayAgain && (
            <button className="btn btn-primary btn-lg" style={{ marginTop: 24 }} onClick={onPlayAgain}>
              🔄 Play Again
            </button>
          )}
        </div>
      </div>
    );
  }

  const rankTheme = getRankTheme(viewerRank);
  const isSolo = myTeamIndex === -1;

  return (
    <div className="vs-root" style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.5s ease' }}>
      {viewerRank === 1 && <ConfettiAnimation />}

      <HeroPanel viewerTeam={viewerTeam} viewerRank={viewerRank} rankTheme={rankTheme} />

      <RankingsTable
        ranked={ranked}
        myTeamIndex={myTeamIndex}
        teams={teams}
        rankTheme={rankTheme}
        isSolo={isSolo}
      />

      <ScoringLegend />

      <div style={{ textAlign: 'center', padding: '8px 0 24px' }}>
        <button
          className="vs-play-again"
          style={{ background: rankTheme.gradient, boxShadow: `0 4px 20px ${rankTheme.glow}`, color: '#fff' }}
          onClick={onPlayAgain}
        >
          🔄 Play Again
        </button>
      </div>
    </div>
  );
}
