import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import players from "../data/players";
import { TEAM_SHORT_NAMES, MAX_PLAYERS_PER_TEAM, MAX_FOREIGN_PER_TEAM, MIN_PLAYERS_PER_TEAM, MIN_FOREIGN_PER_TEAM, NO_BID_SECONDS, getBidIncrement } from "../data/teams";
import { TEAM_THEMES, DEFAULT_THEME, applyTheme } from "../data/teamThemes";

// ✅ Helper: Ensure team has logo from TEAM_THEMES
function enrichTeamWithLogo(team) {
  if (!team) return team;
  if (team.logo) return team; // Already has logo
  const theme = TEAM_THEMES[team.teamName] || DEFAULT_THEME;
  return { ...team, logo: theme.logo };
}

function fmt(n) { return +n.toFixed(2); }

function getBidOptions(price) {
  if (price < 1)  return [{ l:"+20L", a:fmt(price+0.2) },{ l:"+40L", a:fmt(price+0.4) },{ l:"+60L", a:fmt(price+0.6) },{ l:"+1Cr", a:fmt(price+1) }];
  if (price < 2)  return [{ l:"+25L", a:fmt(price+0.25) },{ l:"+50L", a:fmt(price+0.5) },{ l:"+75L", a:fmt(price+0.75) },{ l:"+1Cr", a:fmt(price+1) }];
  if (price < 5)  return [{ l:"+50L", a:fmt(price+0.5) },{ l:"+1Cr", a:fmt(price+1) },{ l:"+1.5Cr", a:fmt(price+1.5) },{ l:"+2Cr", a:fmt(price+2) }];
  if (price < 10) return [{ l:"+1Cr", a:fmt(price+1) },{ l:"+2Cr", a:fmt(price+2) },{ l:"+3Cr", a:fmt(price+3) },{ l:"+5Cr", a:fmt(price+5) }];
  return [{ l:"+2Cr", a:fmt(price+2) },{ l:"+5Cr", a:fmt(price+5) },{ l:"+10Cr", a:fmt(price+10) },{ l:"+20Cr", a:fmt(price+20) }];
}

