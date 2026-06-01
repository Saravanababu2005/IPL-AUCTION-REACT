import { useState, useCallback, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import LoginPage     from './components/LoginPage';
import Dashboard     from './components/Dashboard';
import RoomLobby     from './components/RoomLobby';
import MyTeamSetup   from './components/MyTeamSetup';
import AuctionLobby  from './components/AuctionLobby';
import AuctionArea   from './components/AuctionArea';
import AuctionResult from './components/AuctionResult';
import VictoryScreen from './components/VictoryScreen';
import Notification, { useNotification } from './components/Notification';
import { useSocket }      from './hooks/useSocket';
import { loadSavedTheme } from './data/teamThemes';
import { getAuth as getLocalAuth, setAuth, clearAuth } from './auth';
import { onAuthChange, logout as firebaseLogout } from './firebase';
import './App.css';

loadSavedTheme();

/* ── Protected Route ── */
function ProtectedRoute({ user, children }) {
  return user ? children : <Navigate to="/" replace />;
}

/* ── Main App ── */
export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [firebaseUser, setFirebaseUser] = useState(undefined);
  const [teams, setTeams]               = useState([]);
  const [roomCode, setRoomCode]         = useState('');
  const [isMultiplayer, setIsMultiplayer] = useState(false);
  const [isRoomHost, setIsRoomHost]     = useState(false);
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [roomPlayers, setRoomPlayers]   = useState([]);
  const [myTeamIndex, setMyTeamIndex]   = useState(-1);
  const [mySocketId, setMySocketId]     = useState('');
  const [ranked, setRanked]             = useState([]);
  const [myName, setMyName]             = useState(() => getLocalAuth()?.name || '');

  const syncName = useCallback(() => setMyName(getLocalAuth()?.name || ''), []);
  const { notifications, notify } = useNotification();

  /* ── Firebase auth listener ── */
  useEffect(() => {
    const unsub = onAuthChange((user) => {
      setFirebaseUser(user);
      if (user) {
        const name = user.displayName || user.email?.split('@')[0] || 'Player';
        setMyName(name);
        setAuth({ name, email: user.email || '', uid: user.uid });
        loadSavedTheme();
        if (window.location.pathname === '/') navigate('/dashboard', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    });
    return unsub;
  }, []);

  /* ── Socket ── */
  const socket = useSocket({
    onConnect:    () => { setMySocketId(socket.socketRef.current?.id || ''); notify('Connected ✅', 'success'); },
    onDisconnect: () => notify('Disconnected', 'error'),
    onError:      () => notify('Connection failed — retrying...', 'error'),

    onRoomCreated: (data) => {
      const roomId = typeof data === 'string' ? data : data?.roomId;
      if (!roomId) return;
      setRoomCode(roomId); setCurrentRoomId(roomId);
      setIsRoomHost(true); setIsMultiplayer(true); setRoomPlayers([]);
      notify(`Room ${roomId} created!`, 'success');
      navigate('/team-setup');
    },

    onJoinedRoom: (data) => {
      setCurrentRoomId(data.roomId); setIsRoomHost(false); setIsMultiplayer(true);
      setRoomPlayers(data.players || []);
      notify(`Joined Room ${data.roomId}`, 'success');
      navigate('/team-setup');
    },

    onPlayerJoined: (data) => {
      setRoomPlayers(prev => [...prev.filter(p => p.socketId !== data.player.socketId), data.player]);
      notify(`${data.player.name} joined`, 'info');
    },

    onPlayerLeft: (data) => { setRoomPlayers(data.players || []); notify('A player left', 'info'); },
    onJoinError:  (err)  => notify(`Error: ${err}`, 'error'),
    onTeamSelectionUpdated: (data) => setRoomPlayers(data.players || []),

    onAuctionStarted: (data) => {
      if (!data.teams) return;
      setTeams(data.teams);
      const myId = socket.socketRef.current?.id;
      setMyTeamIndex(data.teams.findIndex(t => t.socketId === myId));
      navigate('/auction');
      notify('Auction Started! 🏏', 'success');
    },

    // Navigate to premium /result page after auction ends
    onAuctionComplete: (data) => {
      if (data.ranked) setRanked(data.ranked);
      if (data.teams)  setTeams(data.teams);
      navigate('/auction-result');
      notify('Auction complete! 🏆', 'success');
    },

    onHostChanged: ({ newHostId }) => {
      if (newHostId === socket.socketRef.current?.id) {
        setIsRoomHost(true);
        notify('You are now the host 👑', 'info');
      }
    },
  });

  useEffect(() => { socket.connect(); }, []);

  useEffect(() => {
    const s = socket.socketRef?.current;
    if (!s) return;
    const onConnect = () => setMySocketId(s.id);
    s.on('connect', onConnect);
    return () => s.off('connect', onConnect);
  }, [socket.socketRef?.current]);

  /* ── Auth handlers ── */
  const handleLogin = useCallback((userInfo) => {
    setAuth({ name: userInfo.name, email: userInfo.email || '', uid: userInfo.uid || '' });
    setMyName(userInfo.name);
  }, []);

  const handleGuest = useCallback(() => {
    const name = 'Guest_' + Math.floor(Math.random() * 9000 + 1000);
    setAuth({ name }); setMyName(name);
    setFirebaseUser({ displayName: name, email: null, uid: 'guest_' + Date.now() });
    navigate('/dashboard', { replace: true });
  }, []);

  const handleLogout = useCallback(async () => {
    await firebaseLogout(); clearAuth(); setMyName('');
    setTeams([]); setRoomCode(''); setRanked([]);
    setIsMultiplayer(false); setIsRoomHost(false);
    setCurrentRoomId(null); setRoomPlayers([]);
    navigate('/', { replace: true });
  }, []);

  /* ── Game handlers ── */
  const handleMyTeamConfirmed = useCallback((teamNameOrTeams, avatarDataUrl) => {
    if (isMultiplayer) {
      if (!socket.isConnected()) { notify('Not connected', 'error'); return; }
      const myId = socket.socketRef.current?.id;
      setRoomPlayers(prev => {
        const exists = prev.find(p => p.socketId === myId);
        const updated = { socketId: myId, name: myName, isHost: isRoomHost, teamName: teamNameOrTeams, avatarDataUrl };
        return exists ? prev.map(p => p.socketId === myId ? updated : p) : [...prev, updated];
      });
      socket.emit('selectMyTeam', { roomId: currentRoomId, teamName: teamNameOrTeams, avatarDataUrl });
      navigate('/auction-lobby');
    } else {
      const soloTeams = Array.isArray(teamNameOrTeams) ? teamNameOrTeams : [{
        teamName: teamNameOrTeams, friendName: myName || 'You', socketId: null,
        avatarDataUrl, budget: 100, players: [], foreignCount: 0, totalPoints: 0, rtmCount: 1,
      }];
      setTeams(soloTeams); setMyTeamIndex(-1);
      navigate('/auction');
    }
  }, [isMultiplayer, currentRoomId, myName, isRoomHost]);

  const handleStartAuction = useCallback(() => {
    socket.emit('startAuction', { roomId: currentRoomId });
  }, [currentRoomId]);

  const handleReset = useCallback(() => {
    setTeams([]); setRoomCode(''); setRanked([]);
    setIsMultiplayer(false); setIsRoomHost(false);
    setCurrentRoomId(null); setRoomPlayers([]);
    setMyTeamIndex(-1);
    navigate('/dashboard', { replace: true });
  }, []);

  // Solo auction ends → go to premium result page
  const handleSoloAuctionEnd = useCallback((rankedTeams, finalTeams) => {
    setRanked(rankedTeams);
    setTeams(finalTeams);
    navigate('/result');
  }, []);

  const handleDashSolo = useCallback((playerName) => {
    setMyName(playerName || myName);
    setIsMultiplayer(false); setIsRoomHost(false);
    navigate('/team-setup');
  }, [myName]);

  const handleDashMulti = useCallback((playerName) => {
    setMyName(playerName || myName);
    navigate(currentRoomId ? '/auction-lobby' : '/lobby');
  }, [currentRoomId, myName]);

  /* ── Loading spinner ── */
  if (firebaseUser === undefined) {
    return (
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#071026' }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontSize:48, marginBottom:16 }}>🏏</div>
          <div style={{ color:'#98a6b3', fontSize:14 }}>Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <Notification notifications={notifications} />

      <Routes>
        {/* ── PUBLIC ── */}
        <Route path="/" element={
          firebaseUser
            ? <Navigate to="/dashboard" replace />
            : <LoginPage onLogin={handleLogin} onGuest={handleGuest} />
        } />

        {/* ── DASHBOARD ── */}
        <Route path="/dashboard" element={
          <ProtectedRoute user={firebaseUser}>
            <div className="wrap">
              <Dashboard
                onSolo={handleDashSolo}
                onMultiplayer={handleDashMulti}
                hasActiveRoom={!!currentRoomId}
                roomCode={roomCode}
                onProfileSaved={syncName}
                onLogout={handleLogout}
              />
            </div>
          </ProtectedRoute>
        } />

        {/* ── LOBBY ── */}
        <Route path="/lobby" element={
          <ProtectedRoute user={firebaseUser}>
            <div className="wrap">
              <RoomLobby
                socket={socket} notify={notify}
                onSetMyName={setMyName}
                onBack={() => navigate('/dashboard')}
                savedName={myName}
              />
            </div>
          </ProtectedRoute>
        } />

        {/* ── TEAM SETUP ── */}
        <Route path="/team-setup" element={
          <ProtectedRoute user={firebaseUser}>
            <div className="wrap">
              <MyTeamSetup
                onConfirm={handleMyTeamConfirmed}
                notify={notify}
                isMultiplayer={isMultiplayer}
                roomCode={roomCode}
                roomPlayers={roomPlayers}
                mySocketId={mySocketId || socket.socketRef.current?.id}
              />
            </div>
          </ProtectedRoute>
        } />

        {/* ── AUCTION LOBBY ── */}
        <Route path="/auction-lobby" element={
          <ProtectedRoute user={firebaseUser}>
            <div className="wrap">
              <AuctionLobby
                roomCode={roomCode}
                roomPlayers={roomPlayers}
                isRoomHost={isRoomHost}
                onStartAuction={handleStartAuction}
                notify={notify}
                socket={socket}
                currentRoomId={currentRoomId}
              />
            </div>
          </ProtectedRoute>
        } />

        {/* ── LIVE AUCTION ── */}
        <Route path="/auction" element={
          <ProtectedRoute user={firebaseUser}>
            <div className="wrap">
              <AuctionArea
                teams={teams}
                onReset={handleReset}
                notify={notify}
                socket={socket}
                isMultiplayer={isMultiplayer}
                currentRoomId={currentRoomId}
                myTeamIndex={myTeamIndex}
                onAuctionEnd={handleSoloAuctionEnd}
              />
            </div>
          </ProtectedRoute>
        } />

        {/* ── PREMIUM FINAL RESULT (new) ── */}
        <Route path="/result" element={<Navigate to="/auction-result" replace />} />
        <Route path="/auction-result" element={
          <ProtectedRoute user={firebaseUser}>
            <AuctionResult
              ranked={ranked}
              teams={teams}
              onPlayAgain={handleReset}
            />
          </ProtectedRoute>
        } />

        {/* ── PERSONALIZED VICTORY (per-player rank screen) ── */}
        <Route path="/victory" element={
          <ProtectedRoute user={firebaseUser}>
            <div className="wrap">
              <VictoryScreen
                ranked={ranked}
                teams={teams}
                myTeamIndex={myTeamIndex}
                onPlayAgain={handleReset}
              />
            </div>
          </ProtectedRoute>
        } />

        {/* ── CATCH-ALL ── */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
