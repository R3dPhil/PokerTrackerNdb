// =========================================================================
// old.js — Ausgesonderte Alt-Implementierungen aus script.js (V3-Schema)
// Hinweis: Alle hier enthaltenen Funktionen/Methoden/Handler müssen an das
// neue normalisierte DB-Schema (V4) angepasst werden.
// =========================================================================

// -------------------------------------------------------------------------
// A. TOP-LEVEL FUNKTIONEN, DATABASE-OBJEKT & BOOT
// -------------------------------------------------------------------------

// [Original: script.js Zeilen 20–26] uuid()
function uuid() {
  if (crypto && crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// [Original: script.js Zeilen 56–64] isHiLoVariant()
function isHiLoVariant(engine, gameVariant = "") {
  const variantStr = String(gameVariant || "");
  return (
    variantStr.includes("Hi-Lo") ||
    variantStr.includes("Omaha-8") ||
    variantStr.includes("O8") ||
    Boolean(engine?.isHiLo)
  );
}

// [Original: script.js Zeilen 76–90] distributePoolToWinners()
function distributePoolToWinners(poolAmount, winnerIds, shareType) {
  if (!poolAmount || !Array.isArray(winnerIds) || winnerIds.length === 0) return [];
  const baseShare = Math.floor(poolAmount / winnerIds.length);
  let remainder = poolAmount % winnerIds.length;

  return winnerIds.map(pid => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder--;
    return {
      playerId: pid,
      amount: baseShare + extra,
      share: shareType
    };
  });
}

// [Original: script.js Zeilen 99–147] Database (init, saveRaw, loadRaw)
const Database = {
  db: null,
  persistent: true,

  async init() {
    try {
      if (navigator.storage && navigator.storage.persisted) {
        await navigator.storage.estimate();
      }
      this.db = await new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_STATE)) {
            db.createObjectStore(STORE_STATE);
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });

      await this.saveRaw("__ping__", { ts: Date.now() });
    } catch (err) {
      console.warn("IndexedDB eingeschränkt oder blockiert:", err);
      this.persistent = false;
    }
    return this.persistent;
  },

  async saveRaw(key, value) {
    if (!this.db) return;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_STATE, "readwrite");
      tx.objectStore(STORE_STATE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },

  async loadRaw(key) {
    if (!this.db) return null;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(STORE_STATE, "readonly");
      const req = tx.objectStore(STORE_STATE).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }
};

// [Original: script.js Zeilen 880–882] isStudVariant()
function isStudVariant(gameVariant) {
  return STUD_GAME_VARIANTS.has(gameVariant);
}

// [Original: script.js Zeilen 884–893] getStudConfig()
function getStudConfig(sb, bb) {
  return {
    ante: sb,
    bringIn: bb,
    smallBet: bb * 3,
    bigBet: bb * 6,
    streets: ["3rd", "4th", "5th", "6th", "7th"],
    maxBetsPerStreet: 4
  };
}

// [Original: script.js Zeilen 895–898] getAnteForGame()
function getAnteForGame(gameVariant, bb, sb = Math.floor(bb / 2)) {
  if (!isStudVariant(gameVariant)) return 0;
  return sb;
}

// [Original: script.js Zeilen 900–908] getStreetsForGame()
function getStreetsForGame(gameVariant) {
  if (isStudVariant(gameVariant)) {
    return ["3rd", "4th", "5th", "6th", "7th"];
  }
  if (gameVariant === "NL 2-7 Single Draw (2-7)") {
    return ["preflop", "postflop"];
  }
  return ["preflop", "flop", "turn", "river"];
}

// [Original: script.js Zeilen 961–1003] getSessionGameState()
function getSessionGameState(session) {
  if (!session.gameMode) session.gameMode = "NL Hold'em (NLH)";
  if (typeof session.rotationIndex !== "number") session.rotationIndex = 0;
  if (!session.orbitMode) session.orbitMode = "single";
  if (typeof session.orbitHandCount !== "number") {
    session.orbitHandCount = (session.hands || []).length;
  }

  let activeGame = session.gameMode;
  let badgeText = session.gameMode;
  let isHidden = false;

  if (session.gameMode === "Ausblenden") {
    isHidden = true;
    activeGame = "";
  } else if (session.gameMode === "8Game") {
    const idx = session.rotationIndex % EIGHT_GAME_ROTATION.length;
    activeGame = EIGHT_GAME_ROTATION[idx];
    badgeText = `8Game (${idx + 1}/${EIGHT_GAME_ROTATION.length}) · ${activeGame}`;
  } else if (session.gameMode === "10Game") {
    const idx = session.rotationIndex % TEN_GAME_ROTATION.length;
    activeGame = TEN_GAME_ROTATION[idx];
    badgeText = `10Game (${idx + 1}/${TEN_GAME_ROTATION.length}) · ${activeGame}`;
  }

  const { stacks } = computeSessionStacks(session);
  const activePlayerCount = session.seats.filter(s => (stacks[s.playerId] || 0) > 0).length;
  const activeSeatCount = Math.max(2, activePlayerCount);
  const orbitModeObj = ORBIT_MODES.find(m => m.id === session.orbitMode) || ORBIT_MODES[0];
  const totalOrbitHands = orbitModeObj.getTotal(activeSeatCount);
  const completedInOrbit = session.orbitHandCount % totalOrbitHands;
  const currentStep = completedInOrbit + 1;

  return {
    activeGame,
    badgeText,
    isHidden,
    orbitModeObj,
    totalOrbitHands,
    completedInOrbit,
    currentStep
  };
}

// [Original: script.js Zeilen 1005–1037] populateGameVariantSelect()
function populateGameVariantSelect(selectEl, selectedValue) {
  selectEl.innerHTML = "";

  const optHide = document.createElement("option");
  optHide.value = "Ausblenden";
  optHide.textContent = "Ausblenden";
  selectEl.appendChild(optHide);

  const grpRot = document.createElement("optgroup");
  grpRot.label = "Auto-Rotation (am Orbit-Ende)";
  [
    { value: "8Game", label: "8Game (Auto-Rotate)" },
    { value: "10Game", label: "10Game (Auto-Rotate)" }
  ].forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.value;
    opt.textContent = item.label;
    grpRot.appendChild(opt);
  });
  selectEl.appendChild(grpRot);

  const grpSingle = document.createElement("optgroup");
  grpSingle.label = "Einzelne Spielart";
  GAME_VARIANTS.forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    grpSingle.appendChild(opt);
  });
  selectEl.appendChild(grpSingle);

  selectEl.value = selectedValue || "NL Hold'em (NLH)";
}

// [Original: script.js Zeilen 1118–1126] getOrCreatePlayer()
function getOrCreatePlayer(name) {
  const clean = String(name || "").trim();
  const norm = normalizeName(clean);
  const existing = Object.values(AppState.players).find(p => normalizeName(p.name) === norm);
  if (existing) return existing;
  const p = { id: uuid(), name: clean };
  AppState.players[p.id] = p;
  return p;
}

// [Original: script.js Zeilen 1128–1130] getSessionUiState()
function getSessionUiState(session) {
  return createDefaultUiState(session?.uiState || session);
}

// [Original: script.js Zeilen 1132–1148] persistState()
async function persistState() {
  const uiState = createDefaultUiState(AppState);
  AppState.layoutResizerXPct = uiState.resizerXPct;
  AppState.layoutResizerYHeight = uiState.resizerYHeight;
  AppState.layoutResizerProtocolHeight = uiState.resizerProtocolHeight;

  await Database.saveRaw(STORAGE_KEY_V3, {
    version: exportversion,
    players: AppState.players,
    sessions: AppState.sessions,
    activeSessionId: AppState.activeSessionId,
    lastExportAt: AppState.lastExportAt,
    countAnteInMaxRaise: Boolean(AppState.countAnteInMaxRaise),
    uiState
  });
  checkBackupReminder();
}

// [Original: script.js Zeilen 1150–1172] computeSessionStacks()
function computeSessionStacks(session) {
  const stacks = {};
  const invested = {};
  session.seats.forEach(s => {
    stacks[s.playerId] = s.initialStack;
    invested[s.playerId] = s.initialStack;
  });

  (session.adjustments || []).forEach(adj => {
    stacks[adj.playerId] = (stacks[adj.playerId] || 0) + adj.amount;
    if (adj.isBuyIn) {
      invested[adj.playerId] = (invested[adj.playerId] || 0) + adj.amount;
    }
  });

  (session.hands || []).forEach(hand => {
    Object.entries(hand.deltas || {}).forEach(([pid, delta]) => {
      stacks[pid] = (stacks[pid] || 0) + delta;
    });
  });

  return { stacks, invested };
}

// [Original: script.js Zeilen 1177–1246] buildV3PotsFromEngine()
function buildV3PotsFromEngine(engine, potSelectionsList = [], foldWinnerId = null, rakeByPot = {}, gameVariant = "") {
  const rawPots = engine.computeSidePots();
  const totalPot = engine.players.reduce((sum, pl) => sum + pl.totalCommitted, 0);
  const hiLo = isHiLoVariant(engine, gameVariant || engine.gameVariant);

  if (rawPots.length === 0 && totalPot > 0) {
    const eligible = engine.players.filter(pl => !pl.folded).map(pl => pl.playerId);
    const rake = Number(rakeByPot[0] || 0);
    const distributable = Math.max(0, totalPot - rake);
    const awards = foldWinnerId
      ? [{ playerId: foldWinnerId, amount: distributable, share: "whole/split" }]
      : [];

    const contributions = {};
    engine.players.forEach(pl => {
      const committed = Number(pl.totalCommitted) || 0;
      if (committed > 0) {
        contributions[pl.playerId] = committed;
      }
    });

    return [{
      potIndex: 0,
      type: "main",
      amount: totalPot,
      contributions,
      eligiblePlayers: eligible,
      rake,
      awards
    }];
  }

  return rawPots.map((pot, idx) => {
    const rake = Number(rakeByPot[idx] || 0);
    const distributable = Math.max(0, pot.amount - rake);
    const eligibleIds = pot.eligible.map(e => e.playerId);

    let awards = [];
    if (foldWinnerId) {
      if (eligibleIds.includes(foldWinnerId)) {
        awards = [{ playerId: foldWinnerId, amount: distributable, share: "whole/split" }];
      }
    } else {
      const sel = potSelectionsList[idx];
      if (hiLo && sel && typeof sel === "object" && !Array.isArray(sel)) {
        const highIds = (sel.highIds || []).filter(id => eligibleIds.includes(id));
        const lowIds = (sel.lowIds || []).filter(id => eligibleIds.includes(id));
        const { highPool, lowPool } = splitHiLoPools(distributable, lowIds.length > 0);

        awards = [
          ...distributePoolToWinners(highPool, highIds, "high"),
          ...distributePoolToWinners(lowPool, lowIds, "low")
        ].filter(aw => aw.amount > 0);
      } else {
        const winnerIds = (Array.isArray(sel) ? sel : []).filter(id => eligibleIds.includes(id));
        awards = distributePoolToWinners(distributable, winnerIds, "whole/split").filter(aw => aw.amount > 0);
      }
    }

    return {
      potIndex: idx,
      type: idx === 0 ? "main" : "side",
      amount: pot.amount,
      contributions: pot.contributions,
      eligiblePlayers: eligibleIds,
      rake,
      awards
    };
  });
}

// [Original: script.js Zeilen 1248–1256] buildV3ShowdownFromEngine()
function buildV3ShowdownFromEngine(engine, isShowdown) {
  if (!isShowdown) return null;
  return {
    players: engine.players.filter(p => !p.folded).map(p => p.playerId),
    revealed: false,
    cards: null,
    evaluations: null
  };
}

// [Original: script.js Zeilen 1258–1330] validateHandConsistencyV3()
function validateHandConsistencyV3(hand) {
  const pots = Array.isArray(hand.pots) ? hand.pots : [];
  const uncalledReturns = Array.isArray(hand.uncalledReturns) ? hand.uncalledReturns : [];
  const actions = Array.isArray(hand.actions) ? hand.actions : [];
  const deltas = hand.deltas || {};

  for (const pot of pots) {
    const contribSum = Object.values(pot.contributions || {}).reduce((s, v) => s + (Number(v) || 0), 0);
    if (contribSum !== Number(pot.amount || 0)) {
      throw new Error(`Pot #${pot.potIndex}: Summe Contributions (${contribSum}) != Pot-Amount (${pot.amount}).`);
    }

    const awards = Array.isArray(pot.awards) ? pot.awards : [];
    const rake = Number(pot.rake || 0);
    const awardsSum = awards.reduce((s, a) => s + (Number(a.amount) || 0), 0);
    if (awardsSum + rake !== Number(pot.amount || 0)) {
      throw new Error(`Pot #${pot.potIndex}: Awards (${awardsSum}) + Rake (${rake}) != Pot-Amount (${pot.amount}).`);
    }

    const eligibleSet = new Set(pot.eligiblePlayers || []);
    for (const aw of awards) {
      if (!eligibleSet.has(aw.playerId)) {
        throw new Error(`Pot #${pot.potIndex}: Award-Empfänger ${aw.playerId} nicht in eligiblePlayers.`);
      }
    }
  }

  const allPaidKnown = actions.every(a => a.type === "set_lead" || typeof a.paid === "number");
  if (allPaidKnown) {
    const paidByPlayer = {};
    actions.forEach(a => {
      if (a.playerId && typeof a.paid === "number") {
        paidByPlayer[a.playerId] = (paidByPlayer[a.playerId] || 0) + a.paid;
      }
    });

    const uncalledByPlayer = {};
    uncalledReturns.forEach(u => {
      if (u.playerId) {
        uncalledByPlayer[u.playerId] = (uncalledByPlayer[u.playerId] || 0) + (Number(u.amount) || 0);
      }
    });

    const awardsByPlayer = {};
    pots.forEach(pot => {
      (pot.awards || []).forEach(aw => {
        if (aw.playerId) {
          awardsByPlayer[aw.playerId] = (awardsByPlayer[aw.playerId] || 0) + (Number(aw.amount) || 0);
        }
      });
    });

    const playerIds = new Set([
      ...(hand.startSeats || []).map(s => s.playerId),
      ...Object.keys(deltas)
    ]);

    for (const pid of playerIds) {
      const expectedDelta =
        (awardsByPlayer[pid] || 0) +
        (uncalledByPlayer[pid] || 0) -
        (paidByPlayer[pid] || 0);
      const actualDelta = Number(deltas[pid] || 0);
      if (expectedDelta !== actualDelta) {
        throw new Error(
          `Hand #${hand.handNumber}: Delta für Spieler ${pid} (${actualDelta}) != Awards+Uncalled-Paid (${expectedDelta}).`
        );
      }
    }
  }

  return true;
}

// [Original: script.js Zeilen 1335–1403] migrateHandV2ToV3()
function migrateHandV2ToV3(rawHand) {
  const { sequence: _dropSeq, totalPot: _dropTotalPot, ...restHand } = rawHand || {};

  const actions = (restHand.actions || []).map(act => {
    const { sequence: _aSeq, ...cleanAct } = act || {};
    if (cleanAct.type === "set_lead") {
      return {
        street: cleanAct.street ?? null,
        type: "set_lead",
        seat: cleanAct.seat ?? null,
        amount: 0,
        paid: 0,
        isAllIn: false
      };
    }
    return {
      street: cleanAct.street ?? null,
      playerId: cleanAct.playerId ?? null,
      type: cleanAct.type ?? null,
      amount: cleanAct.amount !== undefined ? cleanAct.amount : null,
      paid: typeof cleanAct.paid === "number" ? cleanAct.paid : null,
      isAllIn: typeof cleanAct.isAllIn === "boolean" ? cleanAct.isAllIn : null
    };
  });

  const hasWinners = Array.isArray(restHand.showdownWinners) && restHand.showdownWinners.length > 0;
  const showdown = restHand.showdown && typeof restHand.showdown === "object"
    ? {
      players: Array.isArray(restHand.showdown.players) ? restHand.showdown.players : null,
      revealed: typeof restHand.showdown.revealed === "boolean" ? restHand.showdown.revealed : null,
      cards: restHand.showdown.cards ?? null,
      evaluations: restHand.showdown.evaluations ?? null
    }
    : (hasWinners
      ? {
        players: null,
        revealed: null,
        cards: null,
        evaluations: null
      }
      : null);

  return {
    id: restHand.id,
    handNumber: restHand.handNumber ?? null,
    timestamp: restHand.timestamp ?? null,
    completedAt: restHand.completedAt ?? null,
    dealerSeat: restHand.dealerSeat ?? null,
    gameVariant: restHand.gameVariant ?? null,
    mode: restHand.mode ?? "standard",
    ante: restHand.ante ?? 0,
    bringInSeat: restHand.bringInSeat ?? null,
    smallBet: restHand.smallBet ?? null,
    bigBet: restHand.bigBet ?? null,
    ...(typeof restHand.countAnteInMaxRaise === "boolean"
      ? { countAnteInMaxRaise: restHand.countAnteInMaxRaise }
      : {}),

    streets: restHand.streets ?? null,
    startSeats: restHand.startSeats || [],
    actions,
    uncalledReturns: Array.isArray(restHand.uncalledReturns) ? restHand.uncalledReturns : [],
    pots: Array.isArray(restHand.pots) ? restHand.pots : [],
    showdown,
    showdownWinners: restHand.showdownWinners || [],
    deltas: restHand.deltas || {},
    logs: restHand.logs || []
  };
}

// [Original: script.js Zeilen 1405–1432] migrateSessionV2ToV3()
function migrateSessionV2ToV3(rawSession) {
  const {
    layoutResizerXPct,
    layoutResizerYHeight,
    layoutResizerProtocolHeight,
    ...restSession
  } = rawSession || {};

  const uiState = rawSession?.uiState
    ? createDefaultUiState(rawSession.uiState)
    : createDefaultUiState({
      layoutResizerXPct,
      layoutResizerYHeight,
      layoutResizerProtocolHeight
    });

  return {
    ...restSession,
    createdAt: restSession.createdAt ?? null,
    updatedAt: restSession.updatedAt ?? null,
    startedAt: restSession.startedAt ?? null,
    endedAt: restSession.endedAt ?? null,
    uiState,
    seats: restSession.seats || [],
    adjustments: restSession.adjustments || [],
    hands: (restSession.hands || []).map(migrateHandV2ToV3)
  };
}

// [Original: script.js Zeilen 1434–1455] normalizeRootToV3()
function normalizeRootToV3(rawData) {
  const needsMigration = Number(rawData?.version) !== exportversion;
  if (needsMigration) {
    console.log("Normalizing V2 to V3 format...");
  }

  const players = rawData?.players || {};
  const rawSessions = rawData?.sessions || {};
  const sessions = {};

  Object.entries(rawSessions).forEach(([sid, sess]) => {
    sessions[sid] = needsMigration ? migrateSessionV2ToV3(sess) : sess;
  });

  return {
    app: rawData?.app || "PokerTrackerDesktop",
    version: exportversion,
    exportedAt: rawData?.exportedAt || new Date().toISOString(),
    players,
    sessions
  };
}