export default function AuctionArea({ teams: initTeams, onReset, notify, socket, isMultiplayer, currentRoomId, myTeamIndex, onAuctionEnd }) {
  // In multiplayer: server is the source of truth for teams state
  // ✅ Enrich teams with logos on mount
  const [teams, setTeams]           = useState(() => 
    Array.isArray(initTeams) && initTeams.length > 0 
      ? initTeams.map(t => enrichTeamWithLogo(t))
      : []
  );
  const [pidx, setPidx]             = useState(0);
  const [price, setPrice]           = useState(0);
  const [bidderIdx, setBidderIdx]   = useState(-1);
  const [cd, setCd]                 = useState(NO_BID_SECONDS);
  const [cdLabel, setCdLabel]       = useState(NO_BID_SECONDS + "s");
  const [history, setHistory]       = useState([]);
  const [locked, setLocked]         = useState(false); // true while player being assigned
  const [ended, setEnded]           = useState(false);
  const [completionTriggered, setCompletionTriggered] = useState(false);
  const [unsold, setUnsold]         = useState([]);
  const [reAuction, setReAuction]   = useState(false);
  const [soldNames, setSoldNames]   = useState(new Set());
  const [cFilter, setCFilter]       = useState("All");
  const [rFilter, setRFilter]       = useState("All");
  const [showNext, setShowNext]     = useState(false);
  const [nPage, setNPage]           = useState(0);

  // Solo-only timer refs (multiplayer timer is server-driven)
  const timerRef = useRef(null);
  const cdRef    = useRef(NO_BID_SECONDS);
  const S = useRef({});
  S.current = { teams, pidx, price, bidderIdx, locked, unsold, reAuction };

  const navigate = useNavigate();
  const myTeam  = myTeamIndex >= 0 ? initTeams[myTeamIndex] : null;
  const myTheme = myTeam ? (TEAM_THEMES[myTeam.teamName] || DEFAULT_THEME) : DEFAULT_THEME;

  useEffect(() => { if (myTeam?.teamName) applyTheme(myTeam.teamName); }, [myTeam?.teamName]);

  const curPlayer = reAuction ? S.current.unsold[0] : players[pidx];
  const bidder    = bidderIdx >= 0 ? teams[bidderIdx] : null;
  const urgent    = cd <= 5 && cd > 0;

  // ── SOLO timer (only used when !isMultiplayer) ──
  function stopTimer() { if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; } }

  function startSoloTimer() {
    if (timerRef.current || isMultiplayer) return;
    timerRef.current = setInterval(() => {
      cdRef.current -= 1;
      const n = cdRef.current;
      setCd(n); setCdLabel(n + "s");
      if (n <= 0) { stopTimer(); const s = S.current; if (!s.locked) soloAssign(s.bidderIdx === -1); }
    }, 1000);
  }

  function resetSoloTimer() { stopTimer(); cdRef.current = NO_BID_SECONDS; setCd(NO_BID_SECONDS); setCdLabel(NO_BID_SECONDS + "s"); }

  useEffect(() => {
    if (isMultiplayer) return; // server drives timer in multiplayer
    const p = S.current.reAuction ? S.current.unsold[0] : players[pidx];
    if (!p) return;
    setPrice(p.basePrice); setBidderIdx(-1); resetSoloTimer(); startSoloTimer();
  }, [pidx, reAuction, isMultiplayer]);

  useEffect(() => () => stopTimer(), []);

  const auctionCompleted = (!reAuction && (pidx >= players.length || ended)) && !completionTriggered;

  useEffect(() => {
    if (!auctionCompleted) return;
    setCompletionTriggered(true);
    setEnded(true);
    stopTimer();
    notify("Auction complete!", "success");

    if (!isMultiplayer && onAuctionEnd) {
      const finalTeams = teams.map((t) => {
        const budgetSpent   = 100 - t.budget;
        const overseasBonus = Math.min(t.foreignCount, 8) * 2;
        const squadBonus    = t.players.length >= 18 ? 10 : 0;
        const finalScore    = (t.totalPoints || 0) + overseasBonus + squadBonus + Math.round(budgetSpent * 0.1);
        return { ...t, finalScore };
      });
      const ranked = [...finalTeams].sort((a, b) => b.finalScore - a.finalScore).map((t, i) => ({ ...t, rank: i + 1 }));
      onAuctionEnd(ranked, finalTeams);
    }

    setTimeout(() => {
      navigate("/auction-result");
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    }, 500);
  }, [auctionCompleted, completionTriggered, ended, isMultiplayer, navigate, notify, onAuctionEnd, reAuction, teams]);

  // ── Bid validation ──
  function canBid(tIdx, amt) {
    const t = S.current.teams[tIdx];
    const p = S.current.reAuction ? S.current.unsold[0] : players[S.current.pidx];
    if (!t || !p) return { ok:false, reason:"Invalid" };
    if (t.budget < amt) return { ok:false, reason:"Not enough budget (Rs."+t.budget+" Cr)" };
    if (p.foreign && t.foreignCount >= MAX_FOREIGN_PER_TEAM) return { ok:false, reason:"Max overseas reached" };
    if (t.players.length >= MAX_PLAYERS_PER_TEAM) return { ok:false, reason:"Squad full" };
    return { ok:true };
  }

  // ── MULTIPLAYER bid — send to server, server validates & broadcasts ──
  function bid(tIdx, amt) {
    if (S.current.locked) return;
    if (isMultiplayer) {
      // Just send to server — server decides if valid
      socket.emit("placeBid", { roomId: currentRoomId, bidAmount: amt, teamIndex: tIdx });
    } else {
      // Solo: validate locally
      const chk = canBid(tIdx, amt);
      if (!chk.ok) { notify(chk.reason, "error"); return; }
      setPrice(amt); setBidderIdx(tIdx);
      cdRef.current = NO_BID_SECONDS; setCd(NO_BID_SECONDS); setCdLabel(NO_BID_SECONDS + "s");
      startSoloTimer();
    }
  }

  // ── SOLO assign (only used in solo mode) ──
  function soloAssign(skipped) {
    const s = S.current;
    setLocked(true); setCdLabel(skipped ? "UNSOLD" : "SOLD!"); stopTimer();
    const p = s.reAuction ? s.unsold[0] : players[s.pidx];
    let newTeams = [...s.teams]; let actualSkip = skipped;
    if (s.bidderIdx !== -1 && !skipped) {
      const team = { ...newTeams[s.bidderIdx] };
      const ok = team.budget >= s.price && !(p.foreign && team.foreignCount >= MAX_FOREIGN_PER_TEAM) && team.players.length < MAX_PLAYERS_PER_TEAM;
      if (ok) {
        team.players = [...team.players, p]; team.budget = fmt(team.budget - s.price);
        team.totalPoints += p.points || 0; if (p.foreign) team.foreignCount++;
        newTeams[s.bidderIdx] = team;
        setHistory(prev => ["SOLD: "+p.name+" to "+team.teamName+" Rs."+s.price+"Cr", ...prev]);
        setSoldNames(prev => new Set([...prev, p.name]));
      } else { actualSkip = true; setHistory(prev => ["WARN: "+p.name+" could not assign", ...prev]); }
    }
    if (actualSkip || s.bidderIdx === -1) {
      setHistory(prev => ["UNSOLD: "+p.name, ...prev]);
      if (!s.reAuction) setUnsold(prev => [...prev, p]);
    }
    setTeams(newTeams);
    setTimeout(() => soloAdvance(s.pidx), 2500);
  }

  function soloAdvance(pIdx) {
    setLocked(false); setBidderIdx(-1);
    const s = S.current;
    if (s.reAuction) {
      setUnsold(prev => { const n = prev.slice(1); if (n.length === 0) setReAuction(false); return n; });
      return;
    }
    const next = pIdx + 1;
    setPidx(next);
  }

  function decline() {
    if (isMultiplayer) { socket.emit("declinePlayer", { roomId: currentRoomId }); }
    else { stopTimer(); soloAssign(true); }
  }

  function skip() {
    if (!curPlayer) return;
    setHistory(prev => ["SKIP: "+curPlayer.name, ...prev]);
    if (isMultiplayer) { socket.emit("declinePlayer", { roomId: currentRoomId }); return; }
    stopTimer(); setBidderIdx(-1);
    const s = S.current;
    if (s.reAuction) {
      setUnsold(prev => { const n = prev.slice(1); if (n.length === 0) setReAuction(false); return n; });
      return;
    }
    const next = pidx + 1; setPidx(next);
  }
  // ── MULTIPLAYER socket listeners — server is source of truth ──
  useEffect(() => {
    if (!socket || !isMultiplayer) return;
    const s = socket.socketRef?.current;
    if (!s) return;

    // Server accepted a bid — update ALL clients simultaneously
    const onBidAccepted = (d) => {
      setPrice(d.bidAmount);
      setBidderIdx(d.teamIndex);
      setCd(d.countdown !== undefined ? d.countdown : NO_BID_SECONDS);
      setCdLabel((d.countdown !== undefined ? d.countdown : NO_BID_SECONDS) + "s");
    };

    // Server timer tick — keeps all clients in sync
    const onTimerSync = (d) => {
      setCd(d.countdown);
      setCdLabel(d.countdown + "s");
      if (d.countdown <= 0) setLocked(true);
    };

    // Server assigned player — authoritative result for ALL clients
    const onPlayerResult = (d) => {
      setLocked(true);
      setCdLabel(d.skipped ? "UNSOLD" : "SOLD!");
      // ✅ Enrich teams with logos before setting state
      const enrichedTeams = (d.teams || []).map(t => enrichTeamWithLogo(t));
      setTeams(enrichedTeams);
      if (!d.skipped && d.winningTeamIndex >= 0) {
        setSoldNames(prev => new Set([...prev, d.player.name]));
        setHistory(prev => ["SOLD: "+d.player.name+" to "+d.teams[d.winningTeamIndex]?.teamName+" Rs."+d.price+"Cr", ...prev]);
      } else {
        setHistory(prev => ["UNSOLD: "+d.player.name, ...prev]);
        setUnsold(prev => [...prev, d.player]);
      }
    };

    // Server moves to next player
    const onNextPlayer = (d) => {
      setLocked(false);
      setBidderIdx(-1);
      setPidx(d.playerIndex);
      setPrice(d.basePrice);
      setCd(NO_BID_SECONDS);
      setCdLabel(NO_BID_SECONDS + "s");
    };

    // Auction complete
    const onComplete = (d) => {
      // ✅ Enrich teams with logos before setting state
      const enrichedTeams = (d.teams || []).map(t => enrichTeamWithLogo(t));
      setTeams(enrichedTeams);
      setEnded(true);
      notify("Auction complete!", "success");
    };

    // Server rejected bid
    const onBidError = (msg) => notify(msg, "error");

    s.on("bidAccepted",    onBidAccepted);
    s.on("timerSync",      onTimerSync);
    s.on("playerResult",   onPlayerResult);
    s.on("nextAuctionPlayer", onNextPlayer);
    s.on("auctionComplete",   onComplete);
    s.on("bidError",       onBidError);

    return () => {
      s.off("bidAccepted",    onBidAccepted);
      s.off("timerSync",      onTimerSync);
      s.off("playerResult",   onPlayerResult);
      s.off("nextAuctionPlayer", onNextPlayer);
      s.off("auctionComplete",   onComplete);
      s.off("bidError",       onBidError);
    };
  }, [socket, isMultiplayer]);

  // ── Next players filter ──
  const PER = 5;
  const fNext = players.slice(pidx+1).filter(p => {
    if (soldNames.has(p.name)) return false;
    const cOk = cFilter==="All"||(cFilter==="India"?p.country==="India":p.country!=="India");
    const rOk = rFilter==="All"||p.category.toLowerCase().replace(/[\s\-_]/g,"")===rFilter.toLowerCase().replace(/[\s\-_]/g,"");
    return cOk && rOk;
  });
  const tPages = Math.ceil(fNext.length/PER);
  const pData  = fNext.slice(nPage*PER,(nPage+1)*PER);

  function sqWarn(t) {
    const w=[];
    if(t.players.length<MIN_PLAYERS_PER_TEAM) w.push("Need "+(MIN_PLAYERS_PER_TEAM-t.players.length)+" more");
    if(t.foreignCount<MIN_FOREIGN_PER_TEAM) w.push("Need "+(MIN_FOREIGN_PER_TEAM-t.foreignCount)+" overseas");
    return w;
  }

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 0 10px"}}>
        <div>
          <h1 style={{fontSize:20,fontWeight:800,color:myTheme.primary,margin:0}}>IPL Auction</h1>
          <p style={{color:"var(--muted)",fontSize:12,margin:"2px 0 0"}}>Player {pidx+1} of {players.length}{unsold.length>0?" | "+unsold.length+" unsold":""}</p>
        </div>
        <div style={{display:"flex",gap:8}}>
          {ended && unsold.length>0 && <button className="btn btn-primary btn-sm" onClick={()=>{setReAuction(true);setEnded(false);}}>Re-Auction ({unsold.length})</button>}
          <button className="btn btn-ghost btn-sm" onClick={onReset}>Reset</button>
        </div>
      </div>

      <div className="auction-layout">
        <div style={{display:"flex",flexDirection:"column",gap:14}}>

          {/* Current Player */}
          <div className="card">
            <div className="card-header">
              <span className="icon">🎯</span><h2>Current Player</h2>
              {curPlayer&&<span className="badge" style={{background:myTheme.primary+"22",color:myTheme.primary}}>{curPlayer.category}</span>}
              {curPlayer?.foreign&&<span className="badge" style={{background:"rgba(61,127,255,0.15)",color:"#3d7fff",marginLeft:4}}>Overseas</span>}
            </div>
            {curPlayer ? (
              <div style={{display:"flex",gap:18,alignItems:"flex-start"}}>
                <img src={curPlayer.pic} alt={curPlayer.name} onError={e=>{e.target.onerror=null;e.target.src="";}}
                  style={{width:150,height:170,objectFit:"cover",borderRadius:12,border:"3px solid "+myTheme.primary,boxShadow:"0 0 20px "+myTheme.glow,flexShrink:0,background:"var(--surface)"}} />
                <div style={{flex:1}}>
                  <h2 style={{fontSize:20,fontWeight:800,color:"#fff",margin:"0 0 10px 0"}}>{curPlayer.name}</h2>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:12}}>
                    {[["Country",curPlayer.country],["Role",curPlayer.category],["Points",curPlayer.points],["Base","Rs."+curPlayer.basePrice+" Cr"]].map(([l,v])=>(
                      <div key={l} style={{padding:"8px 10px",background:"rgba(255,255,255,0.04)",borderRadius:8,border:"1px solid var(--card-border)"}}>
                        <div style={{fontSize:10,color:"var(--muted)",textTransform:"uppercase",marginBottom:2}}>{l}</div>
                        <div style={{fontSize:13,fontWeight:700}}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {bidder ? (
                    <div style={{padding:"10px 12px",background:"rgba(46,204,113,0.1)",border:"1px solid rgba(46,204,113,0.3)",borderRadius:10,display:"flex",alignItems:"center",gap:10}}>
                      {bidder.avatarDataUrl&&<img src={bidder.avatarDataUrl} style={{width:30,height:30,borderRadius:"50%",objectFit:"cover",border:"2px solid var(--green)"}} alt=""/>}
                      <div style={{flex:1}}>
                        <div style={{fontSize:11,color:"var(--muted)"}}>Highest Bidder</div>
                        <div style={{fontSize:13,fontWeight:700,color:"var(--green)"}}>{bidder.friendName} ({TEAM_SHORT_NAMES[bidder.teamName]||bidder.teamName})</div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:11,color:"var(--muted)"}}>Bid</div>
                        <div style={{fontSize:18,fontWeight:800,color:myTheme.primary}}>Rs.{price} Cr</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{padding:"10px 12px",background:"rgba(255,255,255,0.03)",border:"1px solid var(--card-border)",borderRadius:10,fontSize:13,color:"var(--muted)",textAlign:"center"}}>
                      No bids yet — base Rs.{curPlayer.basePrice} Cr
                    </div>
                  )}
                </div>
              </div>
            ) : <p style={{textAlign:"center",color:"var(--muted)",padding:20}}>{ended ? "Preparing final results..." : "No players available"}</p>}
          </div>

          {/* Bid */}
          <div className="card">
            <div className="card-header">
              <span className="icon">📊</span><h2>Bid</h2>
              {isMultiplayer && <span className="badge" style={{background:"rgba(46,204,113,0.15)",color:"var(--green)",marginLeft:4,fontSize:10}}>Server-synced</span>}
              <div style={{marginLeft:"auto",display:"flex",gap:16,alignItems:"center"}}>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:10,color:"var(--muted)",textTransform:"uppercase"}}>Time</div>
                  <div style={{fontSize:26,fontWeight:800,color:urgent?"#ff4444":myTheme.primary,animation:urgent?"pulse 0.5s infinite alternate":"none"}}>{cdLabel}</div>
                </div>
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:10,color:"var(--muted)",textTransform:"uppercase"}}>Price</div>
                  <div style={{fontSize:26,fontWeight:800,color:myTheme.primary}}>Rs.{price} Cr</div>
                </div>
              </div>
            </div>
            <div className="divider"/>
            {teams.map((t,tIdx)=>{
              const isMe = myTeamIndex===tIdx;
              const show = !isMultiplayer || myTeamIndex===-1 || isMe;
              if(!show) return null;
              const opts = getBidOptions(price);
              const tTheme = TEAM_THEMES[t.teamName] || DEFAULT_THEME;
              return (
                <div key={tIdx} style={{marginBottom:14}}>
                  <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
                    {t.avatarDataUrl?<img src={t.avatarDataUrl} style={{width:28,height:28,borderRadius:"50%",objectFit:"cover",border:"2px solid "+tTheme.primary}} alt=""/>:<span style={{fontSize:18}}>👤</span>}
                    <span style={{fontSize:13,fontWeight:700}}>{t.friendName}</span>
                    {isMe&&<span style={{fontSize:10,color:tTheme.primary,fontWeight:700,background:tTheme.primary+"22",padding:"2px 8px",borderRadius:10}}>YOU</span>}
                    <span style={{marginLeft:"auto",fontSize:12,color:"var(--green)",fontWeight:700}}>Rs.{t.budget} Cr</span>
                  </div>
                  <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    {opts.map(opt=>{
                      const chk = isMultiplayer ? { ok: !locked && t.budget >= opt.a } : canBid(tIdx, opt.a);
                      return <button key={opt.l} onClick={()=>bid(tIdx,opt.a)} disabled={locked||!chk.ok}
                        style={{padding:"8px 12px",borderRadius:8,border:"none",cursor:chk.ok&&!locked?"pointer":"not-allowed",
                          background:chk.ok&&!locked?tTheme.primary+"22":"rgba(255,255,255,0.04)",
                          color:chk.ok&&!locked?tTheme.primary:"var(--muted)",
                          fontWeight:700,fontSize:13,opacity:chk.ok&&!locked?1:0.4,
                          border:chk.ok&&!locked?"1px solid "+tTheme.primary+"55":"1px solid var(--card-border)",
                          boxShadow:chk.ok&&!locked?"0 2px 8px "+tTheme.glow:"none",transition:"all 0.15s"}}>
                        {opt.l}<div style={{fontSize:10,opacity:0.8}}>Rs.{opt.a}Cr</div>
                      </button>;
                    })}
                  </div>
                </div>
              );
            })}
            <div className="divider"/>
            <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap"}}>
              <button className="btn btn-ghost" onClick={decline} disabled={locked}>Decline / Unsold</button>
              <button className="btn btn-primary btn-sm" onClick={skip} disabled={locked}>Next Player</button>
            </div>
          </div>

          {/* History */}
          <div className="card">
            <div className="card-header"><span className="icon">📜</span><h2>History</h2><button className="btn btn-ghost btn-sm" style={{marginLeft:"auto"}} onClick={()=>setHistory([])}>Clear</button></div>
            <ul className="history-list">
              {history.length===0?<li style={{textAlign:"center",padding:14,color:"var(--muted)"}}>No history yet</li>:history.map((h,i)=><li key={i}>{h}</li>)}
            </ul>
          </div>

          {/* Final Standings */}
          <div className="card">
            <div className="card-header"><span className="icon">🏆</span><h2>Final Standings</h2></div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:12}}>
                <thead>
                  <tr style={{borderBottom:"1px solid var(--card-border)"}}>
                    <th style={{textAlign:"left",padding:"10px 6px",color:"var(--muted)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Rank</th>
                    <th style={{textAlign:"left",padding:"10px 6px",color:"var(--muted)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Team</th>
                    <th style={{textAlign:"center",padding:"10px 6px",color:"var(--muted)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Points</th>
                    <th style={{textAlign:"center",padding:"10px 6px",color:"var(--muted)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Players</th>
                    <th style={{textAlign:"right",padding:"10px 6px",color:"var(--muted)",fontSize:10,fontWeight:700,textTransform:"uppercase"}}>Budget</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const sorted = [...teams].sort((a, b) => {
                      const ptsDiff = (b.totalPoints || 0) - (a.totalPoints || 0);
                      if (ptsDiff !== 0) return ptsDiff;
                      const playDiff = b.players.length - a.players.length;
                      if (playDiff !== 0) return playDiff;
                      return (b.budget || 0) - (a.budget || 0);
                    });
                    const medals = ["🥇", "🥈", "🥉"];
                    return sorted.map((t, idx) => {
                      const tTheme = TEAM_THEMES[t.teamName] || DEFAULT_THEME;
                      const logo = t.logo || tTheme.logo;
                      const medal = medals[idx] || "";
                      const bgColor = idx === 0 ? "rgba(245,193,24,0.08)" : idx === 1 ? "rgba(192,192,192,0.08)" : idx === 2 ? "rgba(205,127,50,0.08)" : "transparent";
                      return (
                        <tr key={idx} style={{borderBottom:"1px solid var(--card-border)",background:bgColor}}>
                          <td style={{padding:"10px 6px",color:tTheme.primary,fontWeight:700,fontSize:13}}>{medal} {idx+1}</td>
                          <td style={{padding:"10px 6px"}}>
                            <div style={{display:"flex",alignItems:"center",gap:8}}>
                              {logo ? (
                                <img src={logo} alt={t.teamName} style={{width:24,height:24,borderRadius:"50%",objectFit:"contain",background:"rgba(255,255,255,0.9)",padding:2}} onError={e=>{e.currentTarget.style.display="none";}} />
                              ) : (
                                <div style={{width:24,height:24,borderRadius:"50%",background:"#e2e8f0",display:"flex",alignItems:"center",justifyContent:"center",fontSize:9,fontWeight:700,color:"#64748b",flexShrink:0}}>
                                  {t.teamName?.split(" ").map(w=>w[0]).join("").substring(0,2).toUpperCase()}
                                </div>
                              )}
                              <span style={{fontSize:12,fontWeight:700}}>{t.friendName}</span>
                            </div>
                          </td>
                          <td style={{textAlign:"center",padding:"10px 6px",color:tTheme.primary,fontWeight:700}}>{t.totalPoints || 0}</td>
                          <td style={{textAlign:"center",padding:"10px 6px",color:"var(--muted)",fontWeight:600}}>{t.players.length}</td>
                          <td style={{textAlign:"right",padding:"10px 6px",color:"var(--green)",fontWeight:700}}>Rs.{t.budget}</td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          {/* Teams & Budgets */}
          <div className="card">
            <div className="card-header"><span className="icon">💰</span><h2>Teams & Budgets</h2></div>
            <div style={{display:"flex",flexDirection:"column",gap:8,maxHeight:320,overflowY:"auto"}}>
              {teams.map((t,i)=>{
                const w=sqWarn(t); const isMe=myTeamIndex===i;
                const tTheme=TEAM_THEMES[t.teamName]||DEFAULT_THEME;
                return <div key={i} className="team-budget-card" style={{flexDirection:"column",gap:6,border:"1px solid "+(isMe?tTheme.primary+"66":tTheme.primary+"22"),background:isMe?tTheme.primary+"0d":"rgba(255,255,255,0.02)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    {t.avatarDataUrl?<img src={t.avatarDataUrl} className="team-budget-avatar" style={{border:"2px solid "+tTheme.primary}} alt=""/>:<div style={{width:36,height:36,borderRadius:"50%",background:"var(--surface)",border:"2px solid "+tTheme.primary,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>👤</div>}
                    <div className="team-budget-info">
                      <div className="team-budget-name">{t.friendName} <span style={{color:"var(--muted)",fontWeight:400}}>({TEAM_SHORT_NAMES[t.teamName]||t.teamName})</span>{isMe&&<span style={{marginLeft:6,fontSize:10,color:tTheme.primary,fontWeight:700}}>YOU</span>}</div>
                      <div className="team-budget-meta">{t.players.length}/{MAX_PLAYERS_PER_TEAM} players | {t.foreignCount}/{MAX_FOREIGN_PER_TEAM} overseas | {t.totalPoints} pts</div>
                    </div>
                    <div className="team-budget-amount" style={{color:tTheme.primary}}>Rs.{t.budget} Cr</div>
                  </div>
                  {w.length>0&&<div style={{fontSize:11,color:"#ff9800",background:"rgba(255,152,0,0.08)",padding:"4px 8px",borderRadius:6}}>Warning: {w.join(" | ")}</div>}
                </div>;
              })}
            </div>
          </div>

          {/* Next Players */}
          <div className="card">
            <div className="card-header"><span className="icon">📌</span><h2>Next Players</h2><button className="btn btn-ghost btn-sm" style={{marginLeft:"auto"}} onClick={()=>setShowNext(v=>!v)}>{showNext?"Hide":"Show"}</button></div>
            <div className="flex-row" style={{marginBottom:10}}>
              <div className="input-group" style={{flex:1}}><label className="input-label">Country</label>
                <select className="input" value={cFilter} onChange={e=>{setCFilter(e.target.value);setNPage(0);}}>
                  <option value="All">All</option><option value="India">India</option><option value="Foreign">Foreign</option>
                </select>
              </div>
              <div className="input-group" style={{flex:1}}><label className="input-label">Role</label>
                <select className="input" value={rFilter} onChange={e=>{setRFilter(e.target.value);setNPage(0);}}>
                  <option value="All">All</option><option value="Batsman">Batsman</option><option value="Bowler">Bowler</option>
                  <option value="All-Rounder">All-Rounder</option><option value="Wicket-keeper">Wicket-keeper</option><option value="Spinner">Spinner</option>
                </select>
              </div>
            </div>
            {showNext&&<>
              <table className="next-players-table">
                <thead><tr><th>Name</th><th>Country</th><th>Role</th><th>Base</th><th>Pts</th></tr></thead>
                <tbody>{pData.length===0?<tr><td colSpan={5} style={{textAlign:"center",color:"var(--muted)",padding:10}}>No players</td></tr>:pData.map((p,i)=><tr key={i}><td>{p.name}</td><td>{p.country}</td><td>{p.category}</td><td>Rs.{p.basePrice}Cr</td><td>{p.points}</td></tr>)}</tbody>
              </table>
              {tPages>1&&<div className="flex-row" style={{justifyContent:"center",marginTop:8}}>
                <button className="btn btn-ghost btn-sm" onClick={()=>setNPage(p=>Math.max(0,p-1))} disabled={nPage===0}>Prev</button>
                <span style={{fontSize:12,color:"var(--muted)"}}>{nPage+1}/{tPages}</span>
                <button className="btn btn-ghost btn-sm" onClick={()=>setNPage(p=>Math.min(tPages-1,p+1))} disabled={nPage>=tPages-1}>Next</button>
              </div>}
            </>}
          </div>

          {unsold.length>0&&<div className="card">
            <div className="card-header"><span className="icon">🔄</span><h2>Unsold Pool</h2><span className="badge" style={{background:"rgba(255,68,68,0.15)",color:"#ff4444",marginLeft:"auto"}}>{unsold.length}</span></div>
            <div style={{maxHeight:140,overflowY:"auto"}}>{unsold.map((p,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",padding:"6px 8px",borderBottom:"1px solid var(--card-border)",fontSize:12}}><span>{p.name}</span><span style={{color:"var(--muted)"}}>{p.category} Rs.{p.basePrice}Cr</span></div>)}</div>
          </div>}

          <div className="card">
            <div className="card-header"><span className="icon">🏆</span><h2>Scoreboard</h2></div>
            <div className="scoreboard-grid">
              {teams.map((t,i)=>{
                const tTheme=TEAM_THEMES[t.teamName]||DEFAULT_THEME; const isMe=myTeamIndex===i;
                return <div key={i} className="scoreboard-card" style={{border:"1px solid "+tTheme.primary+"44",background:isMe?tTheme.primary+"11":"rgba(22,36,71,0.8)",boxShadow:isMe?"0 0 12px "+tTheme.glow:"none"}}>
                  <div className="short-name" style={{color:tTheme.primary}}>{TEAM_SHORT_NAMES[t.teamName]||t.teamName}</div>
                  <div className="friend-name">{t.friendName}{isMe&&<span style={{fontSize:9,color:tTheme.primary,marginLeft:4}}>YOU</span>}</div>
                  <div className="stat">{t.players.length} players</div>
                  <div className="stat">{t.totalPoints} pts</div>
                  <div className="stat" style={{color:tTheme.primary,fontWeight:700}}>Rs.{t.budget}Cr</div>
                </div>;
              })}
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}

