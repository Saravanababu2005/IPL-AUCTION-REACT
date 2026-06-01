require('dotenv').config();
const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const cors    = require('cors');

const app    = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET','POST'], credentials: false },
  transports: ['websocket','polling'],
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.use(cors({ origin: '*' }));
app.use(express.json());
app.get('/health', (_req, res) => res.json({ status:'ok', rooms: roomStore.size }));

// ── Room store ──
// roomId → {
//   hostId, auctionStarted,
//   selectedTeams: Map<socketId, teamName>,
//   auction: { teams, playerIndex, currentPrice, highestBidderIdx, timerInterval, locked }
// }
const roomStore = new Map();
const NO_BID_SECONDS = 15;

function generateRoomId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = '';
  for (let i = 0; i < 6; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return io.sockets.adapter.rooms.has(id) ? generateRoomId() : id;
}

function getRoomPlayers(roomId) {
  const room = io.sockets.adapter.rooms.get(roomId);
  const meta = roomStore.get(roomId);
  if (!room) return [];
  const list = [];
  for (const sid of room) {
    const s = io.sockets.sockets.get(sid);
    if (s?.data.userData) {
      list.push({
        socketId: sid,
        name: s.data.userData.name,
        isHost: sid === meta?.hostId,
        teamName: meta?.selectedTeams?.get(sid) || '',
        avatarDataUrl: s.data.userData.avatarDataUrl || '',
      });
    }
  }
  return list;
}

function fmt(n) { return +n.toFixed(2); }

// ── Server-side auction timer ──
function startAuctionTimer(roomId) {
  const meta = roomStore.get(roomId);
  if (!meta?.auction) return;
  const a = meta.auction;

  // Clear any existing timer
  if (a.timerInterval) { clearInterval(a.timerInterval); a.timerInterval = null; }

  a.countdown = NO_BID_SECONDS;
  io.to(roomId).emit('timerSync', { countdown: a.countdown });

  a.timerInterval = setInterval(() => {
    if (!roomStore.has(roomId)) { clearInterval(a.timerInterval); return; }
    a.countdown -= 1;
    io.to(roomId).emit('timerSync', { countdown: a.countdown });

    if (a.countdown <= 0) {
      clearInterval(a.timerInterval);
      a.timerInterval = null;
      assignCurrentPlayer(roomId);
    }
  }, 1000);
}

function resetAuctionTimer(roomId) {
  const meta = roomStore.get(roomId);
  if (!meta?.auction) return;
  meta.auction.countdown = NO_BID_SECONDS;
  startAuctionTimer(roomId);
}