// [Original: script.js Zeilen 1461–1480] getHandTotalPot()
function getHandTotalPot(hand) {
  if (Array.isArray(hand.pots) && hand.pots.length > 0) {
    const potSum = hand.pots.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    if (potSum > 0) return potSum;
  }

  const positiveSum = Object.values(hand.deltas || {})
    .filter(d => d > 0)
    .reduce((a, b) => a + b, 0);
  if (positiveSum > 0) return positiveSum;

  const paidByPlayer = {};
  (hand.actions || []).forEach(a => {
    if (!a.playerId || a.type === "set_lead") return;
    if (typeof a.paid === "number") {
      paidByPlayer[a.playerId] = (paidByPlayer[a.playerId] || 0) + a.paid;
    }
  });
  return Object.values(paidByPlayer).reduce((a, b) => a + b, 0);
}

// [Original: script.js Zeilen 1482–1498] getHandAwardedChipsByPlayer()
function getHandAwardedChipsByPlayer(hand) {
  const map = {};
  if (Array.isArray(hand.pots) && hand.pots.length > 0) {
    hand.pots.forEach(pot => {
      (pot.awards || []).forEach(aw => {
        if (!aw.playerId) return;
        map[aw.playerId] = (map[aw.playerId] || 0) + (Number(aw.amount) || 0);
      });
    });
    return map;
  }

  Object.entries(hand.deltas || {}).forEach(([pid, d]) => {
    if (d > 0) map[pid] = d;
  });
  return map;
}

// [Original: script.js Zeilen 1500–1509] getHandShowdownPlayerIds()
function getHandShowdownPlayerIds(hand) {
  if (hand.showdown && Array.isArray(hand.showdown.players)) {
    return new Set(hand.showdown.players);
  }
  if (hand.showdownWinners && hand.showdownWinners.length > 0) {
    const foldedAny = new Set((hand.actions || []).filter(a => a.type === "fold").map(a => a.playerId));
    return new Set((hand.startSeats || []).map(s => s.playerId).filter(pid => !foldedAny.has(pid)));
  }
  return new Set();
}

// [Original: script.js Zeilen 1511–1654] analyzeStats()
function analyzeStats(sessionList) {
  const BUYIN_UNIT_CHIPS = 1000;
  const stats = {};

  const ensure = (pid, name) => {
    if (!stats[pid]) {
      stats[pid] = {
        playerId: pid,
        name: AppState.players[pid]?.name || name || "Unbekannt",
        sessions: new Set(),
        hands: 0,
        vpipHands: 0,
        threeBetOpps: 0,
        threeBets: 0,
        sawFlopHands: 0,
        showdownHands: 0,
        allIns: 0,
        allInHands: 0,
        buyIns: 0,
        buyInChips: 0,
        net: 0,
        totalPaid: 0,
        totalUncalledReturned: 0,
        totalAwarded: 0
      };
    }
    return stats[pid];
  };

  sessionList.forEach(session => {
    session.seats.forEach(s => {
      const st = ensure(s.playerId, s.name);
      st.sessions.add(session.id);

      const initChips = Math.max(0, Number(s.initialStack) || 0);
      if (initChips > 0) {
        st.buyIns += initChips / BUYIN_UNIT_CHIPS;
        st.buyInChips += initChips;
      }
    });

    (session.adjustments || []).forEach(adj => {
      if (!adj.playerId) return;
      const amt = Number(adj.amount) || 0;
      const isBuyIn = adj.isBuyIn === true || (adj.isBuyIn === undefined && amt > 0);
      if (isBuyIn && amt !== 0) {
        const st = ensure(adj.playerId);
        st.buyIns += amt / BUYIN_UNIT_CHIPS;
        st.buyInChips += amt;
      }
    });

    (session.hands || []).forEach(hand => {
      const activeIds = new Set((hand.startSeats || []).map(s => s.playerId));
      const awardsByPlayer = getHandAwardedChipsByPlayer(hand);
      const uncalledByPlayer = {};
      (hand.uncalledReturns || []).forEach(u => {
        if (u.playerId) {
          uncalledByPlayer[u.playerId] = (uncalledByPlayer[u.playerId] || 0) + (Number(u.amount) || 0);
        }
      });

      const paidByPlayer = {};
      (hand.actions || []).forEach(a => {
        if (!a.playerId || a.type === "set_lead") return;
        if (typeof a.paid === "number") {
          paidByPlayer[a.playerId] = (paidByPlayer[a.playerId] || 0) + a.paid;
        }
      });

      activeIds.forEach(pid => {
        const seatObj = (hand.startSeats || []).find(s => s.playerId === pid);
        const st = ensure(pid, seatObj?.name);
        st.hands++;
        st.net += Number(hand.deltas?.[pid] || 0);
        st.totalPaid += Number(paidByPlayer[pid] || 0);
        st.totalUncalledReturned += Number(uncalledByPlayer[pid] || 0);
        st.totalAwarded += Number(awardsByPlayer[pid] || 0);
      });

      const openingStreet = hand.streets?.[0] || (hand.mode === "stud" ? "3rd" : "preflop");
      let openingRaises = 0;
      const vpipSet = new Set();
      const threeBetOppSet = new Set();
      const threeBetSet = new Set();
      const foldedOpening = new Set();
      const allInHandSet = new Set();

      (hand.actions || []).forEach(act => {
        if (act.type === "set_lead" || act.type === "ante" || act.type === "blind" || !act.playerId) return;

        if (act.type === "allin" || act.type === "all_in" || act.isAllIn === true) {
          ensure(act.playerId).allIns++;
          allInHandSet.add(act.playerId);
        }

        if (act.street === openingStreet) {
          if (openingRaises === 1 && !threeBetOppSet.has(act.playerId)) {
            threeBetOppSet.add(act.playerId);
          }
          if (act.type === "call" || act.type === "raise" || act.type === "allin" || act.type === "all_in") {
            vpipSet.add(act.playerId);
          }
          if (act.type === "raise" || act.type === "allin" || act.type === "all_in") {
            openingRaises++;
            if (openingRaises === 2) {
              threeBetSet.add(act.playerId);
            }
          }
          if (act.type === "fold") {
            foldedOpening.add(act.playerId);
          }
        }
      });

      allInHandSet.forEach(pid => ensure(pid).allInHands++);
      vpipSet.forEach(pid => ensure(pid).vpipHands++);
      threeBetOppSet.forEach(pid => ensure(pid).threeBetOpps++);
      threeBetSet.forEach(pid => ensure(pid).threeBets++);

      const hadPostOpening = (hand.actions || []).some(
        a => a.type !== "set_lead" && a.type !== "ante" && a.type !== "blind" && a.street !== openingStreet
      ) || getHandShowdownPlayerIds(hand).size > 0;

      if (hadPostOpening) {
        activeIds.forEach(pid => {
          if (!foldedOpening.has(pid)) ensure(pid).sawFlopHands++;
        });
      }

      const sdSet = getHandShowdownPlayerIds(hand);
      sdSet.forEach(pid => {
        if (activeIds.has(pid)) ensure(pid).showdownHands++;
      });
    });
  });

  return Object.values(stats)
    .map(st => ({
      ...st,
      buyIns: Number(st.buyIns.toFixed(2))
    }))
    .sort((a, b) => b.net - a.net);
}

// [Original: script.js Zeilen 1659–1785] analyzeHeadToHead()
function analyzeHeadToHead(sessionList, statsList) {
  const playersMap = new Map();
  statsList.forEach(st => {
    playersMap.set(st.playerId, { player_id: st.playerId, name: st.name });
  });
  sessionList.forEach(sess => {
    (sess.seats || []).forEach(s => {
      if (!playersMap.has(s.playerId)) {
        playersMap.set(s.playerId, {
          player_id: s.playerId,
          name: AppState.players[s.playerId]?.name || s.name || "Unbekannt"
        });
      }
    });
  });

  const players = Array.from(playersMap.values());
  const entries = new Map();

  for (let i = 0; i < players.length; i++) {
    for (let j = 0; j < players.length; j++) {
      if (i === j) continue;
      const a = players[i].player_id;
      const b = players[j].player_id;
      entries.set(`${a}-${b}`, {
        player_id: a,
        opponent_id: b,
        hands_together: 0,
        duels: 0,
        wins: 0,
        losses: 0,
        net_chips: 0,
        avg_chips_per_duel: null,
        win_pct: null,
        showdowns_together: 0,
        showdown_wins: 0,
        showdown_losses: 0,
        showdown_win_pct: null
      });
    }
  }

  sessionList.forEach(sess => {
    (sess.hands || []).forEach(hand => {
      const seatIds = (hand.startSeats || []).map(s => s.playerId);
      const deltas = hand.deltas || {};
      const awardsByPlayer = getHandAwardedChipsByPlayer(hand);
      const sdSet = getHandShowdownPlayerIds(hand);

      const engagedIds = new Set();
      (hand.actions || []).forEach(a => {
        if (!a.playerId || a.type === "set_lead") return;
        if (a.type === "call" || a.type === "raise" || a.type === "allin" || (Number(a.paid) || 0) > 0 || (Number(a.amount) || 0) > 0) {
          engagedIds.add(a.playerId);
        }
      });
      seatIds.forEach(pid => {
        if ((deltas[pid] || 0) !== 0 || (awardsByPlayer[pid] || 0) > 0) engagedIds.add(pid);
      });

      const totalLost = seatIds.reduce((sum, pid) => {
        const d = deltas[pid] || 0;
        return d < 0 ? sum + Math.abs(d) : sum;
      }, 0);

      for (let i = 0; i < seatIds.length; i++) {
        for (let j = i + 1; j < seatIds.length; j++) {
          const a = seatIds[i];
          const b = seatIds[j];
          const recAB = entries.get(`${a}-${b}`);
          const recBA = entries.get(`${b}-${a}`);
          if (!recAB || !recBA) continue;

          recAB.hands_together++;
          recBA.hands_together++;

          const dA = deltas[a] || 0;
          const dB = deltas[b] || 0;
          const bothEngaged = engagedIds.has(a) && engagedIds.has(b);

          if (bothEngaged && totalLost > 0 && ((dA > 0 && dB < 0) || (dB > 0 && dA < 0))) {
            recAB.duels++;
            recBA.duels++;

            if (dA > 0 && dB < 0) {
              const flow = dA * (Math.abs(dB) / totalLost);
              recAB.net_chips += flow;
              recBA.net_chips -= flow;
              recAB.wins++;
              recBA.losses++;
            } else if (dB > 0 && dA < 0) {
              const flow = dB * (Math.abs(dA) / totalLost);
              recBA.net_chips += flow;
              recAB.net_chips -= flow;
              recBA.wins++;
              recAB.losses++;
            }
          }

          if (sdSet.has(a) && sdSet.has(b)) {
            recAB.showdowns_together++;
            recBA.showdowns_together++;

            const awA = awardsByPlayer[a] || 0;
            const awB = awardsByPlayer[b] || 0;
            if (awA > awB || (awA === awB && dA > dB && dA > 0)) {
              recAB.showdown_wins++;
              recBA.showdown_losses++;
            } else if (awB > awA || (awA === awB && dB > dA && dB > 0)) {
              recBA.showdown_wins++;
              recAB.showdown_losses++;
            }
          }
        }
      }
    });
  });

  const h2h = Array.from(entries.values()).map(h => ({
    ...h,
    avg_chips_per_duel: h.duels > 0 ? h.net_chips / h.duels : null,
    win_pct: h.duels > 0 ? (h.wins / h.duels) * 100 : null,
    showdown_win_pct: h.showdowns_together > 0 ? (h.showdown_wins / h.showdowns_together) * 100 : null
  }));

  return { players, h2h };
}

// [Original: script.js Zeilen 1787–1839] analyzeTopHighlights()
function analyzeTopHighlights(sessionList, limit = 5) {
  const pots = [];
  const wins = [];
  const losses = [];

  sessionList.forEach(sess => {
    const sessTitle = sess.title || "Session";
    (sess.hands || []).forEach(hand => {
      const potAmount = getHandTotalPot(hand);
      const awardsByPlayer = getHandAwardedChipsByPlayer(hand);
      const winnersText = Object.entries(awardsByPlayer)
        .filter(([, amt]) => amt > 0)
        .map(([pid, amt]) => `${AppState.players[pid]?.name || "Unbekannt"} (+${amt})`)
        .join(", ");

      pots.push({
        amount: potAmount,
        label: `Hand #${hand.handNumber}`,
        sub: winnersText ? `${sessTitle} · ${winnersText}` : sessTitle
      });

      Object.entries(hand.deltas || {}).forEach(([pid, delta]) => {
        const pName = AppState.players[pid]?.name
          || (hand.startSeats || []).find(s => s.playerId === pid)?.name
          || "Unbekannt";

        if (delta > 0) {
          wins.push({
            amount: delta,
            label: pName,
            sub: `Hand #${hand.handNumber} · ${sessTitle}`
          });
        } else if (delta < 0) {
          losses.push({
            amount: delta,
            label: pName,
            sub: `Hand #${hand.handNumber} · ${sessTitle}`
          });
        }
      });
    });
  });

  pots.sort((a, b) => b.amount - a.amount);
  wins.sort((a, b) => b.amount - a.amount);
  losses.sort((a, b) => a.amount - b.amount);

  return {
    topPots: pots.slice(0, limit),
    topWins: wins.slice(0, limit),
    topLosses: losses.slice(0, limit)
  };
}

// [Original: script.js Zeilen 2063–2075] syncLayoutResizersFromState()
function syncLayoutResizersFromState() {
  const session = AppState.sessions[AppState.activeSessionId];
  const sessionUi = session ? getSessionUiState(session) : null;
  const globalUi = createDefaultUiState(AppState);

  const pct = typeof sessionUi?.resizerXPct === "number" ? sessionUi.resizerXPct : globalUi.resizerXPct;
  const heightPx = typeof sessionUi?.resizerYHeight === "number" ? sessionUi.resizerYHeight : globalUi.resizerYHeight;
  const protocolHeightPx = typeof sessionUi?.resizerProtocolHeight === "number" ? sessionUi.resizerProtocolHeight : globalUi.resizerProtocolHeight;

  if (typeof window.applyLayoutResizers === "function") {
    window.applyLayoutResizers(pct, heightPx, protocolHeightPx);
  }
}

// [Original: script.js Zeilen 2126–2135] updateKnownPlayersDatalist()
function updateKnownPlayersDatalist() {
  const list = document.getElementById("known-players-list");
  if (!list) return;
  list.innerHTML = "";
  Object.values(AppState.players).forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.name;
    list.appendChild(opt);
  });
}

