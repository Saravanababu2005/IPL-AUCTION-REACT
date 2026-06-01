import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

const SERVER_URL =
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:4000'
    : `http://${window.location.hostname}:4000`; // same host, different port — works on LAN

export function useSocket(handlers) {
  const socketRef    = useRef(null);
  const handlersRef  = useRef(handlers);
  handlersRef.current = handlers; // always latest

  const connect = useCallback(() => {
    // If already connected, skip
    if (socketRef.current?.connected) return;

    // If socket exists but disconnected, try to reconnect it first
    if (socketRef.current) {
      socketRef.current.connect();
      return;
    }

    // Create fresh socket
    const s = io(SERVER_URL, {
      transports: ['websocket', 'polling'],
      upgrade: true,
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
      timeout: 10000,
    });
    socketRef.current = s;

    let errorShown = false;

    s.on('connect', () => {
      errorShown = false;
      handlersRef.current.onConnect?.();
    });

    s.on('disconnect', (r) => {
      handlersRef.current.onDisconnect?.(r);
    });

    s.on('connect_error', (e) => {
      if (!errorShown) {
        errorShown = true;
        handlersRef.current.onError?.(e);
      }
    });

    s.on('reconnect', () => {
      errorShown = false;
      handlersRef.current.onConnect?.();
    });

    // Room events
    s.on('roomCreated',    (d) => handlersRef.current.onRoomCreated?.(d));
    s.on('joinedRoom',     (d) => handlersRef.current.onJoinedRoom?.(d));
    s.on('playerJoined',   (d) => handlersRef.current.onPlayerJoined?.(d));
    s.on('playerLeft',     (d) => handlersRef.current.onPlayerLeft?.(d));
    s.on('joinError',      (d) => handlersRef.current.onJoinError?.(d));
    s.on('hostChanged',    (d) => handlersRef.current.onHostChanged?.(d));

    // Auction setup
    s.on('configUpdated',          (d) => handlersRef.current.onConfigUpdated?.(d));
    s.on('teamSelected',           (d) => handlersRef.current.onTeamSelected?.(d));
    s.on('teamSelectionUpdated',   (d) => handlersRef.current.onTeamSelectionUpdated?.(d));
    // Auction complete
    s.on('auctionComplete',   (d) => handlersRef.current.onAuctionComplete?.(d));
    s.on('auctionStarted',    (d) => handlersRef.current.onAuctionStarted?.(d));

    // Auction gameplay
    s.on('bidPlaced',       (d) => handlersRef.current.onBidPlaced?.(d));
    s.on('nextPlayer',      (d) => handlersRef.current.onNextPlayer?.(d));
    s.on('playerSold',      (d) => handlersRef.current.onPlayerAssigned?.(d));
    s.on('rtmUsed',         (d) => handlersRef.current.onRtmUsed?.(d));
    s.on('reAuctionPlayer', (d) => handlersRef.current.onReAuctionPlayer?.(d));
  }, []);

  const emit = useCallback((event, data) => {
    if (!socketRef.current?.connected) {
      console.warn(`Socket not connected — cannot emit: ${event}`);
      return;
    }
    socketRef.current.emit(event, data);
  }, []);

  const isConnected = useCallback(() => socketRef.current?.connected ?? false, []);

  useEffect(() => {
    return () => {
      socketRef.current?.removeAllListeners();
      socketRef.current?.disconnect();
      socketRef.current = null;
    };
  }, []);

  return { connect, emit, isConnected, socketRef };
}