// ── Server assigns player — single source of truth ──
function assignCurrentPlayer(roomId, forceSkip = false) {
  const meta = roomStore.get(roomId);
  if (!meta?.auction) return;
  const a = meta.auction;

  // Lock to prevent double-assignment
  if (a.locked) return;
  a.locked = true;

  if (a.timerInterval) { clearInterval(a.timerInterval); a.timerInterval = null; }

  const playerIdx = a.playerIndex;
  const p = a.playerList[playerIdx];
  if (!p) { a.locked = false; return; }

  const skipped = forceSkip || a.highestBidderIdx === -1;
  let winningTeamIndex = -1;

  if (!skipped && a.highestBidderIdx >= 0) {
    const team = a.teams[a.highestBidderIdx];
    const ok = team.budget >= a.currentPrice
      && !(p.foreign && team.foreignCount >= 8)
      && team.players.length < 25;

    if (ok) {
      // Mutate server-side team state
      a.teams[a.highestBidderIdx] = {
        ...team,
        players: [...team.players, p],
        budget: fmt(team.budget - a.currentPrice),
        totalPoints: (team.totalPoints || 0) + (p.points || 0),
        foreignCount: team.foreignCount + (p.foreign ? 1 : 0),
      };
      winningTeamIndex = a.highestBidderIdx;
    }
  }

  const result = {
    player: p,
    winningTeamIndex,
    price: a.currentPrice,
    skipped: skipped || winningTeamIndex === -1,
    teams: a.teams, // send full updated teams to all clients
    playerIndex: playerIdx,
  };

  // Broadcast authoritative result to ALL clients
  io.to(roomId).emit('playerResult', result);
  console.log(`🏏 [${roomId}] ${p.name} → ${winningTeamIndex >= 0 ? a.teams[winningTeamIndex].teamName : 'UNSOLD'} Rs.${a.currentPrice}Cr`);

  // Advance to next player after 3s
  setTimeout(() => {
    const m = roomStore.get(roomId);
    if (!m?.auction) return;
    const nextIdx = playerIdx + 1;
    m.auction.playerIndex = nextIdx;
    m.auction.highestBidderIdx = -1;
    m.auction.currentPrice = 0;
    m.auction.locked = false;

    if (nextIdx >= m.auction.playerList.length) {
      // ── Compute final scores server-side ──
      const finalTeams = m.auction.teams.map(t => {
        const playerPoints  = t.totalPoints || 0;
        const budgetSpent   = 100 - t.budget;
        const overseasBonus = Math.min(t.foreignCount, 8) * 2;
        const squadBonus    = t.players.length >= 18 ? 10 : 0;
        const finalScore    = playerPoints + overseasBonus + squadBonus + Math.round(budgetSpent * 0.1);
        return { ...t, finalScore };
      });

      // Sort by finalScore descending
      const ranked = [...finalTeams].sort((a, b) => b.finalScore - a.finalScore);
      ranked.forEach((t, i) => { t.rank = i + 1; });

      // Sync ranks back to finalTeams array order
      finalTeams.forEach(t => {
        const r = ranked.find(r => r.teamName === t.teamName);
        t.rank = r?.rank || 0;
        t.finalScore = r?.finalScore || 0;
      });

      io.to(roomId).emit('auctionComplete', { teams: finalTeams, ranked });
      m.auctionStarted = false;
      console.log(`🏆 [${roomId}] Auction complete. Winner: ${ranked[0]?.teamName}`);
    } else {
      const nextPlayer = m.auction.playerList[nextIdx];
      m.auction.currentPrice = nextPlayer.basePrice;
      io.to(roomId).emit('nextAuctionPlayer', { playerIndex: nextIdx, basePrice: nextPlayer.basePrice });
      startAuctionTimer(roomId);
    }
  }, 3000);
}