// [Original: script.js Zeilen 2137–2212] renderHomeView()
function renderHomeView() {
  updateKnownPlayersDatalist();

  const draftBody = document.getElementById("draft-seats-body");
  draftBody.innerHTML = "";
  AppState.draftSeats.forEach((s, idx) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>Platz ${idx + 1}</td>
      <td><strong>${s.name}</strong></td>
      <td class="num">${s.stack}</td>
      <td class="num"><button class="btn-sm btn-danger" data-remove-draft="${idx}">Entfernen</button></td>
    `;
    draftBody.appendChild(tr);
  });

  draftBody.querySelectorAll("[data-remove-draft]").forEach(btn => {
    btn.addEventListener("click", () => {
      AppState.draftSeats.splice(Number(btn.dataset.removeDraft), 1);
      renderHomeView();
    });
  });

  const sessions = Object.values(AppState.sessions).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  document.getElementById("session-count-label").textContent = `${sessions.length} Session(s)`;
  const tbody = document.getElementById("sessions-list-body");
  tbody.innerHTML = "";

  sessions.forEach(sess => {
    const tr = document.createElement("tr");
    const refTs = sess.createdAt ?? sess.startedAt ?? null;
    const dateStr = typeof refTs === "number"
      ? new Date(refTs).toLocaleDateString("de-DE", {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"
      })
      : "-";
    const isActive = sess.status === "active";

    tr.innerHTML = `
      <td>${dateStr}</td>
      <td><strong>${sess.title}</strong></td>
      <td>${sess.sb} / ${sess.bb}</td>
      <td>${sess.seats.map(s => s.name).join(", ")}</td>
      <td class="num">${(sess.hands || []).length}</td>
      <td><span class="badge ${isActive ? "badge-active" : "badge-done"}">${isActive ? "Aktiv" : "Beendet"}</span></td>
      <td class="num">
        ${isActive ? `<button class="btn-sm btn-primary" data-open-table="${sess.id}">Am Tisch öffnen</button>` : ""}
        <button class="btn-sm btn-outline" data-open-stats="${sess.id}">Auswertung</button>
      </td>
      <td class="num sessions-expanded-col">
        <button type="button" class="btn-sm btn-danger btn-session-delete"
          data-delete-session-id="${sess.id}" title="Session löschen">
          Löschen
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll("[data-open-table]").forEach(btn => {
    btn.addEventListener("click", () => {
      AppState.activeSessionId = btn.dataset.openTable;
      AppState.liveEngine = null;
      AppState.liveHandStartedAt = null;
      document.getElementById("nav-table").classList.remove("hidden");
      switchView("view-table");
    });
  });

  tbody.querySelectorAll("[data-open-stats]").forEach(btn => {
    btn.addEventListener("click", () => {
      renderStatsView(btn.dataset.openStats);
      switchView("view-stats");
    });
  });
}

// [Original: script.js Zeilen 2214–2242] session_delete()
async function session_delete(sessionId) {
  if (!sessionId || !AppState.sessions?.[sessionId]) {
    showToast("Session wurde nicht gefunden.", true);
    return;
  }

  const session = AppState.sessions[sessionId];
  const label = session.title || sessionId;
  const confirmed = window.confirm(`Session „${label}“ wirklich endgültig löschen?`);
  if (!confirmed) return;

  delete AppState.sessions[sessionId];

  // Falls die gelöschte Session gerade aktiv am Tisch geöffnet war, zurücksetzen
  if (AppState.activeSessionId === sessionId) {
    AppState.activeSessionId = null;
    AppState.liveEngine = null;
    AppState.liveHandStartedAt = null;
    document.getElementById("nav-table")?.classList.add("hidden");
  }

  // Falls die gelöschte Session in der Auswertung ausgewählt war, Scope auf Gesamt/leer setzen
  if (Array.isArray(AppState.statsSelectedSessionIds)) {
    AppState.statsSelectedSessionIds = AppState.statsSelectedSessionIds.filter(id => id !== sessionId);
  }
  await persistState();
  showToast(`Session „${label}“ wurde gelöscht.`);
  renderHomeView();
}

// [Original: script.js Zeilen 2254–2321] undoLastLiveAction()
async function undoLastLiveAction() {
  const session = AppState.sessions[AppState.activeSessionId];
  const engine = AppState.liveEngine;
  if (!session || !engine) return false;

  const realActions = engine.actions.filter(
    a => a.type !== "set_lead" && a.type !== "ante" && a.type !== "blind"
  );
  if (realActions.length === 0) {
    AppState.liveEngine = null;
    AppState.liveHandStartedAt = null;
    showToast("Gestartete Hand abgebrochen.");
  } else {
    let cutIdx = engine.actions.length - 1;
    while (cutIdx > 0 && engine.actions[cutIdx].type === "set_lead") {
      cutIdx--;
    }
    const prevActions = engine.actions.slice(0, cutIdx);
    const startSeats = engine.players.map(p => ({
      playerId: p.playerId,
      name: p.name,
      seat: p.seat,
      stack: p.startStack
    }));
    const initialBiSeat = engine.mode === "stud"
      ? (engine.initialBringInSeat ?? startSeats.find(s => s.seat === engine.bringInSeat)?.seat ?? startSeats[0].seat)
      : null;

    const rebuilt = new PokerHandEngine({
      seats: startSeats,
      dealerSeat: engine.dealerSeat,
      sb: session.sb,
      bb: session.bb,
      ante: engine.ante,
      streets: engine.streets,
      mode: engine.mode,
      bringInSeat: initialBiSeat,
      smallBet: engine.smallBet,
      bigBet: engine.bigBet,
      gameVariant: engine.gameVariant,
      countAnteInMaxRaise: engine.countAnteInMaxRaise
    });

    prevActions.forEach(a => {
      if (a.type === "ante" || a.type === "blind") return;
      if (a.type === "set_lead") {
        rebuilt.setStudLeadSeat(a.seat);
        rebuilt.actions.push({
          street: rebuilt.street,
          type: "set_lead",
          seat: a.seat,
          amount: 0,
          paid: 0,
          isAllIn: false
        });
      } else {
        rebuilt.act(a.playerId, a.type, a.amount);
      }
    });

    AppState.liveEngine = rebuilt;
    showToast("Letzte Aktion rückgängig gemacht.");
  }

  renderTableView();
  syncUndoButtonState();
  return true;
}

// [Original: script.js Zeilen 2324–2349] undoLastCompletedHand()
async function undoLastCompletedHand() {
  const session = AppState.sessions[AppState.activeSessionId];
  if (!session) return false;

  if (AppState.liveEngine) {
    showToast("Bitte zuerst die laufende Hand beenden oder abbrechen.", true);
    return false;
  }

  if (!Array.isArray(session.hands) || session.hands.length === 0) {
    showToast("Keine abgeschlossene Hand zum Rückgängigmachen vorhanden.", true);
    syncUndoButtonState();
    return false;
  }

  const removed = session.hands.pop();
  if (typeof session.orbitHandCount === "number" && session.orbitHandCount > 0) {
    session.orbitHandCount--;
  }
  session.updatedAt = Date.now();
  await persistState();
  showToast(`Abgeschlossene Hand #${removed.handNumber} rückgängig gemacht.`);
  renderTableView();
  syncUndoButtonState();
  return true;
}

// [Original: script.js Zeilen 2390–2395] syncUndoButtonState()
function syncUndoButtonState({ force = false } = {}) {
  const session = AppState.sessions[AppState.activeSessionId];
  const hasCompletedHands = Boolean(session && Array.isArray(session.hands) && session.hands.length > 0);
  const shouldBeLastHand = !AppState.liveEngine && hasCompletedHands;
  return changeUndo(shouldBeLastHand ? "lastHand" : "action", { force });
}

// [Original: script.js Zeilen 2563–2696] renderStudActiveDeck()
function renderStudActiveDeck(session, engine) {
  const legal = engine.getLegalActions();
  const turnP = engine.getActivePlayer();
  if (!legal || !turnP) return;

  const gameState = getSessionGameState(session);
  const activeGameLabel = gameState.activeGame || engine.gameVariant || "";
  const shortName = activeGameLabel.includes("Razz")
    ? "RAZZ"
    : activeGameLabel.includes("Hi-Lo")
      ? "STUD HI-LO"
      : "7-CARD STUD";

  const shortEl = document.getElementById("stud-variant-short");
  if (shortEl) shortEl.textContent = `${shortName} · ${engine.street.toUpperCase()}`;

  const isBigStreet = engine.street === "5th" || engine.street === "6th" || engine.street === "7th";
  const tierBadge = document.getElementById("stud-bet-tier-badge");
  if (tierBadge) {
    tierBadge.textContent = isBigStreet ? `BIG BET (${engine.bigBet})` : `SMALL BET (${engine.smallBet})`;
  }

  const valAnte = document.getElementById("pegel-val-ante");
  const valBi = document.getElementById("pegel-val-bi");
  const valSmall = document.getElementById("pegel-val-small");
  const valBig = document.getElementById("pegel-val-big");
  if (valAnte) valAnte.textContent = engine.ante;
  if (valBi) valBi.textContent = engine.bb;
  if (valSmall) valSmall.textContent = engine.smallBet;
  if (valBig) valBig.textContent = engine.bigBet;

  const isBiOpen = engine.street === "3rd" && (engine.bringInPending || engine.betsThisStreet === 1);
  document.getElementById("pegel-lvl-big")?.classList.toggle("active", isBigStreet);
  document.getElementById("pegel-lvl-small")?.classList.toggle("active", !isBigStreet && !isBiOpen);
  document.getElementById("pegel-lvl-bi")?.classList.toggle("active", isBiOpen);

  const pegelFill = document.getElementById("stud-pegel-fill");
  if (pegelFill) {
    pegelFill.style.height = isBigStreet ? "100%" : isBiOpen ? "38%" : "68%";
  }

  const capLevel = Math.min(engine.maxBetsPerStreet, Math.max(0, engine.betsThisStreet));
  const capLabel = document.getElementById("stud-cap-label");
  if (capLabel) capLabel.textContent = `${capLevel}/${engine.maxBetsPerStreet}`;

  document.querySelectorAll("#stud-cap-segments .cap-seg").forEach(seg => {
    const lvl = Number(seg.dataset.level);
    seg.classList.toggle("filled", capLevel > 0 && lvl < capLevel);
    seg.classList.toggle("active", capLevel > 0 && lvl === capLevel);
    seg.classList.toggle("capped", capLevel >= engine.maxBetsPerStreet);
  });

  const callBtn = document.getElementById("btn-act-stud-call");
  if (callBtn) {
    if (legal.isBringInChoice) {
      callBtn.disabled = !legal.canCall;
      callBtn.innerHTML = formatActionBtnHtml(legal.toCall, "Bring-In [C]");
    } else if (legal.canCheck) {
      callBtn.disabled = false;
      callBtn.innerHTML = formatActionBtnHtml(null, "Check [C]");
    } else {
      callBtn.disabled = !legal.canCall;
      callBtn.innerHTML = !legal.canCall
        ? formatActionBtnHtml(null, "Call [C]")
        : legal.toCall >= turnP.stack
          ? formatActionBtnHtml(turnP.stack, "Call All-In [C]")
          : formatActionBtnHtml(legal.toCall, "Call [C]");
    }
  }

  const raiseBtn = document.getElementById("btn-act-stud-raise");
  const raiseLabel = document.getElementById("raise-stud-btn-label");
  if (raiseBtn) raiseBtn.disabled = !legal.canRaise;
  if (raiseLabel) {
    if (legal.isCapped) {
      raiseLabel.innerHTML = formatActionBtnHtml(
        `${engine.maxBetsPerStreet}/${engine.maxBetsPerStreet}`,
        "Cap erreicht"
      );
    } else if (legal.isBringInOpen) {
      raiseLabel.innerHTML = formatActionBtnHtml(legal.minRaiseTo, "Complete [R]");
    } else if (engine.currentBet === 0) {
      raiseLabel.innerHTML = formatActionBtnHtml(legal.minRaiseTo, "Bet [R]");
    } else {
      raiseLabel.innerHTML = formatActionBtnHtml(legal.minRaiseTo, "Raise [R]");
    }
  }

  const canSelectLead = !engine.hasActionsOnCurrentStreet();
  const is3rdStreet = engine.street === "3rd";
  const numpadTitle = document.getElementById("stud-numpad-title");
  const numpadHint = document.getElementById("stud-numpad-hint");
  const hotkeyRange = document.getElementById("stud-hotkey-range");

  if (numpadTitle) {
    numpadTitle.textContent = canSelectLead
      ? (is3rdStreet ? "BRING-IN WÄHLEN" : "BI / LEAD WÄHLEN")
      : `AM ZUG: ${turnP.name.toUpperCase()}`;
  }
  if (numpadHint) {
    numpadHint.textContent = canSelectLead
      ? `[1–${engine.players.length}] / [Tab]`
      : "Gesperrt (Undo für BI)";
  }
  if (hotkeyRange) {
    hotkeyRange.textContent = `1–${engine.players.length} / Tab`;
  }

  const numpadEl = document.getElementById("stud-seat-numpad");
  if (numpadEl) {
    numpadEl.dataset.count = String(Math.min(9, Math.max(2, engine.players.length)));
    numpadEl.innerHTML = engine.players.map((p, idx) => {
      const isTurn = p.playerId === turnP.playerId;
      const isBi = p.seat === engine.bringInSeat;
      const btnDisabled = !canSelectLead || p.folded || p.allIn;
      return `
        <button type="button"
          class="stud-seat-btn ${isBi ? "is-bringin" : ""} ${isTurn ? "is-turn" : ""} ${p.folded ? "is-folded" : ""}"
          data-stud-seat="${p.seat}"
          ${btnDisabled ? "disabled" : ""}>
          <div class="stud-seat-btn-top">
            <span class="stud-seat-key">${idx + 1}</span>
            <span class="stud-seat-name">${p.name}</span>
            ${isBi ? `<span class="stud-bi-tag">BI</span>` : ""}
          </div>
          <div class="stud-seat-sub">
            <span>Sitz ${p.seat}</span>
            <strong>${p.stack}</strong>
          </div>
        </button>
      `;
    }).join("");
  }
}

// [Original: script.js Zeilen 2699–2748] renderBetweenHandsHud()
function renderBetweenHandsHud(session, stacks) {
  const gameState = getSessionGameState(session);

  const headerGameBadge = document.getElementById("table-session-game");
  if (headerGameBadge) {
    headerGameBadge.classList.toggle("hidden", gameState.isHidden);
    headerGameBadge.textContent = gameState.badgeText;
  }

  const orbitModeNameEl = document.getElementById("bh-orbit-mode-name");
  const orbitCounterEl = document.getElementById("bh-orbit-counter");
  const gamePillEl = document.getElementById("bh-game-pill");
  const segmentsTrack = document.getElementById("bh-segments-track");

  if (orbitModeNameEl) orbitModeNameEl.textContent = gameState.orbitModeObj.label.toUpperCase();
  if (orbitCounterEl) orbitCounterEl.textContent = `${gameState.currentStep}/${gameState.totalOrbitHands}`;

  if (gamePillEl) {
    gamePillEl.classList.toggle("hidden", gameState.isHidden);
    gamePillEl.textContent = gameState.badgeText;
  }

  if (segmentsTrack) {
    segmentsTrack.innerHTML = "";
    for (let i = 0; i < gameState.totalOrbitHands; i++) {
      const seg = document.createElement("div");
      seg.className = "bh-seg"
        + (i < gameState.completedInOrbit ? " done" : "")
        + (i === gameState.completedInOrbit ? " current" : "");
      segmentsTrack.appendChild(seg);
    }
  }

  const dealerSel = document.getElementById("dealer-seat-select");
  if (dealerSel) {
    dealerSel.innerHTML = "";
    session.seats.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.seat;
      opt.textContent = `Sitz ${s.seat}: ${s.name} (${stacks[s.playerId] || 0})`;
      if (s.seat === session.dealerSeat) opt.selected = true;
      dealerSel.appendChild(opt);
    });
  }

  const gameSel = document.getElementById("game-variant-select");
  if (gameSel) {
    populateGameVariantSelect(gameSel, session.gameMode);
  }
}

// [Original: script.js Zeilen 2750–2767] renderRecentHandsHistory()
function renderRecentHandsHistory(session, limit = 5) {
  const completedHands = Array.isArray(session.hands) ? session.hands : [];
  if (completedHands.length === 0) return "";

  return completedHands
    .slice(-limit)
    .map(h => {
      const lines = Array.isArray(h.logs) && h.logs.length > 0
        ? h.logs.map(l => `<div>${l}</div>`).join("")
        : `<div style="color:var(--text-muted);">Keine Einträge</div>`;

      return [
        `<div style="color:var(--emerald);font-weight:700;">— Hand #${h.handNumber} (Abgeschlossen) —</div>`,
        lines
      ].join("");
    })
    .join(`<div class="hand-log-gap" aria-hidden="true"></div>`);
}

