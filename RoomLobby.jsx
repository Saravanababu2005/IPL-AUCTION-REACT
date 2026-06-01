import { useState } from 'react';

export default function RoomLobby({ socket, notify, onSetMyName, onBack, savedName }) {
  const [roomInput, setRoomInput] = useState('');

  // Always use the saved profile name — no re-entry
  const name = savedName || '';

  function tryEmit(event, data) {
    if (socket.isConnected()) {
      socket.emit(event, data);
      return;
    }
    notify('Connecting...', 'info');
    socket.connect();
    let tries = 0;
    const t = setInterval(() => {
      tries++;
      if (socket.isConnected()) { clearInterval(t); socket.emit(event, data); }
      else if (tries >= 15) { clearInterval(t); notify('Cannot connect to server. Make sure the backend is running on port 4000.', 'error'); }
    }, 300);
  }

  function handleCreate() {
    if (!name) { notify('Set your name in the dashboard first', 'error'); onBack?.(); return; }
    onSetMyName(name);
    tryEmit('createRoom', { name });
  }

  function handleJoin() {
    if (!name) { notify('Set your name in the dashboard first', 'error'); onBack?.(); return; }
    if (!roomInput.trim()) { notify('Enter room code', 'error'); return; }
    onSetMyName(name);
    tryEmit('joinRoom', { roomId: roomInput.trim(), userData: { name } });
  }

  return (
    <div>
      <div className="page-header">
        <h1>🏏 Multiplayer</h1>
        <p>Create a room or join a friend's room</p>
        {onBack && (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={onBack}>
            ← Back to Dashboard
          </button>
        )}
      </div>

      {/* Playing as — shows saved name, no input needed */}
      <div className="card" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px' }}>
        <span style={{ fontSize: 24 }}>👤</span>
        <div>
          <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>Playing as</div>
          <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{name || 'Unknown'}</div>
        </div>
        <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={onBack}>
          Change Name
        </button>
      </div>

      <div className="lobby-grid">
        {/* Create Room */}
        <div className="lobby-card create">
          <div className="card-header" style={{ borderBottomColor: 'rgba(245,197,24,0.2)' }}>
            <span className="icon">🏟️</span>
            <h2>Create Room</h2>
            <span className="badge" style={{ background: 'rgba(245,197,24,0.15)', color: '#f5c518' }}>HOST</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.8, marginBottom: 14, padding: '10px 14px', background: 'rgba(245,197,24,0.05)', border: '1px solid rgba(245,197,24,0.15)', borderRadius: 8 }}>
            Create a room and share the code with friends.<br />
            Each player picks their own IPL team.<br />
            Host starts the auction when everyone is ready.
          </div>
          <button className="btn btn-yellow btn-full btn-lg" onClick={handleCreate}>
            🎯 Create Room
          </button>
        </div>

        {/* Join Room */}
        <div className="lobby-card join">
          <div className="card-header" style={{ borderBottomColor: 'rgba(61,127,255,0.2)' }}>
            <span className="icon">🤝</span>
            <h2>Join Room</h2>
            <span className="badge" style={{ background: 'rgba(61,127,255,0.15)', color: '#3d7fff' }}>GUEST</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.8, marginBottom: 14, padding: '10px 14px', background: 'rgba(61,127,255,0.05)', border: '1px solid rgba(61,127,255,0.15)', borderRadius: 8 }}>
            Enter the room code from your friend.<br />
            Pick your own IPL team independently.<br />
            Bid only for your own team during auction.
          </div>
          <input
            className="input"
            type="text"
            placeholder="Room Code (e.g. ABC123)"
            maxLength={8}
            value={roomInput}
            onChange={e => setRoomInput(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            style={{ letterSpacing: 6, fontSize: 22, textAlign: 'center', fontFamily: 'Courier New,monospace', fontWeight: 800, marginBottom: 12 }}
          />
          <button className="btn btn-blue btn-full btn-lg" onClick={handleJoin}>
            🚀 Join Room
          </button>
        </div>
      </div>
    </div>
  );
}