// ── Socket events ──
io.on('connection', (socket) => {
  console.log(`✅ Connected: ${socket.id}`);

  socket.on('createRoom', (userData) => {
    const roomId = generateRoomId();
    socket.join(roomId);
    socket.data.roomId   = roomId;
    socket.data.userData = userData;
    roomStore.set(roomId, { hostId: socket.id, auctionStarted: false, selectedTeams: new Map(), auction: null });
    socket.emit('roomCreated', { roomId });
    console.log(`🏠 Room ${roomId} created`);
  });

  socket.on('joinRoom', ({ roomId, userData }) => {
    if (!roomId) return socket.emit('joinError', 'Room ID required');
    const id   = roomId.toUpperCase().trim();
    const room = io.sockets.adapter.rooms.get(id);
    const meta = roomStore.get(id);
    if (!room || !meta)      return socket.emit('joinError', 'Room not found');
    if (meta.auctionStarted) return socket.emit('joinError', 'Auction already started');
    if (room.size >= 10)     return socket.emit('joinError', 'Room is full (max 10 players)');

    socket.join(id);
    socket.data.roomId   = id;
    socket.data.userData = userData;

    socket.emit('joinedRoom', { roomId: id, players: getRoomPlayers(id) });
    socket.to(id).emit('playerJoined', { player: { socketId: socket.id, name: userData.name, isHost: false, teamName: '' }, playerCount: room.size });
    console.log(`✅ ${socket.id} joined room ${id} (${room.size} players)`);
  });

  socket.on('selectMyTeam', ({ roomId, teamName, avatarDataUrl }) => {
    const meta = roomStore.get(roomId);
    if (!meta) return;
    meta.selectedTeams.set(socket.id, teamName);
    if (socket.data.userData) socket.data.userData.avatarDataUrl = avatarDataUrl || '';
    io.to(roomId).emit('teamSelectionUpdated', { players: getRoomPlayers(roomId) });
  });

  socket.on('startAuction', ({ roomId }) => {
    const meta = roomStore.get(roomId);
    if (!meta || meta.hostId !== socket.id) return socket.emit('error', 'Only host can start');
    const roomPlayers = getRoomPlayers(roomId);
    const missing = roomPlayers.filter(p => !p.teamName);
    if (missing.length > 0) return socket.emit('error', 'All players must select a team: ' + missing.map(p => p.name).join(', '));

    // Build teams
    const teams = roomPlayers.map(p => ({
      teamName: p.teamName, friendName: p.name, socketId: p.socketId,
      avatarDataUrl: p.avatarDataUrl || '',
      budget: 100, players: [], foreignCount: 0, totalPoints: 0, rtmCount: 1,
    }));

    // Load player list (require from data — server needs it too)
    const playerList = require('./playerList.json');

    meta.auctionStarted = true;
    meta.auction = {
      teams,
      playerList,
      playerIndex: 0,
      currentPrice: playerList[0].basePrice,
      highestBidderIdx: -1,
      timerInterval: null,
      countdown: NO_BID_SECONDS,
      locked: false,
    };

    io.to(roomId).emit('auctionStarted', { teams, playerIndex: 0, basePrice: playerList[0].basePrice });
    startAuctionTimer(roomId);
    console.log(`🏏 Auction started in room ${roomId} with ${teams.length} teams`);
  });

  // ── BID — server validates and broadcasts ──
  socket.on('placeBid', ({ roomId, bidAmount, teamIndex }) => {
    const meta = roomStore.get(roomId);
    if (!meta?.auction) return;
    const a = meta.auction;
    if (a.locked) return; // bidding locked — player being assigned

    const team = a.teams[teamIndex];
    const p = a.playerList[a.playerIndex];
    if (!team || !p) return;

    // Validate bid
    if (bidAmount <= a.currentPrice) return socket.emit('bidError', 'Bid must be higher than current price');
    if (team.budget < bidAmount) return socket.emit('bidError', 'Not enough budget');
    if (p.foreign && team.foreignCount >= 8) return socket.emit('bidError', 'Max overseas players reached');
    if (team.players.length >= 25) return socket.emit('bidError', 'Squad full');

    // Accept bid — update server state
    a.currentPrice = bidAmount;
    a.highestBidderIdx = teamIndex;

    // Broadcast to ALL clients
    io.to(roomId).emit('bidAccepted', {
      bidAmount,
      teamIndex,
      playerName: team.friendName,
      teamName: team.teamName,
      socketId: socket.id,
    });

    // Reset timer on new bid
    resetAuctionTimer(roomId);
    console.log(`💰 [${roomId}] Bid Rs.${bidAmount}Cr by ${team.friendName} (${team.teamName})`);
  });

  // ── DECLINE / SKIP — host only ──
  socket.on('declinePlayer', ({ roomId }) => {
    const meta = roomStore.get(roomId);
    if (!meta?.auction || meta.hostId !== socket.id) return;
    assignCurrentPlayer(roomId, true);
  });

  socket.on('disconnect', () => {
    console.log(`❌ Disconnected: ${socket.id}`);
    const roomId = socket.data.roomId;
    if (!roomId) return;
    const meta = roomStore.get(roomId);
    const room = io.sockets.adapter.rooms.get(roomId);
    const playerCount = room ? room.size : 0;
    if (playerCount === 0) {
      // Clean up timer
      if (meta?.auction?.timerInterval) clearInterval(meta.auction.timerInterval);
      roomStore.delete(roomId);
      return;
    }
    if (meta?.hostId === socket.id && room) {
      const [newHostId] = room;
      meta.hostId = newHostId;
      io.to(roomId).emit('hostChanged', { newHostId });
    }
    socket.to(roomId).emit('playerLeft', { playerId: socket.id, players: getRoomPlayers(roomId), playerCount });
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, '0.0.0.0', () => console.log(`🔥 Server on http://0.0.0.0:${PORT}`));