// [Original: script.js Zeilen 2769–3045] renderTableView()
function renderTableView() {
  const session = AppState.sessions[AppState.activeSessionId];
  if (!session) {
    switchView("view-home");
    return;
  }

  const uiState = getSessionUiState(session);
  session.uiState = uiState;

  const scaleToggle = document.getElementById("toggle-scale-mode");
  const scaleLabel = document.getElementById("scale-mode-label");
  if (scaleToggle) scaleToggle.checked = AppState.isLogScale;
  if (scaleLabel) scaleLabel.textContent = AppState.isLogScale ? "Log" : "Lin";

  const engine = AppState.liveEngine;
  const gameState = getSessionGameState(session);
  const isStudPreview = engine
    ? engine.mode === "stud"
    : isStudVariant(gameState.activeGame);
  const studCfg = isStudPreview ? getStudConfig(session.sb, session.bb) : null;

  const handNum = (session.hands || []).length + (engine ? 1 : 0);
  const currentAnte = isStudPreview
    ? studCfg.ante
    : (engine ? engine.ante : (Number(session.ante) || 0));

  document.getElementById("table-hand-counter").textContent = `Hand #${handNum}`;
  document.getElementById("table-session-title").textContent = session.title;
  document.getElementById("table-session-blinds").textContent = isStudPreview
    ? `Ante: ${studCfg.ante} · BI: ${studCfg.bringIn} · Limits: ${studCfg.smallBet}/${studCfg.bigBet}`
    : `Blinds: ${session.sb} / ${session.bb}${currentAnte > 0 ? ` (${currentAnte})` : ""}`;

  const headerGameBadge = document.getElementById("table-session-game");
  if (headerGameBadge) {
    headerGameBadge.classList.toggle("hidden", gameState.isHidden);
    headerGameBadge.textContent = gameState.badgeText;
  }

  const tableEl = document.getElementById("poker-table");
  tableEl.classList.toggle("theme-red", AppState.isRedTheme);
  tableEl.classList.toggle("table-9max", session.seats.length >= 8);

  const themeBtn = document.getElementById("btn-toggle-theme");
  if (themeBtn) {
    themeBtn.innerHTML = AppState.isRedTheme ? "Tisch<br>Rot (BB)" : "Tisch<br>Grün";
  }

  const { stacks, invested } = computeSessionStacks(session);

  tableEl.querySelectorAll(".seat-slot").forEach(el => el.remove());

  const activeTurnPlayer = engine ? engine.getActivePlayer() : null;
  const seatLayouts = getTableSeatLayouts(session.seats.length);

  session.seats.forEach((seatObj, idx) => {
    const layout = seatLayouts[idx % seatLayouts.length];
    const engPlayer = engine ? engine.players.find(p => p.playerId === seatObj.playerId) : null;
    const currentStack = engPlayer ? engPlayer.stack : (stacks[seatObj.playerId] || 0);
    const pos = engPlayer ? engPlayer.position : (seatObj.seat === session.dealerSeat ? "BTN" : "");
    const streetBet = engPlayer ? engPlayer.streetBet : 0;

    let badgeClass = "badge-pos";
    if (pos.includes("BTN")) badgeClass = "badge-btn";
    else if (pos === "SB" || pos === "BI") badgeClass = "badge-sb";
    else if (pos === "BB") badgeClass = "badge-bb";

    const isTurn = activeTurnPlayer && activeTurnPlayer.playerId === seatObj.playerId;
    const isFolded = engPlayer && engPlayer.folded;
    const isAllIn = engPlayer && engPlayer.allIn;
    const isInHand = engine ? !isFolded : currentStack > 0;

    const slot = document.createElement("div");
    slot.className = "seat-slot";
    slot.style.left = `${layout.x}%`;
    slot.style.top = `${layout.y}%`;
    slot.style.setProperty("--coin-dx", `${layout.coinDx}px`);
    slot.style.setProperty("--coin-dy", `${layout.coinDy}px`);

    const seatHtml = `
      <div class="seat-box ${isInHand ? "in-hand" : "folded"} ${isAllIn ? "allin" : ""} ${isTurn ? "active-turn" : ""}">
        <div class="seat-top">
          <span class="seat-name">${seatObj.name}</span>
          ${pos ? `<span class="badge ${badgeClass}">${pos}</span>` : ""}
        </div>
        <div class="${currentStack > 0 ? "seat-stack" : "neg"}">${fmtTableChips(currentStack, session.bb)}</div>
        <div class="seat-meta" style="color:${isAllIn ? "var(--red)" : "var(--text-muted)"};font-weight:${isAllIn ? "700" : "400"};">
          ${isFolded ? "Folded" : isAllIn ? "ALL-IN" : `Sitz ${seatObj.seat}`}
        </div>
      </div>
    `;

    const coinHtml = streetBet > 0
      ? `<div class="coin-pill">🪙 ${fmtTableChips(streetBet, session.bb)}</div>`
      : "";

    slot.innerHTML = seatHtml + coinHtml;
    tableEl.appendChild(slot);
  });

  const stepperEl = document.getElementById("street-stepper");
  const potTotalEl = document.getElementById("table-pot-total");
  const mainPotEl = document.getElementById("table-main-pot");
  const sideBox = document.getElementById("side-pots-box");
  const sideList = document.getElementById("side-pots-list");
  const spotlightEl = document.getElementById("hero-spotlight");
  const topTickerEl = document.getElementById("top-stakes-ticker");
  const logBox = document.getElementById("current-hand-log");

  const recentHtml = renderRecentHandsHistory(session, 5);
  const currentHandHtml = engine
    ? [
      `<div style="color:#facc15;font-weight:700;">— Aktuelle Hand #${handNum} —</div>`,
      ...engine.logs.map(l => `<div>${l}</div>`)
    ].join("")
    : "";

  const parts = [recentHtml, currentHandHtml].filter(Boolean);
  logBox.innerHTML = parts.length > 0
    ? parts.join(`<div class="hand-log-gap" aria-hidden="true"></div>`)
    : `<div style="color:var(--text-muted);">Noch keine Hand gespielt.</div>`;
  logBox.scrollTop = logBox.scrollHeight;

  const streetsOrder = engine?.streets || getStreetsForGame(gameState.activeGame);
  const betweenPanel = document.getElementById("panel-between-hands");
  const activePanel = document.getElementById("panel-active-hand");
  const studActivePanel = document.getElementById("panel-active-hand-stud");

  if (!engine) {
    stepperEl.innerHTML = `<span class="street-step active">BEREIT FÜR NÄCHSTE HAND</span>`;
    potTotalEl.innerHTML = `Total Pot: ${fmtTableChips(0, session.bb)}`;
    mainPotEl.innerHTML = `Main Pot: <strong>${fmtTableChips(0, session.bb)}</strong>`;
    sideBox.classList.add("hidden");

    const dealerObj =
      session.seats.find(s => s.seat === session.dealerSeat && (stacks[s.playerId] || 0) > 0) ||
      session.seats.find(s => (stacks[s.playerId] || 0) > 0) ||
      session.seats[0];

    spotlightEl.innerHTML = `
      <div style="font-size:0.92rem;font-weight:700;">Nächster Dealer: ${dealerObj?.name || "-"}</div>
      <div style="font-size:0.78rem;color:var(--text-muted);margin-top:2px;">
        ${gameState.isHidden ? "Drücke [␣] zum Austeilen" : `${gameState.activeGame} · [␣]`}
      </div>
    `;

    if (topTickerEl) {
      const customAnte = typeof session.ante === "number" ? session.ante : 0;
      if (isStudPreview) {
        topTickerEl.innerHTML = `
          <span class="ticker-item">ANTE <strong>${studCfg.ante}</strong></span>
          <span class="ticker-dot">·</span>
          <span class="ticker-item">BI <strong>${studCfg.bringIn}</strong></span>
          <span class="ticker-dot">·</span>
          <span class="ticker-item">LIMIT <strong>${studCfg.smallBet}/${studCfg.bigBet}</strong></span>
          <button type="button" class="ticker-edit-btn" id="btn-open-edit-stakes" title="Stakes anpassen">✎ Edit</button>
        `;
      } else {
        topTickerEl.innerHTML = `
          <span class="ticker-item">SB <strong>${session.sb}</strong></span>
          <span class="ticker-dot">·</span>
          <span class="ticker-item">BB <strong>${session.bb}</strong></span>
          ${customAnte > 0 ? `<span class="ticker-dot">·</span><span class="ticker-item">ANTE <strong>${customAnte}</strong></span>` : ""}
          <button type="button" class="ticker-edit-btn" id="btn-open-edit-stakes" title="Blinds & Ante anpassen">✎ Edit</button>
        `;
      }
      topTickerEl.classList.remove("hidden");
    }
    betweenPanel.classList.remove("hidden");
    activePanel.classList.add("hidden");
    studActivePanel?.classList.add("hidden");
    renderBetweenHandsHud(session, stacks);
  } else {
    topTickerEl?.classList.add("hidden");

    const curStreetIdx = streetsOrder.indexOf(engine.street);
    stepperEl.innerHTML = streetsOrder.map((st, idx) => {
      if (curStreetIdx === -1 || idx < curStreetIdx) return `<span class="street-step done">${st.toUpperCase()}</span>`;
      if (idx === curStreetIdx) return `<span class="street-step active">${st.toUpperCase()}</span>`;
      return `<span class="street-step">${st.toUpperCase()}</span>`;
    }).join("");

    const totalPot = engine.players.reduce((s, p) => s + p.totalCommitted, 0);
    const pots = engine.computeSidePots();
    const mainPotAmt = pots.length > 0 ? pots[0].amount : totalPot;
    const sidePots = pots.slice(1);

    potTotalEl.innerHTML = `Total Pot: ${fmtTableChips(totalPot, session.bb)}`;
    mainPotEl.innerHTML = `Main Pot: <strong>${fmtTableChips(mainPotAmt, session.bb)}</strong>`;

    if (sidePots.length > 0) {
      sideBox.classList.remove("hidden");
      sideList.innerHTML = sidePots.map(sp =>
        `<span class="side-pot-tag">${sp.label}: <strong>${fmtTableChips(sp.amount, session.bb)}</strong></span>`
      ).join("");
    } else {
      sideBox.classList.add("hidden");
    }

    if (engine.street === "showdown") {
      betweenPanel.classList.add("hidden");
      activePanel.classList.add("hidden");
      studActivePanel?.classList.add("hidden");
      openShowdownModal(engine, engine.gameVariant || gameState.activeGame);
    } else if (engine.street === "complete") {
      finalizeCompletedHand(session, engine, []);
      return;
    } else {
      betweenPanel.classList.add("hidden");

      const legal = engine.getLegalActions();
      const turnP = engine.getActivePlayer();

      if (legal && turnP) {
        const callLabelText = legal.isBringInChoice ? "Bring-In" : "Call";
        spotlightEl.innerHTML = `
          <div style="font-size:1.05rem;font-weight:800;">
            ${turnP.name} <span class="badge badge-bb">${turnP.position}</span>
          </div>
          <div style="display:flex;justify-content:center;gap:12px;font-size:0.8rem;margin-top:3px;">
            <span>Stack: <strong class="pos">${fmtTableChips(turnP.stack, session.bb)}</strong></span>
            <span>${callLabelText}: <strong style="color:var(--amber);">${fmtTableChips(legal.toCall, session.bb)}</strong></span>
          </div>
        `;
      }

      if (engine.mode === "stud") {
        activePanel.classList.add("hidden");
        studActivePanel?.classList.remove("hidden");
        renderStudActiveDeck(session, engine);
      } else {
        studActivePanel?.classList.add("hidden");
        activePanel.classList.remove("hidden");

        if (legal && turnP) {
          const callBtn = document.getElementById("btn-act-call");
          if (callBtn) {
            if (legal.canCheck) {
              callBtn.disabled = false;
              callBtn.innerHTML = formatActionBtnHtml(null, "Check [C]");
            } else {
              callBtn.disabled = !legal.canCall;
              if (!legal.canCall) {
                callBtn.innerHTML = formatActionBtnHtml(null, "Call [C]");
              } else if (legal.toCall >= turnP.stack) {
                callBtn.innerHTML = formatActionBtnHtml(turnP.stack, "Call All-In [C]");
              } else {
                callBtn.innerHTML = formatActionBtnHtml(legal.toCall, "Call [C]");
              }
            }
          }

          document.getElementById("btn-act-raise").disabled = !legal.canRaise;

          const raiseInput = document.getElementById("input-raise-to");
          raiseInput.min = legal.minRaiseTo;
          raiseInput.max = legal.maxRaiseTo;
          setLiveRaiseValue(legal.minRaiseTo, "exact", legal.minRaiseTo);
        }
      }
    }
  }

  const livePlayerMap = new Map(engine ? engine.players.map(p => [p.playerId, p]) : []);
  document.getElementById("live-standings-body").innerHTML = session.seats.map(s => {
    const engP = livePlayerMap.get(s.playerId);
    const cur = engP ? engP.stack : (stacks[s.playerId] || 0);
    const net = cur - (invested[s.playerId] || 0);
    return `
      <tr>
        <td><strong>${s.name}</strong></td>
        <td class="num">${cur}</td>
        <td class="num ${net >= 0 ? "pos" : "neg"}">${net >= 0 ? "+" + net : net}</td>
      </tr>
    `;
  }).join("");
}

// [Original: script.js Zeilen 3050–3170] finalizeCompletedHand()
async function finalizeCompletedHand(session, engine, potSelectionsList) {
  engine.verifyChipConservation();

  const deltas = {};
  engine.players.forEach(p => {
    deltas[p.playerId] = p.stack - p.startStack;
  });

  const preGameState = getSessionGameState(session);
  const gameVariant = engine.gameVariant || preGameState.activeGame || "NL Hold'em (NLH)";
  const nonFolded = engine.players.filter(p => !p.folded);
  const hasShowdownSelections = Array.isArray(potSelectionsList) && potSelectionsList.length > 0;
  const foldWinnerId = !hasShowdownSelections && nonFolded.length === 1
    ? nonFolded[0].playerId
    : null;

  const pots = buildV3PotsFromEngine(engine, potSelectionsList, foldWinnerId, {}, gameVariant);
  const showdown = buildV3ShowdownFromEngine(engine, hasShowdownSelections);

  const legacyWinners = hasShowdownSelections
    ? potSelectionsList.map(sel => {
      if (sel && typeof sel === "object" && !Array.isArray(sel)) {
        return Array.from(new Set([...(sel.highIds || []), ...(sel.lowIds || [])]));
      }
      return Array.isArray(sel) ? sel : [];
    })
    : [];

  const actionsV3 = (engine.actions || []).map(act => {
    if (act.type === "set_lead") {
      return {
        street: act.street,
        type: "set_lead",
        seat: act.seat,
        amount: 0,
        paid: 0,
        isAllIn: false
      };
    }
    const actor = engine.players.find(p => p.playerId === act.playerId);
    return {
      street: act.street,
      playerId: act.playerId,
      type: act.type,
      amount: Number(act.amount) || 0,
      paid: typeof act.paid === "number" ? act.paid : null,
      isAllIn: typeof act.isAllIn === "boolean" ? act.isAllIn : Boolean(actor?.allIn)
    };
  });

  const now = Date.now();
  const handRecord = {
    id: uuid(),
    handNumber: (session.hands || []).length + 1,
    timestamp: AppState.liveHandStartedAt ?? now,
    completedAt: now,
    dealerSeat: engine.dealerSeat,
    gameVariant,
    mode: engine.mode,
    ante: engine.ante,
    bringInSeat: engine.mode === "stud" ? (engine.initialBringInSeat ?? engine.bringInSeat) : engine.bringInSeat,
    smallBet: engine.mode === "stud" ? engine.smallBet : null,
    bigBet: engine.mode === "stud" ? engine.bigBet : null,
    countAnteInMaxRaise: Boolean(engine.countAnteInMaxRaise),
    streets: engine.streets,
    startSeats: engine.players.map(p => ({
      playerId: p.playerId,
      name: p.name,
      seat: p.seat,
      stack: p.startStack
    })),
    actions: actionsV3,
    uncalledReturns: (engine.uncalledReturns || []).map(u => ({
      playerId: u.playerId,
      amount: Number(u.amount) || 0,
      street: u.street
    })),
    pots,
    showdown,
    showdownWinners: legacyWinners,
    deltas,
    logs: engine.logs
  };

  validateHandConsistencyV3(handRecord);

  session.hands.push(handRecord);
  session.updatedAt = now;

  const { stacks } = computeSessionStacks(session);
  const activeSeats = session.seats
    .filter(s => (stacks[s.playerId] || 0) > 0)
    .map(s => s.seat)
    .sort((a, b) => a - b);

  if (activeSeats.length > 0) {
    const nextSeat = activeSeats.find(seat => seat > session.dealerSeat);
    session.dealerSeat = nextSeat !== undefined ? nextSeat : activeSeats[0];
  }

  session.orbitHandCount = (session.orbitHandCount || 0) + 1;
  const postState = getSessionGameState(session);
  let rotatedGameMsg = "";

  if (session.orbitHandCount >= postState.totalOrbitHands) {
    session.orbitHandCount = 0;
    if (session.gameMode === "8Game" || session.gameMode === "10Game") {
      const list = session.gameMode === "8Game" ? EIGHT_GAME_ROTATION : TEN_GAME_ROTATION;
      session.rotationIndex = ((session.rotationIndex || 0) + 1) % list.length;
      rotatedGameMsg = ` · Auto-Rotate → ${list[session.rotationIndex]}`;
    }
  }

  AppState.liveEngine = null;
  AppState.liveHandStartedAt = null;
  document.getElementById("modal-showdown").classList.add("hidden");
  await persistState();
  showToast(`Hand #${handRecord.handNumber} abgeschlossen${rotatedGameMsg}`);
  renderTableView();
  syncUndoButtonState();
}

// [Original: script.js Zeilen 3172–3226] openShowdownModal()
function openShowdownModal(engine, gameVariant = "") {
  const container = document.getElementById("showdown-pots-container");
  container.innerHTML = "";
  const pots = engine.computeSidePots();
  const hiLo = isHiLoVariant(engine, gameVariant || engine.gameVariant);

  pots.forEach((pot, pIdx) => {
    const box = document.createElement("div");
    box.className = "pot-winner-box";

    if (!hiLo) {
      box.innerHTML = `
        <div><strong>${pot.label}: ${pot.amount} Chips</strong></div>
        <div class="winner-checkboxes">
          ${pot.eligible.map(el => `
            <label>
              <input type="checkbox" name="pot_winner_${pIdx}" value="${el.playerId}" ${pot.eligible.length === 1 ? "checked" : ""} />
              <span>${el.name}</span>
            </label>
          `).join("")}
        </div>
      `;
    } else {
      box.innerHTML = `
        <div><strong>${pot.label}: ${pot.amount} Chips (Hi-Lo · 5er-Rundung)</strong></div>
        <div style="margin-top:6px;">
          <div style="font-size:0.82rem;font-weight:700;">High-Gewinner</div>
          <div class="winner-checkboxes">
            ${pot.eligible.map(el => `
              <label>
                <input type="checkbox" name="pot_high_${pIdx}" value="${el.playerId}" ${pot.eligible.length === 1 ? "checked" : ""} />
                <span>${el.name}</span>
              </label>
            `).join("")}
          </div>
        </div>
        <div style="margin-top:8px;">
          <div style="font-size:0.82rem;font-weight:700;">Low-Gewinner (optional)</div>
          <div class="winner-checkboxes">
            ${pot.eligible.map(el => `
              <label>
                <input type="checkbox" name="pot_low_${pIdx}" value="${el.playerId}" />
                <span>${el.name}</span>
              </label>
            `).join("")}
          </div>
        </div>
      `;
    }

    container.appendChild(box);
  });

  document.getElementById("modal-showdown").classList.remove("hidden");
}

// [Original: script.js Zeilen 3259–3263] getAllSortedSessionsForStats()
function getAllSortedSessionsForStats() {
  return Object.values(AppState.sessions || {}).sort(
    (a, b) => (b.startedAt || b.createdAt || 0) - (a.startedAt || a.createdAt || 0)
  );
}

// [Original: script.js Zeilen 3291–3328] renderStatsScopeDropdown()
function renderStatsScopeDropdown() {
  const listEl = document.getElementById("stats-scope-list");
  const labelEl = document.getElementById("stats-scope-label");
  const allBtn = document.getElementById("btn-stats-scope-all");
  if (!listEl || !labelEl) return;

  const { allSessions, selectedIds } = getSelectedStatsSessions();
  const selectedSet = new Set(selectedIds);

  listEl.innerHTML = "";
  allSessions.forEach(sess => {
    const dateStr = new Date(sess.startedAt || sess.createdAt || Date.now()).toLocaleDateString("de-DE");
    const row = document.createElement("label");
    row.className = "stats-scope-item";
    row.innerHTML = `
      <input type="checkbox" value="${sess.id}" ${selectedSet.has(sess.id) ? "checked" : ""} />
      <span class="stats-scope-item-text">${sess.title} (${dateStr})</span>
    `;
    listEl.appendChild(row);
  });

  if (allBtn) {
    allBtn.textContent = `Alle (${allSessions.length})`;
  }

  if (allSessions.length === 0) {
    labelEl.textContent = "Keine Sessions vorhanden";
  } else if (selectedIds.length === 0) {
    labelEl.textContent = "Keine Session ausgewählt";
  } else if (selectedIds.length === allSessions.length) {
    labelEl.textContent = `Alle Sessions zusammen (${allSessions.length})`;
  } else if (selectedIds.length === 1) {
    const single = allSessions.find(s => s.id === selectedIds[0]);
    labelEl.textContent = single ? single.title : "1 Session gewählt";
  } else {
    labelEl.textContent = `${selectedIds.length} von ${allSessions.length} Sessions`;
  }
}

// [Original: script.js Zeilen 3330–3417] renderStatsView()
function renderStatsView(selectedSessionId = null) {
  const { allSessions, selectedSessions } = getSelectedStatsSessions(selectedSessionId);
  renderStatsScopeDropdown();

  const targetSessions = selectedSessions;
  const isAllSelected = allSessions.length > 0 && targetSessions.length === allSessions.length;
  const isSingleSelected = targetSessions.length === 1;

  const titleEl = document.getElementById("stats-view-title");
  if (titleEl) {
    if (targetSessions.length === 0) {
      titleEl.textContent = "Auswertung – keine Session ausgewählt";
    } else if (isAllSelected) {
      titleEl.textContent = "Gesamt-Auswertung über alle Sessions";
    } else if (isSingleSelected) {
      titleEl.textContent = `Session-Auswertung: ${targetSessions[0]?.title || ""}`;
    } else {
      titleEl.textContent = `Auswertung (${targetSessions.length} von ${allSessions.length} Sessions)`;
    }
  }

  syncStatsPlayersTableHeader();

  const statsList = analyzeStats(targetSessions);
  const tbody = document.getElementById("stats-players-body");
  tbody.innerHTML = "";

  statsList.forEach(st => {
    const buyInsText = formatBuyInStat(st.buyIns);
    const allInsCount = Number(st.allIns) || 0;
    const vpip = st.hands > 0 ? ((st.vpipHands / st.hands) * 100).toFixed(1) : "0.0";
    const tb = st.threeBetOpps > 0 ? ((st.threeBets / st.threeBetOpps) * 100).toFixed(1) : "0.0";
    const sf = st.hands > 0 ? ((st.sawFlopHands / st.hands) * 100).toFixed(1) : "0.0";
    const sd = st.hands > 0 ? ((st.showdownHands / st.hands) * 100).toFixed(1) : "0.0";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${st.name}</strong></td>
      <td class="num">${st.sessions.size}</td>
      <td class="num">${st.hands}</td>
      <td class="num">${buyInsText}</td>
      <td class="num">${allInsCount}</td>
      <td class="num">${vpip} %</td>
      <td class="num">${tb} %</td>
      <td class="num">${sf} %</td>
      <td class="num">${sd} %</td>
      <td class="num ${st.net >= 0 ? "pos" : "neg"}">${st.net >= 0 ? "+" + st.net : st.net}</td>
    `;
    tbody.appendChild(tr);
  });

  const historyBox = document.getElementById("session-hands-history-box");
  const historyBody = document.getElementById("session-hands-history-body");
  if (historyBox && historyBody) {
    if (isSingleSelected && targetSessions[0]) {
      historyBox.classList.remove("hidden");
      historyBody.innerHTML = "";
      (targetSessions[0].hands || []).forEach(h => {
        const totalPot = getHandTotalPot(h);
        const awardsByPlayer = getHandAwardedChipsByPlayer(h);
        const winnersText = Object.entries(awardsByPlayer)
          .filter(([, amt]) => amt > 0)
          .map(([pid, amt]) => `${AppState.players[pid]?.name || "?"} (+${amt})`)
          .join(", ");

        const actionCount = (h.actions || []).filter(a => a.type !== "set_lead").length;
        const timeStr = typeof h.timestamp === "number"
          ? new Date(h.timestamp).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })
          : "-";
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>#${h.handNumber}</td>
          <td>${timeStr}</td>
          <td class="num">${totalPot}</td>
          <td class="pos">${winnersText || "-"}</td>
          <td style="font-size:0.82rem;color:var(--text-muted);">${actionCount} Aktionen</td>
        `;
        historyBody.appendChild(tr);
      });
    } else {
      historyBox.classList.add("hidden");
    }
  }

  renderEquityChart(targetSessions, statsList);
  renderHeadToHeadSection(targetSessions, statsList);
  renderTopHighlightsSection(targetSessions);
}

// [Original: script.js Zeilen 3419–3527] renderEquityChart()
function renderEquityChart(sessions, statsList) {
  const svg = document.getElementById("equity-chart");
  const legend = document.getElementById("chart-legend");
  svg.innerHTML = "";
  legend.innerHTML = "";

  const colors = ["#10b981", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6", "#06b6d4", "#f97316", "#84cc16"];
  const allHands = [...sessions]
    .sort((a, b) => (a.startedAt || a.createdAt || 0) - (b.startedAt || b.createdAt || 0))
    .flatMap(s => s.hands || []);

  sessions.forEach(s => (s.hands || []).forEach(h => allHands.push(h)));

  if (allHands.length === 0 || statsList.length === 0) return;

  const series = {};
  statsList.forEach((st, idx) => {
    series[st.playerId] = {
      playerId: st.playerId,
      name: st.name,
      color: colors[idx % colors.length],
      points: [0],
      hidden: false
    };
  });

  allHands.forEach(h => {
    Object.keys(series).forEach(pid => {
      const prev = series[pid].points[series[pid].points.length - 1];
      series[pid].points.push(prev + Number(h.deltas?.[pid] || 0));
    });
  });

  const W = 900, H = 240, PAD = 20;
  const maxX = Math.max(1, allHands.length);
  const toX = i => PAD + (i / maxX) * (W - 2 * PAD);

  const entries = Object.values(series);
  const itemsByPlayerId = new Map();

  const updateVisualStates = (hoveredPlayerId = null) => {
    const visibleEntries = entries.filter(s => !s.hidden);
    const activeVals = visibleEntries.flatMap(s => s.points);
    const minY = Math.min(0, ...(activeVals.length ? activeVals : [0]));
    const maxY = Math.max(10, ...(activeVals.length ? activeVals : [10]));
    const rangeY = Math.max(1, maxY - minY);
    const toY = v => H - PAD - ((v - minY) / rangeY) * (H - 2 * PAD);
    const zeroY = toY(0);

    svg.innerHTML = "";

    const axis = document.createElementNS("http://www.w3.org/2000/svg", "line");
    axis.setAttribute("x1", PAD);
    axis.setAttribute("x2", W - PAD);
    axis.setAttribute("y1", zeroY);
    axis.setAttribute("y2", zeroY);
    axis.setAttribute("stroke", "#475569");
    axis.setAttribute("stroke-dasharray", "4 4");
    svg.appendChild(axis);

    const hasHover = Boolean(hoveredPlayerId);

    entries.forEach(s => {
      const ref = itemsByPlayerId.get(s.playerId);
      if (!ref) return;

      const shouldDim = hasHover && !s.hidden && s.playerId !== hoveredPlayerId;
      ref.span.classList.toggle("is-hidden-series", s.hidden);
      ref.span.classList.toggle("dimmed", shouldDim);

      if (s.hidden) return;

      const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      poly.setAttribute("fill", "none");
      poly.setAttribute("stroke", s.color);
      poly.setAttribute("stroke-width", hoveredPlayerId === s.playerId ? "3.2" : "2.5");
      poly.setAttribute("points", s.points.map((v, i) => `${toX(i)},${toY(v)}`).join(" "));
      if (shouldDim) {
        poly.classList.add("dimmed");
      }
      svg.appendChild(poly);
    });
  };

  entries.forEach(s => {
    const item = document.createElement("span");
    item.dataset.playerId = s.playerId;
    item.innerHTML = `<span style="color:${s.color};font-weight:700;">■</span> ${s.name}`;

    item.addEventListener("mouseenter", () => {
      if (s.hidden) return;
      updateVisualStates(s.playerId);
    });

    item.addEventListener("mouseleave", () => {
      updateVisualStates(null);
    });

    item.addEventListener("click", () => {
      s.hidden = !s.hidden;
      updateVisualStates(s.hidden ? null : s.playerId);
    });

    legend.appendChild(item);
    itemsByPlayerId.set(s.playerId, { span: item });
  });

  updateVisualStates(null);
}

// [Original: script.js Zeilen 3529–3556] formatPlayerActionsDiagnostic()
function formatPlayerActionsDiagnostic(playerId, hand) {
  const actions = Array.isArray(hand?.actions) ? hand.actions : [];
  const matching = actions.filter(a => a.playerId === playerId);
  const byStreet = {};
  let sumPaid = 0;

  for (const act of matching) {
    const street = act.street || "unknown";
    const paidVal = typeof act.paid === "number" ? act.paid : null;
    if (typeof paidVal === "number") sumPaid += paidVal;
    if (!byStreet[street]) byStreet[street] = [];
    byStreet[street].push(`${act.type}:amt=${act.amount},paid=${paidVal}`);
  }

  const formattedAll = actions.map((a, idx) => {
    const actor = a.playerId
      ? (AppState.players[a.playerId]?.name || a.playerId)
      : (a.seat !== undefined ? `Seat ${a.seat}` : "-");
    return `#${idx + 1} [${a.street || "?"}] ${actor}: ${a.type} (amount=${a.amount}, paid=${a.paid}, allIn=${a.isAllIn})`;
  });

  return {
    actionCount: matching.length,
    sumPaid,
    byStreet,
    formattedAll
  };
}

// [Original: script.js Zeilen 3558–3584] logChipMismatchDiagnostic()
function logChipMismatchDiagnostic(session, hand, player, expectedDelta, storedDelta) {
  const headline = `❌ Session "${session.title || session.id}": Chip-Differenz in Hand #${hand.handNumber} bei ${player.name}`;
  const diag = formatPlayerActionsDiagnostic(player.playerId, hand);
  const diff = storedDelta - expectedDelta;

  const lines = [
    `Session-ID: ${session.id} | Hand-ID: ${hand.id || "-"}`,
    `Spieler: ${player.name} (${player.playerId}) | Start-Stack: ${player.startStack} | End-Stack (Engine): ${player.stack}`,
    `Delta (Gespeichert / Erwartet): ${storedDelta} / ${expectedDelta} (Abweichung: ${diff >= 0 ? "+" + diff : diff})`,
    `Spieler-Aktionen (${diag.actionCount}x, Summe paid=${diag.sumPaid}): ${Object.keys(diag.byStreet).length ? JSON.stringify(diag.byStreet) : "keine"
    }`
  ];

  if (typeof console.groupCollapsed === "function") {
    console.groupCollapsed(headline);
    console.error(lines.join("\n"));
    if (diag.formattedAll.length > 0) {
      console.log("Alle Hand-Aktionen:\n  " + diag.formattedAll.join("\n  "));
    }
    if (hand.deltas) {
      console.log("Hand-Deltas:", hand.deltas);
    }
    console.groupEnd();
  } else {
    console.error([headline, ...lines].join("\n"));
  }
}

// [Original: script.js Zeilen 3586–3687] replayAndValidateSession()
function replayAndValidateSession(session) {
  const adjs = [...(session.adjustments || [])];
  const hands = [...(session.hands || [])];

  for (const hand of hands) {
    const isStud = hand.mode === "stud" || isStudVariant(hand.gameVariant);
    const studCfg = isStud ? getStudConfig(session.sb, session.bb) : null;
    const ante = typeof hand.ante === "number"
      ? hand.ante
      : getAnteForGame(hand.gameVariant, session.bb, session.sb);
    const streets = Array.isArray(hand.streets)
      ? hand.streets
      : getStreetsForGame(hand.gameVariant);

    const engine = new PokerHandEngine({
      seats: hand.startSeats,
      dealerSeat: hand.dealerSeat,
      sb: session.sb,
      bb: session.bb,
      ante,
      streets,
      mode: isStud ? "stud" : "standard",
      bringInSeat: hand.bringInSeat ?? null,
      smallBet: hand.smallBet || (studCfg ? studCfg.smallBet : 0),
      bigBet: hand.bigBet || (studCfg ? studCfg.bigBet : 0),
      gameVariant: hand.gameVariant || "",
      countAnteInMaxRaise: typeof hand.countAnteInMaxRaise === "boolean"
        ? hand.countAnteInMaxRaise
        : true

    });

    for (const a of hand.actions) {
      if (a.type === "ante" || a.type === "blind") continue;
      if (isStud && a.type === "set_lead") {
        engine.setStudLeadSeat(a.seat);
        engine.actions.push({
          street: engine.street,
          type: "set_lead",
          seat: a.seat,
          amount: 0,
          paid: 0,
          isAllIn: false
        });
        continue;
      }
      engine.act(a.playerId, a.type, a.amount);
    }

    if (engine.street === "showdown") {
      if (
        Array.isArray(hand.pots) &&
        hand.pots.length > 0 &&
        hand.pots.some(p => Array.isArray(p.awards) && p.awards.length > 0)
      ) {
        const potSelections = hand.pots.map(pot => {
          if (isHiLoVariant(engine, hand.gameVariant)) {
            const highIds = (pot.awards || []).filter(aw => aw.share === "high").map(aw => aw.playerId);
            const lowIds = (pot.awards || []).filter(aw => aw.share === "low").map(aw => aw.playerId);
            return { highIds, lowIds };
          }
          return (pot.awards || []).map(aw => aw.playerId);
        });
        engine.settleShowdown(potSelections, hand.gameVariant);
      } else if (hand.showdownWinners && hand.showdownWinners.length > 0) {
        engine.settleShowdown(hand.showdownWinners, hand.gameVariant);
      }
    }

    if (engine.street !== "complete") {
      console.error(
        `❌ Session "${session.title || session.id}" (${session.id}): Hand #${hand.handNumber} nicht abgeschlossen (Street: ${engine.street}).`
      );
      throw new Error(`Hand #${hand.handNumber} wurde nicht vollständig abgeschlossen.`);
    }
    engine.verifyChipConservation();

    engine.players.forEach(p => {
      const expectedDelta = p.stack - p.startStack;
      const storedDelta = hand.deltas[p.playerId] || 0;
      if (expectedDelta !== storedDelta) {
        logChipMismatchDiagnostic(session, hand, p, expectedDelta, storedDelta);
        throw new Error(`Chip-Differenz in Hand #${hand.handNumber} bei ${p.name}`);
      }
    });

    validateHandConsistencyV3(hand);
  }

  const { stacks, invested } = computeSessionStacks(session);
  const totalCurrent = Object.values(stacks).reduce((a, b) => a + b, 0);
  const totalInvested = Object.values(invested).reduce((a, b) => a + b, 0);
  const totalNonBuyInAdj = adjs.filter(a => !a.isBuyIn).reduce((s, a) => s + a.amount, 0);

  if (totalCurrent !== totalInvested + totalNonBuyInAdj) {
    console.error(
      `❌ Session "${session.title || session.id}" (${session.id}): Gesamt-Chipbilanz stimmt nicht (Ist: ${totalCurrent}, Soll: ${totalInvested + totalNonBuyInAdj}, Investiert: ${totalInvested}, Non-BuyIn-Adj: ${totalNonBuyInAdj}).`
    );
    throw new Error(`Gesamt-Chipbilanz der Session stimmt nicht (${totalCurrent} vs ${totalInvested + totalNonBuyInAdj}).`);
  }
  return true;
}

// [Original: script.js Zeilen 3693–3718] exportAllData()
async function exportAllData() {
  const selectedId = document.getElementById("export-session-select")?.value || "all";
  const { isSingle, sessionTitle, payload } = buildExportPayload(selectedId);
  
  const slug = sessionTitle
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/gi, "-")
    .replace(/^-|-$/g, "") || "session";
  const filename = isSingle
    ? `poker-session-${slug}.json`
    : `poker-backup-${new Date().toISOString().slice(0, 10)}.json`;

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename; // <-- nutzt den erzeugten Dateinamen
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  if (!isSingle) {
    AppState.lastExportAt = Date.now();;
    syncBackupStatusDot();
  }
}

// [Original: script.js Zeilen 3720–3844] importAndMergeData()
async function importAndMergeData(file) {
  const reportBox = document.getElementById("import-report-box");
  reportBox.classList.remove("hidden");
  reportBox.innerHTML = "<div>Prüfe Datei...</div>";

  try {
    const text = await file.text();
    const rawData = JSON.parse(text);
    const isV1Import = isV1PokerTrackerExport(rawData);

    if (!isV1Import && (!rawData || !rawData.sessions || !rawData.players)) {
      throw new Error("Ungültiges Dateiformat.");
    }

    const v3Data = isV1Import
      ? normalizeV1ToV3Root(rawData)
      : normalizeRootToV3(rawData);

    const idMap = {};
    Object.values(v3Data.players).forEach(impP => {
      const localP = getOrCreatePlayer(impP.name);
      idMap[impP.id] = localP.id;
    });

    let importedCount = 0;
    let updatedCount = 0;
    let skippedOlder = 0;
    const errors = [];

    for (const rawSess of Object.values(v3Data.sessions)) {
      try {
        const mappedSess = JSON.parse(JSON.stringify(rawSess));
        mappedSess.seats.forEach(s => { s.playerId = idMap[s.playerId] || s.playerId; });
        (mappedSess.adjustments || []).forEach(a => { a.playerId = idMap[a.playerId] || a.playerId; });
        (mappedSess.hands || []).forEach(h => {
          h.startSeats.forEach(s => { s.playerId = idMap[s.playerId] || s.playerId; });
          (h.actions || []).forEach(a => {
            if (a.playerId) a.playerId = idMap[a.playerId] || a.playerId;
          });
          if (Array.isArray(h.uncalledReturns)) {
            h.uncalledReturns = h.uncalledReturns.map(u => ({
              ...u,
              playerId: u.playerId ? (idMap[u.playerId] || u.playerId) : u.playerId
            }));
          }
          if (Array.isArray(h.pots)) {
            h.pots = h.pots.map(pot => {
              const mappedContribs = {};
              Object.entries(pot.contributions || {}).forEach(([pid, val]) => {
                mappedContribs[idMap[pid] || pid] = val;
              });
              return {
                ...pot,
                contributions: mappedContribs,
                eligiblePlayers: (pot.eligiblePlayers || []).map(pid => idMap[pid] || pid),
                awards: (pot.awards || []).map(aw => ({
                  ...aw,
                  playerId: idMap[aw.playerId] || aw.playerId
                }))
              };
            });
          }
          if (h.showdown && Array.isArray(h.showdown.players)) {
            h.showdown.players = h.showdown.players.map(pid => idMap[pid] || pid);
          }
          if (h.showdownWinners) {
            h.showdownWinners = h.showdownWinners.map(arr => arr.map(pid => idMap[pid] || pid));
          }
          const newDeltas = {};
          Object.entries(h.deltas || {}).forEach(([pid, val]) => {
            newDeltas[idMap[pid] || pid] = val;
          });
          h.deltas = newDeltas;
        });

        if (isV1Import) {
          (mappedSess.hands || []).forEach(h => validateHandConsistencyV3(h));
        } else {
          replayAndValidateSession(mappedSess);
        }

        const existing = AppState.sessions[mappedSess.id];
        if (!existing) {
          AppState.sessions[mappedSess.id] = mappedSess;
          importedCount++;
        } else if ((mappedSess.updatedAt || 0) > (existing.updatedAt || 0)) {
          AppState.sessions[mappedSess.id] = mappedSess;
          updatedCount++;
        } else {
          skippedOlder++;
        }
      } catch (sessErr) {
        const errMsg = `❌ Session "${rawSess.title || rawSess.id}": ${sessErr.message}`;
        console.error(errMsg, {
          sessionId: rawSess.id,
          updatedAt: rawSess.updatedAt,
          handsCount: (rawSess.hands || []).length,
          error: sessErr
        });
        errors.push(errMsg);
      }
    }

    await persistState();
    renderHomeView();
    if (isViewTableActive()) {
      renderTableView();
      syncUndoButtonState();
    }

    const lines = [
      `✅ Neu übernommen: ${importedCount} Session(s)`,
      `🔄 Aktualisiert (neuerer Stand): ${updatedCount} Session(s)`,
      `⏭ Übersprungen (bereits aktuell): ${skippedOlder} Session(s)`,
      ...errors
    ];
    reportBox.innerHTML = lines.map(l => `<div>${l}</div>`).join("");
    console.log(lines.join("\n"));
    showToast(isV1Import ? "V1-Import abgeschlossen." : "V3-Import abgeschlossen.");
  } catch (err) {
    console.error("Fehler beim Import:", err);
    reportBox.innerHTML = `<div style="color:var(--red);">Fehler beim Import: ${err.message}</div>`;
    showToast("Import fehlgeschlagen.", true);
  }
}

// [Original: script.js Zeilen 3868–3937] convertV1ActionToV3()
function convertV1ActionToV3(rawAct, streetBetByPlayer, playerStacks) {
  const pid = rawAct.player_id || null;
  const rawType = String(rawAct.action_type || "").toLowerCase();
  const amt = Number(rawAct.amount) || 0;
  const street = rawAct.street || "preflop";

  if (!pid) {
    return {
      street,
      playerId: null,
      type: rawType || null,
      amount: amt,
      paid: 0,
      isAllIn: false
    };
  }

  const prevStreetBet = streetBetByPlayer[pid] || 0;
  const remainingStack = Math.max(0, Number(playerStacks[pid] ?? 0));
  let type = rawType;
  let paid = 0;
  let nextStreetBet = prevStreetBet;
  let isAllIn = false;

  if (rawType === "blind" || rawType === "ante") {
    paid = Math.min(remainingStack, amt);
    nextStreetBet = prevStreetBet + paid;
    isAllIn = remainingStack - paid <= 0 && paid > 0;
  } else if (rawType === "fold" || rawType === "check") {
    paid = 0;
  } else if (rawType === "call") {
    // Im V1-Format ist `amount` bei `call` der tatsächlich zusätzlich bezahlte Betrag auf dieser Street
    paid = Math.min(remainingStack, Math.max(0, amt));
    nextStreetBet = prevStreetBet + paid;
    isAllIn = remainingStack - paid <= 0 && paid > 0;
  } else if (rawType === "bet" || rawType === "raise") {
    type = "raise";
    // Wenn bereits ein Blind auf dieser Street liegt und `amt` nach einem Blind (z. B. 10 -> 140)
    // als voller Raise-Betrag gemeint ist, aber den Blind nicht mitzählt, addiert `amt` direkt.
    // Falls `amt` bereits den vollen Street-Stand inkl. Blind angibt und >= prevStreetBet ist,
    // nutzen wir `amt - prevStreetBet`, außer wenn die Summe aus Blinds + Raises exakt `amt` ergibt.
    const directPaid = Math.max(0, amt);
    const diffPaid = Math.max(0, amt - prevStreetBet);
    paid = Math.min(remainingStack, prevStreetBet > 0 && directPaid + prevStreetBet <= remainingStack + prevStreetBet ? directPaid : diffPaid);
    nextStreetBet = prevStreetBet + paid;
    isAllIn = remainingStack - paid <= 0 && paid > 0;
  } else if (rawType === "all_in" || rawType === "allin") {
    type = "allin";
    // Im V1-Format ist `amount` bei `all_in` der zusätzlich nachgeschobene Betrag
    paid = Math.min(remainingStack, amt > 0 ? amt : remainingStack);
    nextStreetBet = prevStreetBet + paid;
    isAllIn = true;
  } else {
    paid = Math.min(remainingStack, Math.max(0, amt));
    nextStreetBet = prevStreetBet + paid;
    isAllIn = remainingStack - paid <= 0 && paid > 0;
  }

  streetBetByPlayer[pid] = nextStreetBet;
  playerStacks[pid] = Math.max(0, remainingStack - paid);

  return {
    street,
    playerId: pid,
    type,
    amount: amt,
    paid,
    isAllIn
  };
}

// [Original: script.js Zeilen 3938–4118] convertV1HandToV3()
function convertV1HandToV3(rawHand, sessionDefaults = {}) {
  const startSeats = (rawHand.players || []).map(p => ({
    playerId: p.player_id,
    name: sessionDefaults.playerNameById?.[p.player_id] || p.player_id,
    seat: Number(p.seat_position) + 1,
    stack: Number(p.starting_stack) || 0
  }));

  const playerStacks = {};
  const committedByPlayer = {};
  startSeats.forEach(s => {
    playerStacks[s.playerId] = s.stack;
    committedByPlayer[s.playerId] = 0;
  });

  let currentStreet = null;
  let streetBetByPlayer = {};

  const actions = (rawHand.actions || []).map(act => {
    const actStreet = act.street || "preflop";
    if (actStreet !== currentStreet) {
      currentStreet = actStreet;
      streetBetByPlayer = {};
    }
    const v3Act = convertV1ActionToV3({ ...act, street: actStreet }, streetBetByPlayer, playerStacks);
    if (v3Act.playerId && typeof v3Act.paid === "number") {
      committedByPlayer[v3Act.playerId] = (committedByPlayer[v3Act.playerId] || 0) + v3Act.paid;
    }
    return v3Act;
  });

  const deltas = {};
  const showdownPlayers = [];
  (rawHand.results || []).forEach(r => {
    if (!r.player_id) return;
    deltas[r.player_id] = Number(r.net_chip_change) || 0;
    if (r.reached_showdown) showdownPlayers.push(r.player_id);
  });

  startSeats.forEach(s => {
    if (deltas[s.playerId] === undefined) deltas[s.playerId] = 0;
  });

  const awardsByPotIdx = new Map();
  const awardsByPlayer = {};
  (rawHand.pot_awards || []).forEach(pa => {
    const idx = Number(pa.pot_index) || 0;
    const amt = Number(pa.amount) || 0;
    if (!awardsByPotIdx.has(idx)) awardsByPotIdx.set(idx, []);
    awardsByPotIdx.get(idx).push({
      playerId: pa.player_id,
      amount: amt,
      share: "whole"
    });
    if (pa.player_id) {
      awardsByPlayer[pa.player_id] = (awardsByPlayer[pa.player_id] || 0) + amt;
    }
  });

  // Soll-Paid aus Delta und Awards abgleichen, falls V1-Aktionsbeträge (raise/all_in) anders gezählt wurden
  startSeats.forEach(s => {
    const pid = s.playerId;
    const maxStack = Math.max(0, Number(s.stack) || 0);
    const awarded = awardsByPlayer[pid] || 0;
    const delta = Number(deltas[pid]) || 0;
    const expectedPaid = Math.max(0, Math.min(maxStack, awarded - delta));

    const playerActions = actions.filter(a => a.playerId === pid && typeof a.paid === "number" && a.paid > 0);
    const currentPaidSum = playerActions.reduce((sum, a) => sum + a.paid, 0);

    if (currentPaidSum !== expectedPaid && playerActions.length > 0) {
      if (currentPaidSum > 0) {
        let assigned = 0;
        for (let i = 0; i < playerActions.length; i++) {
          if (i === playerActions.length - 1) {
            playerActions[i].paid = Math.max(0, expectedPaid - assigned);
          } else {
            const share = Math.floor((expectedPaid * playerActions[i].paid) / currentPaidSum);
            playerActions[i].paid = share;
            assigned += share;
          }
        }
      } else {
        playerActions[playerActions.length - 1].paid = expectedPaid;
      }

      committedByPlayer[pid] = actions
        .filter(a => a.playerId === pid)
        .reduce((sum, a) => sum + (Number(a.paid) || 0), 0);
    }
  });

  const totalCommitted = Object.values(committedByPlayer).reduce((s, v) => s + v, 0);
  const totalAwards = (rawHand.pot_awards || []).reduce((s, pa) => s + (Number(pa.amount) || 0), 0);
  const potAmount = Number(rawHand.total_pot) || totalAwards || totalCommitted;

  // Anteile auf `potAmount` normieren, damit Pot-Amount === Summe(Contributions) gilt
  const contributions = {};
  const positiveEntries = Object.entries(committedByPlayer).filter(([, c]) => c > 0);
  if (potAmount > 0 && positiveEntries.length > 0) {
    const rawSum = positiveEntries.reduce((s, [, c]) => s + c, 0);
    let assigned = 0;
    const shares = positiveEntries.map(([pid, c]) => {
      const exact = rawSum > 0
        ? Math.floor((potAmount * c) / rawSum)
        : Math.floor(potAmount / positiveEntries.length);
      assigned += exact;
      return { pid, share: exact };
    });
    let rem = potAmount - assigned;
    for (let i = 0; i < shares.length && rem > 0; i++) {
      shares[i].share += 1;
      rem--;
    }
    shares.forEach(s => {
      if (s.share > 0) contributions[s.pid] = s.share;
    });
  }

  const eligiblePlayers = startSeats
    .map(s => s.playerId)
    .filter(pid => {
      const res = (rawHand.results || []).find(r => r.player_id === pid);
      if (res) return Boolean(res.reached_showdown || res.won_hand || (Number(res.net_chip_change) || 0) > 0);
      return (committedByPlayer[pid] || 0) > 0;
    });

  const potIndices = awardsByPotIdx.size > 0
    ? Array.from(awardsByPotIdx.keys()).sort((a, b) => a - b)
    : [0];

  const pots = potIndices.map((pIdx, arrIdx) => {
    const awards = awardsByPotIdx.get(pIdx) || [];
    const amt = arrIdx === 0
      ? potAmount
      : awards.reduce((s, a) => s + (Number(a.amount) || 0), 0);

    return {
      potIndex: pIdx,
      type: pIdx === 0 ? "main" : "side",
      amount: amt,
      contributions: pIdx === 0 ? contributions : {},
      eligiblePlayers: eligiblePlayers.length > 0 ? eligiblePlayers : startSeats.map(s => s.playerId),
      rake: 0,
      awards
    };
  });

  const ts = parseIsoTimestampMs(rawHand.timestamp);
  const compTs = parseIsoTimestampMs(rawHand.completed_at);

  return {
    id: rawHand.id || uuid(),
    handNumber: rawHand.hand_number ?? null,
    timestamp: ts,
    completedAt: compTs,
    dealerSeat: Number(rawHand.dealer_seat) + 1,
    gameVariant: sessionDefaults.gameVariant || "NL Hold'em (NLH)",
    mode: "standard",
    ante: 0,
    bringInSeat: null,
    smallBet: null,
    bigBet: null,
    streets: ["preflop", "flop", "turn", "river"],
    startSeats,
    actions,
    uncalledReturns: [],
    pots,
    showdown: showdownPlayers.length > 0
      ? {
        players: showdownPlayers,
        revealed: false,
        cards: null,
        evaluations: null
      }
      : null,
    showdownWinners: pots.map(p => (p.awards || []).map(a => a.playerId)),
    deltas,
    logs: []
  };
}

// [Original: script.js Zeilen 4120–4198] normalizeV1ToV3Root()
function normalizeV1ToV3Root(rawData) {
  console.log("V1-Import: Konvertiere Daten in V3-Format...");
  const playersMap = {};
  const playerNameById = {};

  (rawData.players || []).forEach(p => {
    if (!p || !p.id) return;
    playersMap[p.id] = {
      id: p.id,
      name: String(p.name || "").trim() || "Unbekannt"
    };
    playerNameById[p.id] = playersMap[p.id].name;
  });

  const sessionsMap = {};

  (rawData.sessions || []).forEach(rawSess => {
    if (!rawSess || !rawSess.id) return;

    const seats = (rawSess.players || []).map(sp => ({
      playerId: sp.player_id,
      name: playerNameById[sp.player_id] || sp.player_id,
      seat: Number(sp.seat_position) + 1,
      initialStack: Number(sp.starting_stack) || 0
    }));

    const adjustments = [];
    (rawSess.players || []).forEach(sp => {
      (sp.adjustments || []).forEach(adj => {
        const amt = Number(adj.amount) || 0;
        if (amt === 0) return;
        adjustments.push({
          id: adj.id || uuid(),
          playerId: sp.player_id,
          amount: amt,
          isBuyIn: adj.adjustment_type === "rebuy" || amt > 0,
          timestamp: parseIsoTimestampMs(adj.created_at) ?? Date.now()
        });
      });
    });

    const hands = (rawSess.hands || []).map(h =>
      convertV1HandToV3(h, { playerNameById, gameVariant: "NL Hold'em (NLH)" })
    );

    const createdAt = parseIsoTimestampMs(rawSess.start_time) ?? parseIsoTimestampMs(rawSess.updated_at);
    const updatedAt = parseIsoTimestampMs(rawSess.updated_at) ?? parseIsoTimestampMs(rawSess.end_time) ?? createdAt;
    const endedAt = parseIsoTimestampMs(rawSess.end_time);

    sessionsMap[rawSess.id] = {
      id: rawSess.id,
      title: rawSess.title || "Importierte Session",
      sb: Number(rawSess.small_blind) || 5,
      bb: Number(rawSess.big_blind) || 10,
      status: rawSess.status || "completed",
      createdAt,
      updatedAt,
      startedAt: createdAt,
      endedAt,
      dealerSeat: hands.length > 0 ? hands[0].dealerSeat : 1,
      gameMode: "NL Hold'em (NLH)",
      rotationIndex: 0,
      orbitMode: "single",
      orbitHandCount: hands.length,
      uiState: createDefaultUiState(AppState),
      seats,
      adjustments,
      hands
    };
  });

  return {
    app: "PokerTrackerDesktop",
    version: 3,
    exportedAt: rawData.exported_at || new Date().toISOString(),
    players: playersMap,
    sessions: sessionsMap
  };
}

// [Original: script.js Zeilen 5613–5644] boot() IIFE
(async function boot() {
  const isPersistent = await Database.init();
  if (!isPersistent) {
    document.getElementById("storage-warning")?.classList.remove("hidden");
  }

  const rawSaved = await Database.loadRaw(STORAGE_KEY_V3) || await Database.loadRaw(STORAGE_KEY_V2_LEGACY);
  if (rawSaved) {
    const v3Saved = normalizeRootToV3(rawSaved);
    AppState.players = v3Saved.players || {};
    AppState.sessions = v3Saved.sessions || {};
    AppState.activeSessionId = rawSaved.activeSessionId || null;
    AppState.lastExportAt = rawSaved.lastExportAt || null;

    const uiState = createDefaultUiState(rawSaved.uiState || rawSaved);
    AppState.layoutResizerXPct = uiState.resizerXPct;
    AppState.layoutResizerYHeight = uiState.resizerYHeight;
    AppState.layoutResizerProtocolHeight = uiState.resizerProtocolHeight;

    if (typeof rawSaved.countAnteInMaxRaise === "boolean") {
      AppState.countAnteInMaxRaise = rawSaved.countAnteInMaxRaise;
    }
  }

  bindEvents();
  checkBackupReminder();

  if (AppState.activeSessionId && AppState.sessions[AppState.activeSessionId]?.status === "active") {
    document.getElementById("nav-table").classList.remove("hidden");
  }
  renderHomeView();
})();

// [Original: script.js Zeilen 5646–5672] clearSessionsMemory()
async function clearSessionsMemory({ keepActive = false, clearPlayers = false } = {}) {
  const activeId = AppState.activeSessionId;

  if (keepActive && activeId && AppState.sessions[activeId]) {
    const activeSession = AppState.sessions[activeId];
    AppState.sessions = { [activeId]: activeSession };
  } else {
    AppState.sessions = {};
    AppState.activeSessionId = null;
    AppState.liveEngine = null;
    AppState.liveHandStartedAt = null;
    document.getElementById("nav-table")?.classList.add("hidden");
  }

  if (clearPlayers) {
    AppState.players = {};
  }

  AppState.draftSeats = [];
  await persistState();
  renderHomeView();
  showToast(
    keepActive && AppState.activeSessionId
      ? "Alle anderen Sessions gelöscht."
      : "Alle gespeicherten Sessions gelöscht."
  );
}

// [Original: script.js Zeilen 5713–5741] populateExportSessionSelect()
function populateExportSessionSelect() {
  const select = document.getElementById("export-session-select");
  if (!select) return;

  const prevValue = select.value || "all";
  const sessions = Object.values(AppState.sessions || {})
    .sort((a, b) => (b.startedAt || b.createdAt || 0) - (a.startedAt || a.createdAt || 0));

  select.innerHTML = "";
  const allOpt = document.createElement("option");
  allOpt.value = "all";
  allOpt.textContent = `Alle Sessions (${sessions.length} – Vollbackup)`;
  select.appendChild(allOpt);

  sessions.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.id;
    const ts = s.startedAt || s.createdAt;
    const dateStr = ts ? new Date(ts).toLocaleDateString("de-DE") : "Ohne Datum";
    const handCount = (s.hands || []).length;
    const statusTag = s.status === "completed" ? "" : " · aktiv";
    opt.textContent = `${dateStr} – ${s.title || "Unbenannte Session"} (${handCount} Hände${statusTag})`;
    select.appendChild(opt);
  });

  select.value = (prevValue === "all" || AppState.sessions?.[prevValue]) ? prevValue : "all";
  updateExportScopeUI();
  syncBackupStatusDot();
}

// [Original: script.js Zeilen 5743–5795] buildExportPayload()
function buildExportPayload(selectedSessionId = "all") {
  const allSessions = AppState.sessions || {};
  const allPlayers = AppState.players || {};
  const isSingle = selectedSessionId !== "all" && allSessions[selectedSessionId];

  const sessionsOut = {};
  const playersOut = {};

  const targetSessions = isSingle ? [allSessions[selectedSessionId]] : Object.values(allSessions);

  const playerIds = new Set();

  targetSessions.forEach(s => {
    const hands = (s.hands || []).map(h =>
      typeof migrateHandV2ToV3 === "function" ? migrateHandV2ToV3(h, s) : h
    );
    sessionsOut[s.id] = { ...s, hands };

    if (isSingle) {
      (s.seats || []).forEach(seat => seat.playerId && playerIds.add(seat.playerId));
      (s.adjustments || []).forEach(a => a.playerId && playerIds.add(a.playerId));
      hands.forEach(h => {
        (h.startSeats || []).forEach(seat => seat.playerId && playerIds.add(seat.playerId));
        Object.keys(h.deltas || {}).forEach(pid => playerIds.add(pid));
        (h.actions || []).forEach(a => a.playerId && playerIds.add(a.playerId));
        (h.pots || []).forEach(pot => {
          Object.keys(pot.contributions || {}).forEach(pid => playerIds.add(pid));
          (pot.awards || []).forEach(aw => aw.playerId && playerIds.add(aw.playerId));
        });
      });
    }
  });

  if (isSingle) {
    playerIds.forEach(pid => {
      if (allPlayers[pid]) playersOut[pid] = allPlayers[pid];
    });
  } else {
    Object.assign(playersOut, allPlayers);
  }

  return {
    isSingle: Boolean(isSingle),
    sessionTitle: isSingle ? (allSessions[selectedSessionId].title || selectedSessionId) : "",
    payload: {
      app: "PokerTrackerDesktop",
      version: 3,
      exportedAt: new Date().toISOString(),
      players: playersOut,
      sessions: sessionsOut
    }
  };
}

// -------------------------------------------------------------------------
// B. POKERHANDENGINE — ANPASSUNGSBEDÜRFTIGE METHODEN
// -------------------------------------------------------------------------
class PokerHandEngineOld {

  // [Original: script.js Zeilen 153–225] PokerHandEngine.constructor()
  constructor({
    seats,
    dealerSeat,
    sb,
    bb,
    ante = 0,
    streets = null,
    mode = "standard",
    bringInSeat = null,
    smallBet = 0,
    bigBet = 0,
    maxBetsPerStreet = 4,
    gameVariant = "",
    countAnteInMaxRaise = false
  }) {
    this.sb = sb;
    this.bb = bb;
    this.ante = Math.max(0, Number(ante) || 0);
    this.countAnteInMaxRaise = Boolean(countAnteInMaxRaise);
    this.dealerSeat = dealerSeat;
    this.mode = mode;
    this.gameVariant = gameVariant;
    this.isPotLimit =
      gameVariant === "Pot-Limit Omaha (PLO)" ||
      gameVariant === "Omaha-8 (O8)";
    this.isFixedLimit =
      gameVariant === "Limit Hold'em (LH)" ||
      gameVariant === "Badugi (Badugi)" ||
      gameVariant === "2-7 Triple Draw (2-7 TD)";


    this.isHiLo = isHiLoVariant(this, gameVariant);
    this.bringInSeat = bringInSeat;
    this.initialBringInSeat = bringInSeat;
    this.smallBet = smallBet || bb * 3;
    this.bigBet = bigBet || bb * 6;
    this.maxBetsPerStreet = maxBetsPerStreet;
    this.betsThisStreet = 0;
    this.bringInPending = false;
    this.streets = Array.isArray(streets) && streets.length > 0
      ? streets
      : ["preflop", "flop", "turn", "river"];

    this.players = seats
      .filter(p => (p.stack || 0) > 0)
      .slice()
      .sort((a, b) => a.seat - b.seat)
      .map(p => ({
        playerId: p.playerId,
        name: p.name,
        seat: p.seat,
        startStack: p.stack,
        stack: p.stack,
        streetBet: 0,
        totalCommitted: 0,
        folded: false,
        allIn: false,
        actedThisStreet: false,
        position: ""
      }));
    this.street = this.streets[0];
    this.currentBet = 0;
    this.minRaise = this.mode === "stud"
      ? this.getCurrentStudIncrement()
      : this.isFixedLimit ? this.getCurrentLimitIncrement() : bb;
    this.turnIndex = -1;
    this.actions = [];
    this.uncalledReturns = [];
    this.logs = [];
    this.payouts = {};

    this._assignPositionsAndPostBlinds();
  }

  // [Original: script.js Zeilen 237–245] PokerHandEngine.hasActionsOnCurrentStreet()
  hasActionsOnCurrentStreet() {
    return this.actions.some(
      a =>
        a.street === this.street &&
        a.type !== "ante" &&
        a.type !== "blind" &&
        a.type !== "set_lead"
    );
  }

  // [Original: script.js Zeilen 249–273] PokerHandEngine.setStudLeadSeat()
  setStudLeadSeat(targetSeat) {
    if (this.mode !== "stud") return;
    if (this.hasActionsOnCurrentStreet()) {
      throw new Error("BI / Betting Lead kann nur vor der ersten Aktion der Street geändert werden.");
    }
    const targetPlayer = this.players.find(p => p.seat === targetSeat && !p.folded && !p.allIn)
      || this.players.find(p => p.seat === targetSeat && !p.folded);
    if (!targetPlayer) return;

    this.bringInSeat = targetPlayer.seat;
    if (this.street === "3rd") {
      this.initialBringInSeat = targetPlayer.seat;
    }
    this.turnIndex = this.players.indexOf(targetPlayer);

    this.players.forEach(p => {
      if (p.seat === this.bringInSeat) {
        p.position = "BI";
      } else if (p.seat === this.dealerSeat) {
        p.position = "BTN";
      } else {
        p.position = `S${p.seat}`;
      }
    });
  }

  // [Original: script.js Zeilen 275–340] PokerHandEngine._assignPositionsAndPostBlinds()
  _assignPositionsAndPostBlinds() {
    const n = this.players.length;
    if (n < 2) throw new Error("Mindestens 2 aktive Spieler mit Chips erforderlich.");

    let btnIdx = this.players.findIndex(p => p.seat === this.dealerSeat);
    if (btnIdx === -1) {
      btnIdx = this.players.findIndex(p => p.seat > this.dealerSeat);
      if (btnIdx === -1) btnIdx = 0;
      this.dealerSeat = this.players[btnIdx].seat;
    }

    const ordered = [];
    for (let i = 0; i < n; i++) {
      ordered.push(this.players[(btnIdx + i) % n]);
    }

    if (this.ante > 0) {
      ordered.forEach(p => this._postAnte(p, this.ante));
    }

    if (this.mode === "stud") {
      const biPlayer =
        this.players.find(p => p.seat === this.bringInSeat && !p.allIn) ||
        this.players.find(p => p.seat === this.bringInSeat) ||
        ordered[1 % n];

      this.bringInSeat = biPlayer.seat;
      this.initialBringInSeat = biPlayer.seat;
      ordered.forEach((p, idx) => {
        if (p.seat === this.bringInSeat) p.position = "BI";
        else if (idx === 0) p.position = "BTN";
        else p.position = `S${p.seat}`;
      });

      this.bringInPending = true;
      this.betsThisStreet = 0;
      this.currentBet = 0;
      this.turnIndex = this.players.indexOf(biPlayer);
    } else if (n === 2) {
      ordered[0].position = "BTN/SB";
      ordered[1].position = "BB";
      this._postBlind(ordered[0], this.sb, "SB");
      this._postBlind(ordered[1], this.bb, "BB");
      this.turnIndex = this.players.indexOf(ordered[0]);
    } else {
      const posLabels = ["BTN", "SB", "BB", "UTG", "UTG+1", "MP", "LJ", "HJ", "CO"];
      ordered.forEach((p, idx) => {
        if (idx < 3) p.position = posLabels[idx];
        else if (idx === n - 1) p.position = "CO";
        else if (idx === n - 2 && n >= 5) p.position = "HJ";
        else p.position = posLabels[idx] || `Seat ${p.seat}`;
      });
      this._postBlind(ordered[1], this.sb, "SB");
      this._postBlind(ordered[2], this.bb, "BB");
      this.turnIndex = this.players.indexOf(ordered[3 % n]);
    }

    this.currentBet = Math.max(...this.players.map(p => p.streetBet));
    this.minRaise = this.mode === "stud" ? this.getCurrentStudIncrement() : this.bb;

    if (this.players.filter(p => !p.folded && !p.allIn).length === 0) {
      this._checkStreetOrHandProgress();
    } else {
      this._advanceTurnIfNeeded();
    }
  }

  // [Original: script.js Zeilen 342–358] PokerHandEngine._postAnte()
  _postAnte(player, amount) {
    if (!player || player.stack <= 0) return;
    const actual = Math.min(player.stack, amount);
    if (actual <= 0) return;
    player.stack -= actual;
    player.totalCommitted += actual;
    if (player.stack === 0) player.allIn = true;
    this.actions.push({
      street: this.street,
      playerId: player.playerId,
      type: "ante",
      amount: actual,
      paid: actual,
      isAllIn: Boolean(player.allIn)
    });
    this.logs.push(`${player.name} setzt Ante ${actual}${player.allIn ? " (All-In)" : ""}`);
  }

  // [Original: script.js Zeilen 360–377] PokerHandEngine._postBlind()
  _postBlind(player, amount, label) {
    const actual = Math.min(player.stack, amount);
    player.stack -= actual;
    player.streetBet += actual;
    player.totalCommitted += actual;
    if (player.stack === 0) player.allIn = true;
    if (actual > 0) {
      this.actions.push({
        street: this.street,
        playerId: player.playerId,
        type: "blind",
        amount: actual,
        paid: actual,
        isAllIn: Boolean(player.allIn)
      });
    }
    this.logs.push(`${player.name} (${label}) setzt ${actual}`);
  }

  // [Original: script.js Zeilen 384–481] PokerHandEngine.getLegalActions()
  getLegalActions() {
    const p = this.getActivePlayer();
    if (!p) return null;
    const maxTotal = p.streetBet + p.stack;
    const canAllIn = p.stack > 0;

    if (this.mode === "stud") {
      const inc = this.getCurrentStudIncrement();

      if (this.street === "3rd" && this.bringInPending) {
        const biAmount = Math.min(this.bb, p.stack);
        const completeTarget = Math.min(this.smallBet, maxTotal);
        return {
          playerId: p.playerId,
          toCall: biAmount,
          canCheck: false,
          canCall: biAmount > 0,
          canRaise: maxTotal > biAmount && p.stack > biAmount,
          canAllIn,
          isBringInChoice: true,
          isBringInOpen: true,
          isCapped: false,
          betsThisStreet: 0,
          maxBetsPerStreet: this.maxBetsPerStreet,
          studIncrement: inc,
          minRaiseTo: completeTarget,
          maxRaiseTo: completeTarget,
          allInTotal: maxTotal
        };
      }

      const toCall = Math.max(0, this.currentBet - p.streetBet);
      const canCheck = toCall === 0;
      const canCall = toCall > 0 && p.stack > 0;
      const isBringInOpen = this.street === "3rd" && this.currentBet === this.bb && this.betsThisStreet === 1;
      const targetRaiseTo = isBringInOpen ? this.smallBet : this.currentBet + inc;
      const clampedTarget = Math.min(targetRaiseTo, maxTotal);
      const isCapped = this.betsThisStreet >= this.maxBetsPerStreet;
      const canRaise = !isCapped && maxTotal > this.currentBet && p.stack > toCall;

      return {
        playerId: p.playerId,
        toCall,
        canCheck,
        canCall,
        canRaise,
        canAllIn,
        isBringInChoice: false,
        isBringInOpen,
        isCapped,
        betsThisStreet: this.betsThisStreet,
        maxBetsPerStreet: this.maxBetsPerStreet,
        studIncrement: inc,
        minRaiseTo: clampedTarget,
        maxRaiseTo: clampedTarget,
        allInTotal: maxTotal
      };
    }

    const toCall = Math.max(0, this.currentBet - p.streetBet);
    const canCheck = toCall === 0;
    const canCall = toCall > 0 && p.stack > 0;

    if (this.isFixedLimit) {
      const increment = this.getCurrentLimitIncrement();
      const target = Math.min(this.currentBet + increment, maxTotal);
      const isCapped = this.betsThisStreet >= this.maxBetsPerStreet;
      const canRaise = !isCapped && maxTotal > this.currentBet && p.stack > toCall;
      return {
        playerId: p.playerId, toCall, canCheck, canCall, canRaise,
        canAllIn: canAllIn && !isCapped && maxTotal <= target,
        isCapped, betsThisStreet: this.betsThisStreet,
        maxBetsPerStreet: this.maxBetsPerStreet,
        minRaiseTo: target, maxRaiseTo: target, allInTotal: maxTotal,
        fixedLimitIncrement: increment
      };
    }

    const minRaiseTo = this.currentBet + this.minRaise;
    const totalCommitted = this.players.reduce((sum, player) => sum + player.totalCommitted, 0);
    const excludeAntes = !this.countAnteInMaxRaise && this.street === "preflop";
    const totalAntes = excludeAntes
      ? this.actions.reduce((sum, a) => (a.type === "ante" ? sum + (Number(a.paid) || 0) : sum), 0)
      : 0;
    const potBeforeAction = Math.max(0, totalCommitted - totalAntes);
    const potLimitRaiseTo = this.currentBet + potBeforeAction + toCall;
    const maxRaiseTo = this.isPotLimit ? Math.min(maxTotal, potLimitRaiseTo) : maxTotal;
    const canRaise = maxRaiseTo > this.currentBet && p.stack > toCall;

    return {
      playerId: p.playerId,
      toCall, canCheck, canCall, canRaise,
      canAllIn: canAllIn && (!this.isPotLimit || maxTotal <= maxRaiseTo),
      minRaiseTo: Math.min(minRaiseTo, maxRaiseTo),
      maxRaiseTo, allInTotal: maxTotal
    };

  }

  // [Original: script.js Zeilen 483–590] PokerHandEngine.act()
  act(playerId, type, amount = 0) {
    const p = this.getActivePlayer();
    if (!p || p.playerId !== playerId) throw new Error("Spieler ist nicht am Zug.");
    const legal = this.getLegalActions();
    const committedBefore = p.totalCommitted;
    const streetBefore = this.street;
    let recordedAmount = 0;

    if (this.mode === "stud" && legal.isBringInChoice && type === "call") {
      const pay = Math.min(p.stack, legal.toCall);
      p.stack -= pay;
      p.streetBet += pay;
      p.totalCommitted += pay;
      if (p.stack === 0) p.allIn = true;
      p.actedThisStreet = true;
      this.bringInPending = false;
      this.currentBet = p.streetBet;
      this.betsThisStreet = 1;
      recordedAmount = pay;
      this.logs.push(`${p.name} (BI): Bring-In ${pay}${p.allIn ? " (All-In)" : ""}`);
    } else if (type === "fold") {
      p.folded = true;
      p.actedThisStreet = true;
      if (this.mode === "stud" && legal.isBringInChoice) {
        this.bringInPending = false;
      }
      recordedAmount = 0;
      this.logs.push(`${p.name}: Fold`);
    } else if (type === "check") {
      if (!legal.canCheck) throw new Error("Check nicht möglich.");
      p.actedThisStreet = true;
      recordedAmount = 0;
      this.logs.push(`${p.name}: Check`);
    } else if (type === "call") {
      const pay = Math.min(p.stack, legal.toCall);
      p.stack -= pay;
      p.streetBet += pay;
      p.totalCommitted += pay;
      if (p.stack === 0) p.allIn = true;
      p.actedThisStreet = true;
      recordedAmount = pay;
      this.logs.push(`${p.name}: Call ${pay}${p.allIn ? " (All-In)" : ""}`);
    } else if (type === "raise" || type === "allin") {
      const targetTotal = type === "allin" ? legal.allInTotal : Number(amount);
      if (targetTotal > legal.maxRaiseTo) throw new Error("Einsatz überschreitet das zulässige Maximum.");
      if (targetTotal <= this.currentBet && targetTotal < legal.allInTotal) {
        throw new Error("Raise muss höher als der aktuelle Einsatz sein.");
      }
      const add = targetTotal - p.streetBet;
      if (add > p.stack) throw new Error("Nicht genügend Chips.");
      const raiseDiff = targetTotal - this.currentBet;
      const requiredRaise = this.isFixedLimit ? this.getCurrentLimitIncrement() : this.minRaise;
      const isFullRaise = raiseDiff >= requiredRaise;
      const wasAboveCurrent = targetTotal > this.currentBet;

      p.stack -= add;
      p.streetBet += add;
      p.totalCommitted += add;
      if (p.stack === 0) p.allIn = true;
      p.actedThisStreet = true;
      recordedAmount = type === "allin" ? p.streetBet : Number(amount);

      if (this.mode === "stud" && legal.isBringInChoice) {
        this.bringInPending = false;
      }

      if (wasAboveCurrent) {
        this.betsThisStreet++;
        if (isFullRaise || this.mode === "stud" || this.isFixedLimit) {
          this.minRaise = this.mode === "stud"
            ? this.getCurrentStudIncrement()
            : this.isFixedLimit ? this.getCurrentLimitIncrement() : raiseDiff;
          this.players.forEach(other => {
            if (other.playerId !== p.playerId && !other.folded && !other.allIn) {
              other.actedThisStreet = false;
            }
          });
        }
        this.currentBet = targetTotal;
      }

      const verb = this.mode === "stud" && legal.isBringInOpen
        ? "Complete auf"
        : this.mode === "stud" && this.betsThisStreet === 1
          ? "Bet"
          : "Raise auf";

      this.logs.push(
        wasAboveCurrent
          ? `${p.name}: ${verb} ${targetTotal}${p.allIn ? " (All-In)" : ""}`
          : `${p.name}: Call ${add} (All-In)`
      );
    } else {
      throw new Error("Unbekannte Aktion: " + type);
    }

    const paid = Math.max(0, p.totalCommitted - committedBefore);
    this.actions.push({
      street: streetBefore,
      playerId,
      type,
      amount: recordedAmount,
      paid,
      isAllIn: Boolean(p.allIn)
    });

    this._checkStreetOrHandProgress();
  }

  // [Original: script.js Zeilen 592–654] PokerHandEngine._checkStreetOrHandProgress()
  _checkStreetOrHandProgress() {
    const remaining = this.players.filter(p => !p.folded);
    if (remaining.length === 1) {
      this._returnUncalledBets();
      const winner = remaining[0];
      const totalPot = this.players.reduce((s, p) => s + p.totalCommitted, 0);
      winner.stack += totalPot;
      this.payouts[winner.playerId] = (this.payouts[winner.playerId] || 0) + totalPot;
      this.street = "complete";
      this.logs.push(`🏆 ${winner.name} gewinnt ${totalPot} (alle anderen haben gefoldet)`);
      this.verifyChipConservation();
      return;
    }

    const canStillAct = remaining.filter(p => !p.allIn);
    const allMatched = !this.bringInPending &&
      canStillAct.every(p => p.actedThisStreet && p.streetBet === this.currentBet);

    if (allMatched) {
      this._returnUncalledBets();
      if (canStillAct.length <= 1) {
        this.street = "showdown";
        this.logs.push(`--- All-In Showdown ---`);
        return;
      }

      const order = [...this.streets, "showdown"];
      const nextIdx = order.indexOf(this.street) + 1;
      this.street = order[nextIdx] || "showdown";

      if (this.street === "showdown") {
        this.logs.push(`--- Showdown ---`);
        return;
      }

      this.players.forEach(p => {
        p.streetBet = 0;
        p.actedThisStreet = false;
      });
      this.currentBet = 0;
      this.betsThisStreet = 0;
      this.bringInPending = false;
      this.minRaise = this.mode === "stud"
        ? this.getCurrentStudIncrement()
        : this.isFixedLimit ? this.getCurrentLimitIncrement() : this.bb;
      this.logs.push(`--- ${this.street.toUpperCase()} ---`);

      if (this.mode === "stud") {
        const leadPlayer = this.players.find(p => p.seat === this.bringInSeat && !p.folded && !p.allIn)
          || canStillAct[0];
        if (leadPlayer) {
          this.setStudLeadSeat(leadPlayer.seat);
        }
      } else {
        const btnIdx = this.players.findIndex(p => p.seat === this.dealerSeat);
        this.turnIndex = (btnIdx + 1) % this.players.length;
        this._advanceTurnIfNeeded();
      }
    } else {
      this.turnIndex = (this.turnIndex + 1) % this.players.length;
      this._advanceTurnIfNeeded();
    }
  }

  // [Original: script.js Zeilen 664–682] PokerHandEngine._returnUncalledBets()
  _returnUncalledBets() {
    const sortedBets = this.players
      .map(p => ({ p, bet: p.streetBet }))
      .sort((a, b) => b.bet - a.bet);

    if (sortedBets.length >= 2 && sortedBets[0].bet > sortedBets[1].bet) {
      const uncalled = sortedBets[0].bet - sortedBets[1].bet;
      const leader = sortedBets[0].p;
      leader.streetBet -= uncalled;
      leader.totalCommitted -= uncalled;
      leader.stack += uncalled;
      this.uncalledReturns.push({
        playerId: leader.playerId,
        amount: uncalled,
        street: this.street
      });
      this.logs.push(`↩ Uncalled Bet (${uncalled}) zurück an ${leader.name}`);
    }
  }

  // [Original: script.js Zeilen 684–736] PokerHandEngine.computeSidePots()
  computeSidePots() {
    const activeContribs = this.players
      .filter(p => p.totalCommitted > 0)
      .map(p => ({
        playerId: p.playerId,
        name: p.name,
        seat: p.seat,
        remaining: p.totalCommitted,
        folded: p.folded
      }));

    const pots = [];
    while (true) {
      const positive = activeContribs.filter(c => c.remaining > 0);
      if (positive.length === 0) break;

      const minLevel = Math.min(...positive.map(c => c.remaining));
      let potAmount = 0;
      const eligible = [];
      const contributions = {};

      positive.forEach(c => {
        c.remaining -= minLevel;
        potAmount += minLevel;
        contributions[c.playerId] = (contributions[c.playerId] || 0) + minLevel;
        if (!c.folded) {
          eligible.push({ playerId: c.playerId, name: c.name, seat: c.seat });
        }
      });

      if (potAmount > 0 && eligible.length > 0) {
        const prev = pots[pots.length - 1];
        const sameEligible = prev &&
          prev.eligible.length === eligible.length &&
          prev.eligible.every((e, idx) => e.playerId === eligible[idx].playerId);

        if (sameEligible) {
          prev.amount += potAmount;
          Object.entries(contributions).forEach(([pid, amt]) => {
            prev.contributions[pid] = (prev.contributions[pid] || 0) + amt;
          });
        } else {
          pots.push({
            label: pots.length === 0 ? "Main Pot" : `Side Pot ${pots.length}`,
            amount: potAmount,
            contributions,
            eligible
          });
        }
      }
    }
    return pots;
  }

  // [Original: script.js Zeilen 739–816] PokerHandEngine.settleShowdown()
  settleShowdown(potSelectionsList, gameVariant = "") {
    if (this.street !== "showdown") {
      throw new Error(`settleShowdown() ist nur im Showdown erlaubt (aktueller Status: ${this.street}).`);
    }

    const pots = this.computeSidePots();
    if (potSelectionsList.length !== pots.length) {
      throw new Error("Anzahl der Pot-Entscheidungen stimmt nicht überein.");
    }

    const hiLo = isHiLoVariant(this, gameVariant || this.gameVariant);
    const btnIdx = this.players.findIndex(p => p.seat === this.dealerSeat);

    const sortByPosition = (ids) => ids
      .map(id => this.players.find(p => p.playerId === id))
      .filter(Boolean)
      .sort((a, b) => {
        const distA = (this.players.indexOf(a) - btnIdx - 1 + this.players.length) % this.players.length;
        const distB = (this.players.indexOf(b) - btnIdx - 1 + this.players.length) % this.players.length;
        return distA - distB;
      });

    pots.forEach((pot, idx) => {
      const sel = potSelectionsList[idx];

      if (hiLo && sel && typeof sel === "object" && !Array.isArray(sel)) {
        const highIds = Array.isArray(sel.highIds) ? sel.highIds : [];
        const lowIds = Array.isArray(sel.lowIds) ? sel.lowIds : [];
        if (highIds.length === 0) {
          throw new Error(`Kein High-Gewinner für ${pot.label} gewählt.`);
        }

        const { highPool, lowPool } = splitHiLoPools(pot.amount, lowIds.length > 0);
        const highWinners = sortByPosition(highIds);
        const lowWinners = lowIds.length > 0 ? sortByPosition(lowIds) : [];

        distributePoolToWinners(highPool, highWinners.map(w => w.playerId), "high").forEach(aw => {
          const pl = this.players.find(x => x.playerId === aw.playerId);
          if (pl && aw.amount > 0) {
            pl.stack += aw.amount;
            this.payouts[pl.playerId] = (this.payouts[pl.playerId] || 0) + aw.amount;
            this.logs.push(`🏆 ${pl.name} gewinnt ${aw.amount} (High) aus ${pot.label}`);
          }
        });

        if (lowPool > 0 && lowWinners.length > 0) {
          distributePoolToWinners(lowPool, lowWinners.map(w => w.playerId), "low").forEach(aw => {
            const pl = this.players.find(x => x.playerId === aw.playerId);
            if (pl && aw.amount > 0) {
              pl.stack += aw.amount;
              this.payouts[pl.playerId] = (this.payouts[pl.playerId] || 0) + aw.amount;
              this.logs.push(`🏆 ${pl.name} gewinnt ${aw.amount} (Low) aus ${pot.label}`);
            }
          });
        }
      } else {
        const winnerIds = Array.isArray(sel) ? sel : [];
        if (winnerIds.length === 0) {
          throw new Error(`Kein Gewinner für ${pot.label} gewählt.`);
        }
        const winners = sortByPosition(winnerIds);
        const share = Math.floor(pot.amount / winners.length);
        let remainder = pot.amount % winners.length;

        winners.forEach(w => {
          const extra = remainder > 0 ? 1 : 0;
          if (remainder > 0) remainder--;
          const won = share + extra;
          w.stack += won;
          this.payouts[w.playerId] = (this.payouts[w.playerId] || 0) + won;
          this.logs.push(`🏆 ${w.name} gewinnt ${won} aus ${pot.label}`);
        });
      }
    });

    this.street = "complete";
    this.verifyChipConservation();
  }
}

// -------------------------------------------------------------------------
// C. BINDEVENTS() — ANPASSUNGSBEDÜRFTIGE HANDLER & CLOSURES
// -------------------------------------------------------------------------
function oldBindEventsHandlers() {

  // [Original: script.js Zeilen 4320–4338] bindEvents -> openEditStakesModal()
  const openEditStakesModal = () => {
    if (AppState.liveEngine) {
      return showToast("Bitte zuerst die laufende Hand beenden.", true);
    }
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;

    const gameState = getSessionGameState(session);
    const isStud = isStudVariant(gameState.activeGame);

    document.getElementById("label-edit-stakes-sb").textContent = isStud ? "Ante (Stud)" : "Small Blind (SB)";
    document.getElementById("label-edit-stakes-bb").textContent = isStud ? "Bring-In (Stud)" : "Big Blind (BB)";
    document.getElementById("edit-stakes-sb").value = session.sb;
    document.getElementById("edit-stakes-bb").value = session.bb;
    document.getElementById("edit-stakes-ante").value = Number(session.ante) || 0;
    document.getElementById("edit-stakes-ante").disabled = isStud;

    document.getElementById("modal-edit-stakes")?.classList.remove("hidden");
  };

  // [Original: script.js Zeilen 4373–4390] bindEvents -> btn-save-stakes handler
  document.getElementById("btn-save-stakes")?.addEventListener("click", async () => {
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;

    const sb = Math.max(1, Math.round(Number(document.getElementById("edit-stakes-sb")?.value) || 0));
    const bb = Math.max(sb, Math.round(Number(document.getElementById("edit-stakes-bb")?.value) || 0));
    const ante = Math.max(0, Math.round(Number(document.getElementById("edit-stakes-ante")?.value) || 0));

    session.sb = sb;
    session.bb = bb;
    session.ante = ante;
    session.updatedAt = Date.now();

    await persistState();
    closeEditStakesModal();
    renderTableView();
    showToast(`Stakes auf ${sb} / ${bb}${ante > 0 ? ` (Ante ${ante})` : ""} aktualisiert.`);
  });

  // [Original: script.js Zeilen 4488–4503] bindEvents -> saveResizerValues()
  const saveResizerValues = async () => {
    AppState.layoutResizerXPct = currentPctX;
    AppState.layoutResizerYHeight = currentHeightY;
    AppState.layoutResizerProtocolHeight = currentHeightProtocol;
    const session = AppState.sessions[AppState.activeSessionId];
    if (session) {
      session.uiState = {
        ...getSessionUiState(session),
        resizerXPct: currentPctX,
        resizerYHeight: currentHeightY,
        resizerProtocolHeight: currentHeightProtocol
      };
      session.updatedAt = Date.now();
      await persistState();
    }
  };

  // [Original: script.js Zeilen 4686–4737] bindEvents -> btn-start-session handler
  document.getElementById("btn-start-session")?.addEventListener("click", async () => {
    if (AppState.draftSeats.length < 2) {
      return showToast("Mindestens 2 Spieler erforderlich.", true);
    }
    const title = document.getElementById("new-session-title")?.value.trim()
      || `Pokerrunde ${new Date().toLocaleDateString("de-DE")}`;
    const sb = Math.max(1, Number(document.getElementById("new-session-sb")?.value) || 5);
    const bb = Math.max(sb, Number(document.getElementById("new-session-bb")?.value) || 10);

    const seats = AppState.draftSeats.map((s, idx) => {
      const player = getOrCreatePlayer(s.name);
      return {
        playerId: player.id,
        name: player.name,
        seat: idx + 1,
        initialStack: s.stack
      };
    });

    const now = Date.now();
    const session = {
      id: uuid(),
      title,
      sb,
      bb,
      ante: 0,
      status: "active",
      createdAt: now,
      updatedAt: now,
      startedAt: now,
      endedAt: null,
      dealerSeat: 1,
      gameMode: "NL Hold'em (NLH)",
      rotationIndex: 0,
      orbitMode: "single",
      orbitHandCount: 0,
      uiState: createDefaultUiState(AppState),
      seats,
      adjustments: [],
      hands: []
    };

    AppState.sessions[session.id] = session;
    AppState.activeSessionId = session.id;
    AppState.draftSeats = [];
    AppState.liveEngine = null;
    AppState.liveHandStartedAt = null;

    document.getElementById("nav-table")?.classList.remove("hidden");
    await persistState();
    switchView("view-table");
  });

  // [Original: script.js Zeilen 4739–4790] bindEvents -> triggerDealHand()
  const triggerDealHand = () => {
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session || AppState.liveEngine) return;

    let dealerSeat = Number(document.getElementById("dealer-seat-select")?.value) || session.dealerSeat;
    const { stacks } = computeSessionStacks(session);

    const eligibleSeats = session.seats
      .map(s => ({
        playerId: s.playerId,
        name: s.name,
        seat: s.seat,
        stack: stacks[s.playerId] || 0
      }))
      .filter(s => s.stack > 0)
      .sort((a, b) => a.seat - b.seat);

    if (eligibleSeats.length < 2) {
      return showToast("Mindestens 2 Spieler benötigen Chips (> 0) für eine Hand.", true);
    }

    if (!eligibleSeats.some(s => s.seat === dealerSeat)) {
      const nextEligible = eligibleSeats.find(s => s.seat > dealerSeat) || eligibleSeats[0];
      dealerSeat = nextEligible.seat;
    }
    session.dealerSeat = dealerSeat;

    const gameState = getSessionGameState(session);
    const activeGame = gameState.activeGame || "NL Hold'em (NLH)";
    const isStud = isStudVariant(activeGame);
    const studCfg = isStud ? getStudConfig(session.sb, session.bb) : null;
    const dealerIdx = eligibleSeats.findIndex(s => s.seat === dealerSeat);
    const defaultBringInSeat = eligibleSeats[(dealerIdx + 1) % eligibleSeats.length].seat;

    AppState.liveHandStartedAt = Date.now();
    AppState.liveEngine = new PokerHandEngine({
      seats: eligibleSeats,
      dealerSeat,
      sb: session.sb,
      bb: session.bb,
      ante: isStud ? studCfg.ante : (Number(session.ante) || 0),
      streets: isStud ? studCfg.streets : getStreetsForGame(activeGame),
      mode: isStud ? "stud" : "standard",
      bringInSeat: isStud ? defaultBringInSeat : null,
      smallBet: isStud ? studCfg.smallBet : 0,
      bigBet: isStud ? studCfg.bigBet : 0,
      gameVariant: activeGame,
      countAnteInMaxRaise: AppState.countAnteInMaxRaise
    });
    renderTableView();
    changeUndo("action");
  };

  // [Original: script.js Zeilen 4807–4818] bindEvents -> bh-orbit-mode-trigger handler
  document.getElementById("bh-orbit-mode-trigger")?.addEventListener("click", async (e) => {
    e.stopPropagation();
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;

    const curIdx = ORBIT_MODES.findIndex(m => m.id === (session.orbitMode || "single"));
    const nextMode = ORBIT_MODES[(curIdx + 1) % ORBIT_MODES.length];
    session.orbitMode = nextMode.id;
    session.orbitHandCount = 0;
    await persistState();
    renderTableView();
  });

  // [Original: script.js Zeilen 4820–4826] bindEvents -> dealer-seat-select handler
  document.getElementById("dealer-seat-select")?.addEventListener("change", async (e) => {
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;
    session.dealerSeat = Number(e.target.value);
    await persistState();
    renderTableView();
  });

  // [Original: script.js Zeilen 4828–4836] bindEvents -> game-variant-select handler
  document.getElementById("game-variant-select")?.addEventListener("change", async (e) => {
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;
    session.gameMode = e.target.value;
    session.rotationIndex = 0;
    session.orbitHandCount = 0;
    await persistState();
    renderTableView();
  });

  // [Original: script.js Zeilen 5037–5061] bindEvents -> setStudBringInSeat()
  const setStudBringInSeat = (targetSeat) => {
    const engine = AppState.liveEngine;
    const session = AppState.sessions[AppState.activeSessionId];
    if (!engine || !session || engine.mode !== "stud" || engine.hasActionsOnCurrentStreet()) return;

    try {
      engine.setStudLeadSeat(targetSeat);
      if (engine.street !== "3rd") {
        engine.actions = engine.actions.filter(
          a => !(a.street === engine.street && a.type === "set_lead")
        );
        engine.actions.push({
          street: engine.street,
          type: "set_lead",
          seat: targetSeat,
          amount: 0,
          paid: 0,
          isAllIn: false
        });
      }
      renderTableView();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  // [Original: script.js Zeilen 5271–5304] bindEvents -> btn-confirm-showdown handler
  document.getElementById("btn-confirm-showdown")?.addEventListener("click", () => {
    const engine = AppState.liveEngine;
    const session = AppState.sessions[AppState.activeSessionId];
    if (!engine || !session) return;

    const pots = engine.computeSidePots();
    const gameVariant = engine.gameVariant || getSessionGameState(session).activeGame || "";
    const hiLo = isHiLoVariant(engine, gameVariant);
    const selectionsList = [];

    for (let i = 0; i < pots.length; i++) {
      if (!hiLo) {
        const checked = Array.from(document.querySelectorAll(`input[name="pot_winner_${i}"]:checked`)).map(el => el.value);
        if (checked.length === 0) {
          return showToast(`Bitte wähle mindestens einen Gewinner für ${pots[i].label}.`, true);
        }
        selectionsList.push(checked);
      } else {
        const highIds = Array.from(document.querySelectorAll(`input[name="pot_high_${i}"]:checked`)).map(el => el.value);
        const lowIds = Array.from(document.querySelectorAll(`input[name="pot_low_${i}"]:checked`)).map(el => el.value);
        if (highIds.length === 0) {
          return showToast(`Bitte wähle mindestens einen High-Gewinner für ${pots[i].label}.`, true);
        }
        selectionsList.push({ highIds, lowIds });
      }
    }

    try {
      engine.settleShowdown(selectionsList, gameVariant);
      finalizeCompletedHand(session, engine, selectionsList);
    } catch (err) {
      showToast(err.message, true);
    }
  });

  // [Original: script.js Zeilen 5306–5323] bindEvents -> btn-undo-last handler
  document.getElementById("btn-undo-last")?.addEventListener("click", async () => {
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;

    if (isUndoLastHandMode()) {
      await undoLastCompletedHand();
      return;
    }

    if (AppState.liveEngine) {
      await undoLastLiveAction();
    } else if (Array.isArray(session.hands) && session.hands.length > 0) {
      await undoLastCompletedHand();
    } else {
      showToast("Nichts zum Rückgängigmachen vorhanden.", true);
      syncUndoButtonState();
    }
  });

  // [Original: script.js Zeilen 5325–5340] bindEvents -> btn-open-rebuy handler
  document.getElementById("btn-open-rebuy")?.addEventListener("click", () => {
    if (AppState.liveEngine) {
      return showToast("Bitte zuerst die laufende Hand beenden.", true);
    }
    const session = AppState.sessions[AppState.activeSessionId];
    const sel = document.getElementById("rebuy-player-select");
    if (!session || !sel) return;
    sel.innerHTML = "";
    session.seats.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.playerId;
      opt.textContent = s.name;
      sel.appendChild(opt);
    });
    document.getElementById("modal-rebuy")?.classList.remove("hidden");
  });

  // [Original: script.js Zeilen 5346–5363] bindEvents -> btn-apply-rebuy handler
  document.getElementById("btn-apply-rebuy")?.addEventListener("click", async () => {
    const session = AppState.sessions[AppState.activeSessionId];
    const playerId = document.getElementById("rebuy-player-select")?.value;
    const amount = Number(document.getElementById("rebuy-amount")?.value);
    if (!session || !playerId || !amount || isNaN(amount)) return showToast("Ungültiger Betrag.", true);

    session.adjustments.push({
      id: uuid(),
      playerId,
      amount,
      isBuyIn: amount > 0,
      timestamp: Date.now()
    });
    session.updatedAt = Date.now();
    await persistState();
    showToast(`Buchung (${amount > 0 ? "+" + amount : amount}) gespeichert.`);
    renderTableView();
  });

  // [Original: script.js Zeilen 5365–5399] bindEvents -> btn-add-late-player handler
  document.getElementById("btn-add-late-player")?.addEventListener("click", async () => {
    if (AppState.liveEngine) {
      return showToast("Bitte zuerst die laufende Hand beenden.", true);
    }

    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;

    const nameInput = document.getElementById("late-player-name");
    const stackInput = document.getElementById("late-player-stack");
    const name = nameInput?.value.trim() || "";
    const stack = Math.max(1, Number(stackInput?.value) || 1000);
    if (!name) return showToast("Bitte Namen eingeben.", true);

    const player = getOrCreatePlayer(name);
    if (session.seats.some(s => s.playerId === player.id)) {
      return showToast("Spieler sitzt bereits in dieser Session.", true);
    }

    const nextSeat = session.seats.length > 0
      ? Math.max(...session.seats.map(s => s.seat)) + 1
      : 1;

    session.seats.push({
      playerId: player.id,
      name: player.name,
      seat: nextSeat,
      initialStack: stack
    });
    session.updatedAt = Date.now();
    if (nameInput) nameInput.value = "";
    await persistState();
    showToast(`${player.name} auf Sitz ${nextSeat} gesetzt.`);
    renderTableView();
  });

  // [Original: script.js Zeilen 5401–5434] bindEvents -> btn-finish-session handler
  document.getElementById("btn-finish-session")?.addEventListener("click", () => {
    if (AppState.liveEngine) {
      return showToast("Bitte zuerst die laufende Hand abschließen.", true);
    }
    const session = AppState.sessions[AppState.activeSessionId];
    const auditBody = document.getElementById("finish-audit-body");
    if (!session || !auditBody) return;

    const { stacks } = computeSessionStacks(session);
    auditBody.innerHTML = "";

    session.seats.forEach(s => {
      const tracked = stacks[s.playerId] || 0;
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${s.name}</strong></td>
        <td class="num">${tracked}</td>
        <td class="num"><input type="number" class="audit-input" data-pid="${s.playerId}" data-tracked="${tracked}" value="${tracked}" style="width:110px;text-align:right;" /></td>
        <td class="num audit-diff">0</td>
      `;
      auditBody.appendChild(tr);
    });

    auditBody.querySelectorAll(".audit-input").forEach(inp => {
      inp.addEventListener("input", () => {
        const diff = Number(inp.value) - Number(inp.dataset.tracked);
        const cell = inp.closest("tr").querySelector(".audit-diff");
        cell.textContent = diff >= 0 ? `+${diff}` : `${diff}`;
        cell.className = "num audit-diff " + (diff === 0 ? "" : diff > 0 ? "pos" : "neg");
      });
    });

    document.getElementById("modal-finish")?.classList.remove("hidden");
  });

  // [Original: script.js Zeilen 5440–5467] bindEvents -> btn-confirm-finish handler
  document.getElementById("btn-confirm-finish")?.addEventListener("click", async () => {
    const session = AppState.sessions[AppState.activeSessionId];
    if (!session) return;
    document.querySelectorAll(".audit-input").forEach(inp => {
      const diff = Number(inp.value) - Number(inp.dataset.tracked);
      if (diff !== 0) {
        session.adjustments.push({
          id: uuid(),
          playerId: inp.dataset.pid,
          amount: diff,
          isBuyIn: false,
          timestamp: Date.now()
        });
      }
    });

    const now = Date.now();
    session.status = "completed";
    session.endedAt = now;
    session.updatedAt = now;
    AppState.activeSessionId = null;
    document.getElementById("modal-finish")?.classList.add("hidden");
    document.getElementById("nav-table")?.classList.add("hidden");
    await persistState();
    showToast("Session erfolgreich beendet.");
    renderStatsView(session.id);
    switchView("view-stats");
  });
}
