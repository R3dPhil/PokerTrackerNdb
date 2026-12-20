"use strict";

// =========================================================================
// VARS & KONSTANTEN (V3)
// =========================================================================
const exportversion = 4;
const STORAGE_KEY_V4 = "poker_tracker_v4_state";
const STORAGE_KEY_V3 = "poker_tracker_v3_state";
const STORAGE_KEY_V2_LEGACY = "tracker_data_v1";
const HILO_STEP = 5;


const navhome = document.getElementById("nav-home");
const navtable = document.getElementById("nav-table");
const navstats = document.getElementById("nav-stats");
const navbackup = document.getElementById("nav-backup");

// =========================================================================
// 1. HILFSFUNKTIONEN & UUID
// =========================================================================
function uuid() {
  // Ein: - | Aus: UUIDv7-String (zeitlich sortierbar)
  return 0;
}

function showToast(msg, isError = false) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " error" : "");
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function normalizeName(name) {
  return String(name || "").trim().toLowerCase();
}

function createDefaultUiState(source = null) {
  return {
    resizerXPct: typeof source?.resizerXPct === "number"
      ? source.resizerXPct
      : (typeof source?.layoutResizerXPct === "number" ? source.layoutResizerXPct : (AppState.layoutResizerXPct ?? 27)),
    resizerYHeight: typeof source?.resizerYHeight === "number"
      ? source.resizerYHeight
      : (typeof source?.layoutResizerYHeight === "number" ? source.layoutResizerYHeight : (AppState.layoutResizerYHeight ?? 200)),
    resizerProtocolHeight: typeof source?.resizerProtocolHeight === "number"
      ? source.resizerProtocolHeight
      : (typeof source?.layoutResizerProtocolHeight === "number" ? source.layoutResizerProtocolHeight : (AppState.layoutResizerProtocolHeight ?? 180))
  };
}

function isHiLoVariant(engine, gameVariant = "") {
  // Ein: engine, gameVariantCode | Aus: boolean (is_hi_lo)
  return 0;
}

function splitHiLoPools(distributable, hasLowWinners) {
  const cleanTotal = Math.max(0, Number(distributable) || 0);
  if (!hasLowWinners) {
    return { highPool: cleanTotal, lowPool: 0 };
  }
  const lowPool = Math.min(cleanTotal, Math.floor((cleanTotal / 2) / HILO_STEP) * HILO_STEP);
  const highPool = cleanTotal - lowPool;
  return { highPool, lowPool };
}

function distributePoolToWinners(poolAmount, winnerIds, shareType) {
  // Ein: poolAmount, winnerIds[], portion ('main'|'high'|'low') | Aus: Array<{ player_id, award_amount, portion }>
  return 0;
}

// =========================================================================
// 2. INDEXEDDB PERSISTENZ-LAYER
// =========================================================================
const DB_NAME = "PokerTrackerDesktopDB";
const DB_VERSION = 1;
const STORE_STATE = "app_state";

const Database = {
  db: null,
  persistent: true,

  async init() {
    // Ein: - | Aus: boolean (DB bereit & persistent)
    return 0;
  },

  async saveRaw(key, value) {
    // Ein: key, value | Aus: Promise<void>
    return 0;
  },

  async loadRaw(key) {
    // Ein: key | Aus: geladener Datensatz oder null
    return 0;
  }
};

// =========================================================================
// 3. POKER ENGINE (NL/PL, 2-7 SINGLE DRAW & STUD STATE MACHINE)
// =========================================================================
class PokerHandEngine {
  constructor(config) {
    // Ein: { seats, dealerSeat, sb, bb, ante, variantCode, limits, ... } | Aus: initialisierte Engine-Instanz
    return 0;
  }

  getCurrentLimitIncrement() {
    return (this.street === "preflop" || this.street === "flop") ? this.bb : this.bb * 2;
  }

  getCurrentStudIncrement() {
    return (this.street === "3rd" || this.street === "4th")
      ? this.smallBet
      : this.bigBet;
  }

  hasActionsOnCurrentStreet() {
    // Ein: - | Aus: boolean (echte Aktionen auf aktueller Street)
    return 0;
  }



  setStudLeadSeat(targetSeat) {
    // Ein: targetSeat | Aus: void (setzt lead_player_id/lead_seat in hand_streets)
    return 0;
  }

  _assignPositionsAndPostBlinds() {
    // Ein: - | Aus: void (Positionen, Antes, Blinds & erste Street setzen)
    return 0;
  }

  _postAnte(player, amount) {
    // Ein: player, amount | Aus: void (bucht action_type='ante', street_total_amount=null)
    return 0;
  }

  _postBlind(player, amount, label) {
    // Ein: player, amount, label | Aus: void (bucht blind_sb/blind_bb/blind_dead/straddle)
    return 0;
  }

  getActivePlayer() {
    if (this.street === "showdown" || this.street === "complete" || this.turnIndex < 0) return null;
    return this.players[this.turnIndex];
  }

  getLegalActions() {
    // Ein: - | Aus: Objekt mit erlaubten Aktionen & Bet-Grenzen (oder null)
    return 0;
  }

  act(playerId, type, amount = 0) {
    // Ein: playerId, action_type, targetAmount | Aus: void (erzeugt hand_actions-Eintrag mit street_total_amount & paid_amount)
    return 0;
  }

  _checkStreetOrHandProgress() {
    // Ein: - | Aus: void (Street-Wechsel in hand_streets oder Hand-Ende)
    return 0;
  }

  _advanceTurnIfNeeded() {
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[this.turnIndex];
      if (!p.folded && !p.allIn) return;
      this.turnIndex = (this.turnIndex + 1) % this.players.length;
    }
  }

  _returnUncalledBets() {
    // Ein: - | Aus: void (bucht hand_uncalled_returns)
    return 0;
  }

  computeSidePots() {
    // Ein: - | Aus: Array<Pot> (für hand_pots & hand_pot_players)
    return 0;
  }


  settleShowdown(potSelectionsList, gameVariant = "") {
    // Ein: potSelectionsList, variantCode | Aus: void (verteilt Awards mit portion='main'|'high'|'low')
    return 0;
  }

  verifyChipConservation() {
    const startSum = this.players.reduce((s, p) => s + p.startStack, 0);
    const endSum = this.players.reduce((s, p) => s + p.stack, 0);
    if (startSum !== endSum) {
      const details = this.players
        .map(p => `${p.name}: ${p.startStack} → ${p.stack} (${p.stack - p.startStack >= 0 ? '+' : ''}${p.stack - p.startStack})`)
        .join('\n');
      throw new Error(
        `Chip-Erhaltung verletzt! Start: ${startSum}, Ende: ${endSum} (Diff: ${endSum - startSum})\n${details}`
      );
    }
    return true;
  }

}

// =========================================================================
// 4. ANWENDUNGSZUSTAND, MIXED-GAME-ROTATION & V3-PERSISTENZ
// =========================================================================
const GAME_VARIANTS = [
  "NL Hold'em (NLH)",
  "Limit Hold'em (LH)",
  "Pot-Limit Omaha (PLO)",
  "Omaha-8 (O8)",
  "Razz (Razz)",
  "Seven Card Stud (Stud)",
  "Seven Card Stud Hi-Lo (Stud Hi-Lo)",
  "2-7 Triple Draw (2-7 TD)",
  "NL 2-7 Single Draw (2-7)",
  "Badugi (Badugi)"
];

const EIGHT_GAME_ROTATION = [
  "2-7 Triple Draw (2-7 TD)",
  "Limit Hold'em (LH)",
  "Omaha-8 (O8)",
  "Razz (Razz)",
  "Seven Card Stud (Stud)",
  "Seven Card Stud Hi-Lo (Stud Hi-Lo)",
  "NL Hold'em (NLH)",
  "Pot-Limit Omaha (PLO)"
];

const TEN_GAME_ROTATION = [
  ...EIGHT_GAME_ROTATION,
  "NL 2-7 Single Draw (2-7)",
  "Badugi (Badugi)"
];

const ORBIT_MODES = [
  { id: "single", label: "Einfacher Orbit", getTotal: (seats) => seats },
  { id: "single_plus_one", label: "Einfacher Orbit+1", getTotal: (seats) => seats + 1 },
  { id: "double", label: "Doppelter Orbit", getTotal: (seats) => seats * 2 }
];

const STUD_GAME_VARIANTS = new Set([
  "Razz (Razz)",
  "Seven Card Stud (Stud)",
  "Seven Card Stud Hi-Lo (Stud Hi-Lo)",
  "Seven Card Stud Hi-Lo (Studd Hi-Lo)"
]);

function isStudVariant(gameVariant) {
  // Ein: variantCode | Aus: boolean (family === 'stud')
  return 0;
}

function getStudConfig(sb, bb) {
  // Ein: sb, bb (oder Limit-Vorgaben) | Aus: { ante_amount, bring_in_amount, small_bet, big_bet, streets, maxBetsPerStreet }
  return 0;
}

function getAnteForGame(gameVariant, bb, sb = Math.floor(bb / 2)) {
  // Ein: variantCode, bb, sb | Aus: number (ante_amount)
  return 0;
}

function getStreetsForGame(gameVariant) {
  // Ein: variantCode | Aus: Array<street_code> (aus game_variants.streets_json)
  return 0;
}

const AppState = {
  players: {},
  sessions: {},
  activeSessionId: null,
  lastExportAt: null,
  draftSeats: [],
  h2hPair: null,
  liveEngine: null,
  liveHandStartedAt: null,
  isRedTheme: false,
  isLogScale: true,
  resizersEnabled: false,
  countAnteInMaxRaise: false,
  layoutResizerXPct: 27,
  layoutResizerYHeight: 200,
  layoutResizerProtocolHeight: 180
};

window.toggleAnteInMaxRaise = function (forceValue) {
  const next = typeof forceValue === "boolean"
    ? forceValue
    : !AppState.countAnteInMaxRaise;

  AppState.countAnteInMaxRaise = next;
  if (AppState.liveEngine) {
    AppState.liveEngine.countAnteInMaxRaise = next;
  }

  persistState();
  if (isViewTableActive() && AppState.liveEngine?.street !== "showdown") {
    renderTableView();
  }

  console.log(`[Max-Raise] Antes mitzählen: ${next ? "AN" : "AUS"}`);
  return next;
};

function formatActionBtnHtml(amount, label) {
  const hasAmount = amount !== null && amount !== undefined && amount !== "";
  const cls = hasAmount ? "action-btn-stack" : "action-btn-stack no-amount";
  const amountHtml = hasAmount
    ? `<span class="action-btn-amount">${amount}</span>`
    : "";
  return `
    <span class="${cls}">
      ${amountHtml}
      <span class="action-btn-sub">${label}</span>
    </span>
  `;
}

function getSessionGameState(session) {
  // Ein: session | Aus: { activeVariantCode, activeGame, badgeText, isHidden, orbitModeObj, totalOrbitHands, completedInOrbit, currentStep }
  return 0;
}

function populateGameVariantSelect(selectEl, selectedValue) {
  // Ein: selectEl, selectedVariantCode | Aus: void (Optionen aus game_variants)
  return 0;
}

function getBetScaleExp() {
  return AppState.isLogScale ? 2.4 : 1.0;
}

function ratioToChips(ratio, minBet, maxBet) {
  const clampedT = Math.max(0, Math.min(1, ratio));
  return minBet + (maxBet - minBet) * Math.pow(clampedT, getBetScaleExp());
}

function chipsToRatio(chips, minBet, maxBet) {
  if (maxBet <= minBet) return 1;
  const norm = Math.max(0, Math.min(1, (chips - minBet) / (maxBet - minBet)));
  return Math.pow(norm, 1 / getBetScaleExp());
}

const SVG_SEAT_SLOTS = [
  { id: 0, x: 50.0, y: 12.5 },
  { id: 1, x: 70.6, y: 20.6 },
  { id: 2, x: 88.3, y: 42.1 },
  { id: 3, x: 88.6, y: 68.1 },
  { id: 4, x: 69.2, y: 84.5 },
  { id: 5, x: 30.8, y: 84.5 },
  { id: 6, x: 11.4, y: 68.1 },
  { id: 7, x: 11.7, y: 42.1 },
  { id: 8, x: 29.4, y: 20.6 }
];

function getTableSeatLayouts(playerCount) {
  let activeIndices;
  if (playerCount >= 9) {
    activeIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  } else if (playerCount === 8) {
    activeIndices = [1, 2, 3, 4, 5, 6, 7, 8];
  } else if (playerCount === 7) {
    activeIndices = [0, 1, 3, 4, 5, 6, 8];
  } else if (playerCount === 6) {
    activeIndices = [1, 3, 4, 5, 6, 8];
  } else if (playerCount === 5) {
    activeIndices = [0, 2, 4, 5, 7];
  } else if (playerCount === 4) {
    activeIndices = [1, 4, 5, 8];
  } else if (playerCount === 3) {
    activeIndices = [0, 3, 6];
  } else {
    activeIndices = [2, 7];
  }

  const is9Max = playerCount >= 8;
  const isRed = AppState.isRedTheme;

  const reqX = (is9Max ? 58 : 64) + (isRed ? 48 : 28) + 8;
  const reqY = (is9Max ? 27 : 29) + 11 + 8;

  return activeIndices.map(idx => {
    const slot = SVG_SEAT_SLOTS[idx];
    const dx = 50 - slot.x;
    const dy = 47 - slot.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    const scale = 1 / Math.max(Math.abs(ux) / reqX, Math.abs(uy) / reqY);
    const coinDx = Math.round(ux * scale);
    const coinDy = Math.round(uy * scale);

    return {
      ...slot,
      coinDx,
      coinDy
    };
  });
}

function fmtTableChips(val, bb) {
  if (!AppState.isRedTheme || !bb) return `${val}`;
  const bbVal = (val / bb).toFixed(val % bb === 0 ? 0 : 1);
  return `${val} <small style="color:var(--text-muted);font-weight:500;">(${bbVal} BB)</small>`;
}

function getOrCreatePlayer(name) {
  // Ein: name | Aus: Spieler-Datensatz { id, name, is_archived, created_at, updated_at }
  return 0;
}

function getSessionUiState(session) {
  // Ein: (obsolet: session) | Aus: UI-State aus app_preferences
  return 0;
}

async function persistState() {
  // Ein: - | Aus: Promise<void> (schreibt granular in Tabellen statt V3-Gesamtblob)
  return 0;
}

function computeSessionStacks(session) {
  // Ein: session | Aus: { stacks, invested } (aus stack_adjustments & hand_players.net_delta)
  return 0;
}

// =========================================================================
// V3 POT- & SHOWDOWN-AUFBAU SOWIE KONSISTENZPRÜFUNG
// =========================================================================
function buildV3PotsFromEngine(engine, potSelectionsList = [], foldWinnerId = null, rakeByPot = {}, gameVariant = "") {
  // Ein: engine, potSelectionsList, foldWinnerId, rakeByPot, variantCode | Aus: { handPots, handPotPlayers, handPotAwards }
  return 0;
}

function buildV3ShowdownFromEngine(engine, isShowdown) {
  // Ein: engine, isShowdown | Aus: { went_to_showdown, showdown_revealed, playerFlags }
  return 0;
}

function validateHandConsistencyV3(hand) {
  // Ein: hand (bzw. hand_id) | Aus: boolean (prüft Nullsumme, Pots, Action-Ledger)
  return 0;
}

// =========================================================================
// V2 -> V3 MIGRATION (OHNE VERMUTUNGEN)
// =========================================================================
function migrateHandV2ToV3(rawHand) {
  // Ein: rawHand (V2/V3) | Aus: normalisierte Hand-Tabellenzeilen (Zielschema V4)
  return 0;
}

function migrateSessionV2ToV3(rawSession) {
  // Ein: rawSession (V2/V3) | Aus: { session, sessionPlayers, stackAdjustments, hands, preferences }
  return 0;
}

function normalizeRootToV3(rawData) {
  // Ein: rawData (V2/V3/V4) | Aus: normalisiertes Zielobjekt/Import-Paket (Version 4)
  return 0;
}


// =========================================================================
// 5. STATISTIK-ENGINE (V3 POTS, AWARDS, UNCALLED RETURNS, PAID & NETTO)
// =========================================================================
function getHandTotalPot(hand) {
  // Ein: hand (bzw. hand_id) | Aus: number (Summe hand_pots.pot_amount)
  return 0;
}

function getHandAwardedChipsByPlayer(hand) {
  // Ein: hand (bzw. hand_id) | Aus: Record<player_id, number> (aus hand_pot_awards)
  return 0;
}

function getHandShowdownPlayerIds(hand) {
  // Ein: hand (bzw. hand_id) | Aus: Set<player_id> (aus hand_players.went_to_showdown)
  return 0;
}

function analyzeStats(sessionList) {
  // Ein: sessionList (bzw. sessionIds) | Aus: Array<SpielerStatistik> (sortiert nach Netto)
  return 0;
}

// =========================================================================
// 5.1 HEAD-TO-HEAD & TOP-HIGHLIGHTS (V3-POTS & AWARDS)
// =========================================================================
function analyzeHeadToHead(sessionList, statsList) {
  // Ein: sessionList, statsList | Aus: { players, h2h }
  return 0;
}

function analyzeTopHighlights(sessionList, limit = 5) {
  // Ein: sessionList, limit | Aus: { topPots, topWins, topLosses }
  return 0;
}

function formatSignedChips(val) {
  const rounded = Math.round(val);
  return rounded > 0 ? `+${rounded}` : `${rounded}`;
}

function formatPctLabel(pctVal) {
  if (typeof pctVal !== "number" || Number.isNaN(pctVal)) return "";
  return `${Math.round(pctVal)} %`;
}

function shortPlayerName(name) {
  const str = String(name || "");
  return str.length > 6 ? str.slice(0, 5) + "…" : str;
}

function h2hCellTint(val, maxAbs) {
  if (!val || !maxAbs) return undefined;
  const alpha = 0.14 + 0.56 * Math.min(1, Math.abs(val) / maxAbs);
  const rgb = val > 0 ? "59,130,246" : "239,68,68";
  return `rgba(${rgb},${alpha.toFixed(2)})`;
}

function renderHeadToHeadSection(sessionList, statsList) {
  const container = document.getElementById("stats-h2h-content");
  if (!container) return;

  const { players, h2h } = analyzeHeadToHead(sessionList, statsList);
  if (players.length < 2) {
    container.innerHTML = `<p class="card-sub">Mindestens zwei Spieler nötig.</p>`;
    return;
  }

  const byPair = new Map(h2h.map(h => [`${h.player_id}-${h.opponent_id}`, h]));
  const getPair = (a, b) => byPair.get(`${a}-${b}`);
  const maxAbs = Math.max(0, ...h2h.map(h => Math.abs(h.net_chips)));

  const best = [...h2h].sort((x, y) => y.duels - x.duels || y.net_chips - x.net_chips)[0];
  let pair = AppState.h2hPair;
  const validPair = pair
    && pair[0] !== pair[1]
    && players.some(p => p.player_id === pair[0])
    && players.some(p => p.player_id === pair[1]);

  if (!validPair) {
    pair = best ? [best.player_id, best.opponent_id] : [players[0].player_id, players[1].player_id];
    AppState.h2hPair = pair;
  }

  const [a, b] = pair;
  const nameOf = id => players.find(p => p.player_id === id)?.name || "?";
  const sel = getPair(a, b);

  const matrixHtml = `
    <div class="h2h-matrix-panel">
      <div class="h2h-table-wrap">
        <table class="h2h-matrix">
          <thead>
            <tr>
              <th class="h2h-corner">gegen →</th>
              ${players.map(p => `<th class="h2h-col-head" title="${p.name}">${shortPlayerName(p.name)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${players.map(r => `
              <tr>
                <th class="h2h-row-head" title="${r.name}">${shortPlayerName(r.name)}</th>
                ${players.map(c => {
    if (r.player_id === c.player_id) {
      return `<td><div class="h2h-diag">—</div></td>`;
    }
    const h = getPair(r.player_id, c.player_id);
    const v = h?.net_chips ?? 0;
    const duels = h?.duels ?? 0;
    const isSelected = r.player_id === a && c.player_id === b;
    const bg = h2hCellTint(v, maxAbs) || "rgba(255,255,255,0.04)";
    const labelText = duels > 0 ? formatSignedChips(v) : "·";
    return `
                    <td>
                      <button type="button"
                        class="h2h-cell-btn ${duels > 0 ? "" : "empty"} ${isSelected ? "selected" : ""}"
                        data-h2h-a="${r.player_id}"
                        data-h2h-b="${c.player_id}"
                        aria-pressed="${isSelected}"
                        title="${r.name} gegen ${c.name}: ${formatSignedChips(v)} in ${duels} Duellen"
                        style="background:${bg};">${labelText}</button>
                    </td>
                  `;
  }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
      <div class="h2h-legend">
        <span class="h2h-legend-item">
          <span class="h2h-swatch" style="background:var(--blue);"></span> Zeile hat gewonnen
        </span>
        <span class="h2h-legend-item">
          <span class="h2h-swatch" style="background:var(--red);"></span> Zeile hat verloren
        </span>
      </div>
    </div>
  `;

  const detailBodyHtml = (!sel || sel.hands_together === 0)
    ? `<p class="card-sub">Die beiden haben in der Auswahl keine Hand zusammen gespielt.</p>`
    : `
      <div class="h2h-hero-box">
        <div class="h2h-hero-val ${sel.net_chips > 0 ? "pos" : sel.net_chips < 0 ? "neg" : ""}">
          ${formatSignedChips(sel.net_chips)}
        </div>
        <div class="h2h-hero-sub">
          Chips für <strong>${nameOf(a)}</strong> gegen <strong>${nameOf(b)}</strong>${sel.avg_chips_per_duel !== null
      ? ` · Ø ${sel.avg_chips_per_duel.toFixed(1).replace(".", ",")} pro Duell`
      : ""
    }
        </div>
      </div>

      <dl class="h2h-facts-grid">
        <div class="h2h-fact-box">
          <dt class="h2h-fact-label">Hände zusammen</dt>
          <dd class="h2h-fact-val">${sel.hands_together}</dd>
        </div>
        <div class="h2h-fact-box" title="Hände mit Chipfluss zwischen beiden">
          <dt class="h2h-fact-label">Duelle</dt>
          <dd class="h2h-fact-val">${sel.duels}</dd>
        </div>
        <div class="h2h-fact-box">
          <dt class="h2h-fact-label">Duelle gewonnen</dt>
          <dd class="h2h-fact-val">
            <span>${sel.wins} : ${sel.losses}</span>
            ${sel.win_pct !== null ? `<span class="h2h-fact-sub">${formatPctLabel(sel.win_pct)}</span>` : ""}
          </dd>
        </div>
        <div class="h2h-fact-box">
          <dt class="h2h-fact-label">Showdowns zusammen</dt>
          <dd class="h2h-fact-val">${sel.showdowns_together}</dd>
        </div>
        <div class="h2h-fact-box">
          <dt class="h2h-fact-label">Showdowns gewonnen</dt>
          <dd class="h2h-fact-val">
            <span>${sel.showdown_wins} : ${sel.showdown_losses}</span>
            ${sel.showdown_win_pct !== null ? `<span class="h2h-fact-sub">${formatPctLabel(sel.showdown_win_pct)}</span>` : ""}
          </dd>
        </div>
      </dl>
    `;

  const detailHtml = `
    <div class="h2h-detail-panel">
      <div class="h2h-picker-row">
        <select id="h2h-player-a" aria-label="Spieler A">
          ${players.map(p => `
            <option value="${p.player_id}" ${p.player_id === a ? "selected" : ""} ${p.player_id === b ? "disabled" : ""}>${p.name}</option>
          `).join("")}
        </select>
        <button type="button" id="btn-h2h-swap" class="h2h-swap-btn" aria-label="Seiten tauschen" title="Seiten tauschen">⇄</button>
        <select id="h2h-player-b" aria-label="Spieler B">
          ${players.map(p => `
            <option value="${p.player_id}" ${p.player_id === b ? "selected" : ""} ${p.player_id === a ? "disabled" : ""}>${p.name}</option>
          `).join("")}
        </select>
      </div>
      ${detailBodyHtml}
    </div>
  `;

  container.innerHTML = `<div class="h2h-wrap"><div class="h2h-split">${matrixHtml}${detailHtml}</div></div>`;

  container.querySelectorAll("[data-h2h-a][data-h2h-b]").forEach(btn => {
    btn.addEventListener("click", () => {
      AppState.h2hPair = [btn.dataset.h2hA, btn.dataset.h2hB];
      renderHeadToHeadSection(sessionList, statsList);
    });
  });

  document.getElementById("h2h-player-a")?.addEventListener("change", (e) => {
    AppState.h2hPair = [e.target.value, b];
    renderHeadToHeadSection(sessionList, statsList);
  });

  document.getElementById("h2h-player-b")?.addEventListener("change", (e) => {
    AppState.h2hPair = [a, e.target.value];
    renderHeadToHeadSection(sessionList, statsList);
  });

  document.getElementById("btn-h2h-swap")?.addEventListener("click", () => {
    AppState.h2hPair = [b, a];
    renderHeadToHeadSection(sessionList, statsList);
  });
}

function renderTopHighlightsSection(sessionList) {
  const { topPots, topWins, topLosses } = analyzeTopHighlights(sessionList, 5);

  const renderList = (elId, items, valueFormatter, valueClassFn) => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!items.length) {
      el.innerHTML = `<li class="mini-list-empty">Keine Einträge vorhanden.</li>`;
      return;
    }
    el.innerHTML = items.map((it, idx) => `
      <li class="mini-list-item">
        <span class="mini-item-main">
          <strong>#${idx + 1}</strong> ${it.label}
          <span class="mini-item-sub">(${it.sub})</span>
        </span>
        <span class="mini-item-amt ${valueClassFn(it.amount)}">${valueFormatter(it.amount)}</span>
      </li>
    `).join("");
  };

  renderList("top-pots-list", topPots, amt => `${amt}`, () => "");
  renderList("top-wins-list", topWins, amt => `+${amt}`, () => "pos");
  renderList("top-losses-list", topLosses, amt => `${amt}`, () => "neg");
}

// =========================================================================
// 6. UI RENDERING, UNDO-STEUERUNG & NAVIGATION
// =========================================================================
function syncLayoutResizersFromState() {
  // Ein: - (aus app_preferences) | Aus: void (wendet Resizer-Werte im DOM an)
  return 0;
}

function switchView(viewName) {
  ["view-home", "view-table", "view-stats"].forEach(id => {
    document.getElementById(id).classList.toggle("hidden", id !== viewName);
  });
  document.getElementById("header-session-meta").classList.toggle("hidden", viewName !== "view-table");

  if (viewName === "view-home") {
    const homeSplitEl = document.getElementById("home-split-layout");
    homeSplitEl?.classList.remove("collapse-left", "collapse-right", "is-animating");
    homeSplitEl?.querySelectorAll(".home-card-body").forEach(b => {
      b.classList.remove("body-hidden", "body-fading-out");
      b.style.removeProperty("--locked-body-width");
    });
    homeSplitEl?.querySelectorAll(".home-ctrl-btn").forEach(btn => {
      btn.classList.remove("active");
      btn.setAttribute("aria-expanded", "true");
    });
    renderHomeView();
  }
  if (viewName === "view-table") {
    syncLayoutResizersFromState();
    renderTableView();
    syncUndoButtonState({ force: true });
  }
  if (viewName === "view-stats") renderStatsView();

  const navByView = {
    "view-home": "nav-home",
    "view-table": "nav-table",
    "view-stats": "nav-stats"
  };
  Object.entries(navByView).forEach(([sectionId, navId]) => {
    document.getElementById(navId).classList.toggle("selected", sectionId === viewName);
  });
}

function checkBackupReminder() {
  const banner = document.getElementById("backup-warning");
  if (!banner) return;
  const hasSessions = Object.keys(AppState.sessions).length > 0;
  if (!hasSessions) {
    banner.classList.add("hidden");
    return;
  }
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const overdue = !AppState.lastExportAt || (Date.now() - AppState.lastExportAt > sevenDaysMs);
  banner.classList.toggle("hidden", !overdue);
}

function updateKnownPlayersDatalist() {
  // Ein: - (aktive Spieler, !is_archived) | Aus: void (füllt #known-players-list)
  return 0;
}

function renderHomeView() {
  // Ein: - | Aus: void (rendert Draft-Seats & Session-Liste aus sessions/session_players/hands)
  return 0;
}

async function session_delete(sessionId) {
  // Ein: sessionId | Aus: Promise<void> (DELETE FROM sessions CASCADE + UI-Refresh)
  return 0;
}

function isViewTableActive() {
  const viewTable = document.getElementById("view-table");
  return Boolean(viewTable && !viewTable.classList.contains("hidden"));
}

function isUndoLastHandMode() {
  const undoBtn = document.getElementById("btn-undo-last");
  return Boolean(undoBtn && undoBtn.dataset.undoMode === "lastHand");
}

async function undoLastLiveAction() {
  // Ein: - | Aus: Promise<boolean> (baut Live-Engine ohne letzte Aktion inkl. hand_streets neu)
  return 0;
}


async function undoLastCompletedHand() {
  // Ein: - | Aus: Promise<boolean> (löscht letzte Hand per DB-Transaktion & aktualisiert sessions)
  return 0;
}

function changeUndo(mode = "toggle", { force = false } = {}) {
  if (!force && !isViewTableActive()) return false;

  const undoBtn = document.getElementById("btn-undo-last");
  if (!undoBtn) return false;

  if (!undoBtn.dataset.defaultText) {
    undoBtn.dataset.defaultText = undoBtn.textContent.trim() || "Undo";
  }
  if (!undoBtn.dataset.defaultTitle) {
    undoBtn.dataset.defaultTitle = undoBtn.title || "";
  }

  const currentlyLastHand = undoBtn.dataset.undoMode === "lastHand";
  let nextIsLastHand;

  if (mode === "lastHand" || mode === "last-hand") {
    nextIsLastHand = true;
  } else if (mode === "action" || mode === "default" || mode === "reset") {
    nextIsLastHand = false;
  } else {
    nextIsLastHand = !currentlyLastHand;
  }

  if (nextIsLastHand) {
    undoBtn.dataset.undoMode = "lastHand";
    undoBtn.textContent = "Undo Last Hand (Strg+Shift+Z)";
    undoBtn.title = "Letzte abgeschlossene Hand rückgängig machen (Strg+Shift+Z)";
    undoBtn.classList.add("undo-last-hand");
  } else {
    undoBtn.dataset.undoMode = "action";
    undoBtn.textContent = undoBtn.dataset.defaultText;
    undoBtn.title = undoBtn.dataset.defaultTitle;
    undoBtn.classList.remove("undo-last-hand");
  }

  return nextIsLastHand;
}

function syncUndoButtonState({ force = false } = {}) {
  // Ein: { force } | Aus: boolean (lastHand-Modus aktiv?)
  return 0;
}

function getLiveBetBounds() {
  const engine = AppState.liveEngine;
  if (!engine || engine.mode === "stud") return null;
  const legal = engine.getLegalActions();
  const p = engine.getActivePlayer();
  if (!legal || !p) return null;

  const minBet = legal.minRaiseTo;
  const maxBet = legal.maxRaiseTo;
  const allInTotal = legal.allInTotal;
  const isPotLimit = Boolean(engine.isPotLimit);
  const totalPot = engine.players.reduce((s, pl) => s + pl.totalCommitted, 0);
  const isPostflop = engine.street !== "preflop";
  const isBet = engine.currentBet === 0;

  const rawMarkers = [];

  if (isPostflop) {
    rawMarkers.push(
      { label: "75% Pot", value: Math.min(maxBet, Math.max(minBet, engine.currentBet + Math.floor(totalPot * 0.75))) },
      { label: "50% Pot", value: Math.min(maxBet, Math.max(minBet, engine.currentBet + Math.floor(totalPot * 0.5))) },
      { label: "33% Pot", value: Math.min(maxBet, Math.max(minBet, engine.currentBet + Math.floor(totalPot / 3))) }
    );
  }

  rawMarkers.push(
    { label: "2x Pot", value: Math.min(maxBet, Math.max(minBet, engine.currentBet + totalPot * 2)) },
    { label: "1x Pot", value: Math.min(maxBet, Math.max(minBet, engine.currentBet + totalPot)) },
    { label: isBet ? "Minbet" : "Minraise", value: minBet }
  );

  const markers = [];
  rawMarkers.forEach(m => {
    if (m.value < maxBet && !markers.some(u => u.value === m.value)) {
      markers.push(m);
    }
  });

  const snapTargets = [
    { label: isPotLimit ? "Max" : "All-In", value: maxBet },
    ...markers
  ];

  return { minBet, maxBet, allInTotal, isPotLimit, isBet, markers, snapTargets, legal, street: engine.street };
}



function setLiveRaiseValue(val, mode = "exact", prevVal = null) {
  const bounds = getLiveBetBounds();
  const session = AppState.sessions[AppState.activeSessionId];
  if (!bounds || !session) return;
  const { minBet, maxBet, allInTotal, isPotLimit, isBet, markers, snapTargets } = bounds;
  const inp = document.getElementById("input-raise-to");
  const currentPrev = prevVal !== null ? prevVal : (Number(inp.value) || minBet);
  let next = Math.max(minBet, Math.min(maxBet, Math.round(val)));

  if (mode === "drag" && maxBet > minBet) {
    const snapTol = Math.max(12, Math.round((maxBet - minBet) * 0.03));
    for (const m of snapTargets) {
      if (Math.abs(next - m.value) <= snapTol) {
        next = m.value;
        break;
      }
    }
  } else if (mode === "wheel" && currentPrev !== next) {
    for (const m of snapTargets) {
      const crossedUp = currentPrev < m.value && next > m.value;
      const crossedDown = currentPrev > m.value && next < m.value;
      if (crossedUp || crossedDown) {
        next = m.value;
        break;
      }
    }
  }

  inp.value = next;

  document.querySelectorAll(".jog-stepper-5 .step-btn").forEach(btn => {
    const step = Number(btn.dataset.step);
    btn.disabled = step < 0 ? next <= minBet : next >= maxBet;
  });

  const raiseLabel = document.getElementById("raise-btn-label");
  if (raiseLabel) {
    const verb = isBet ? "Bet" : "Raise";
    const label = next >= allInTotal ? `${verb} [R] (All-In)` : `${verb} [R]`;
    raiseLabel.innerHTML = formatActionBtnHtml(next, label);
  }


  const topAllInBtn = document.getElementById("btn-slider-allin");
  if (topAllInBtn) {
    const maxLabel = isPotLimit ? "Max" : "All-In";
    topAllInBtn.textContent = `${maxLabel} (${maxBet})`;
    topAllInBtn.disabled = !bounds.legal.canAllIn && !bounds.legal.canRaise;
    topAllInBtn.classList.toggle("snapped", next === maxBet);
    topAllInBtn.classList.toggle("active", next === maxBet);
  }


  document.querySelectorAll(".fixed-bet-btn[data-fixed]").forEach(btn => {
    const fixedVal = Number(btn.dataset.fixed);
    btn.disabled = !bounds.legal.canRaise || fixedVal < minBet || fixedVal > maxBet;
    btn.classList.toggle("active", fixedVal === next);
  });

  const pct = chipsToRatio(next, minBet, maxBet) * 100;
  document.getElementById("bet-track-fill").style.height = `${pct}%`;
  document.getElementById("bet-track-thumb").style.bottom = `${pct}%`;

  const markersContainer = document.getElementById("dynamic-markers");
  markersContainer.innerHTML = "";

  const trackHeight = markersContainer.clientHeight || 132;
  const btnHeight = 20;
  const minGapPx = 1;
  const minBottomPx = 10;

  const positionedMarkers = [...markers]
    .sort((a, b) => a.value - b.value)
    .map(m => ({
      ...m,
      bottomPx: minBottomPx + chipsToRatio(m.value, minBet, maxBet) * trackHeight
    }));

  for (let i = 1; i < positionedMarkers.length; i++) {
    const minAllowedBottom = positionedMarkers[i - 1].bottomPx + btnHeight + minGapPx;
    if (positionedMarkers[i].bottomPx < minAllowedBottom) {
      positionedMarkers[i].bottomPx = minAllowedBottom;
    }
  }

  const maxTopBottom = trackHeight - 40;
  if (positionedMarkers.length > 0 && positionedMarkers[positionedMarkers.length - 1].bottomPx > maxTopBottom) {
    positionedMarkers[positionedMarkers.length - 1].bottomPx = maxTopBottom;
    for (let i = positionedMarkers.length - 2; i >= 0; i--) {
      const maxAllowedBottom = positionedMarkers[i + 1].bottomPx - (btnHeight + minGapPx);
      if (positionedMarkers[i].bottomPx > maxAllowedBottom) {
        positionedMarkers[i].bottomPx = Math.max(0, maxAllowedBottom);
      }
    }
  }

  const renderedMarkerBtns = [];

  positionedMarkers.forEach(m => {
    if (m.bottomPx < 0 || m.bottomPx > maxTopBottom) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "marker-btn" + (next === m.value ? " snapped active" : "");
    btn.style.bottom = `${m.bottomPx}px`;
    btn.textContent = `${m.label} (${m.value})`;
    btn.addEventListener("click", () => setLiveRaiseValue(m.value, "exact"));
    markersContainer.appendChild(btn);
    renderedMarkerBtns.push(btn);
  });

  const allSyncBtns = topAllInBtn ? [topAllInBtn, ...renderedMarkerBtns] : renderedMarkerBtns;
  allSyncBtns.forEach(b => { b.style.width = "max-content"; });
  const maxWidthPx = Math.max(0, ...allSyncBtns.map(b => Math.ceil(b.getBoundingClientRect().width)));
  if (maxWidthPx > 0) {
    allSyncBtns.forEach(b => { b.style.width = `${maxWidthPx}px`; });
  }
}

function renderStudActiveDeck(session, engine) {
  // Ein: session, engine | Aus: void (rendert Stud-Deck anhand game_variant_code & Limits)
  return 0;
}


function renderBetweenHandsHud(session, stacks) {
  // Ein: session, stacks | Aus: void (rendert Orbit-, Dealer- & Varianten-HUD)
  return 0;
}

function renderRecentHandsHistory(session, limit = 5) {
  // Ein: session, limit | Aus: HTML-String (Protokoll dynamisch aus Actions/Returns/Awards)
  return 0;
}

function renderTableView() {
  // Ein: - | Aus: void (rendert Tisch, Plätze, Pots, Steppers & Aktions-Deck)
  return 0;
}




async function finalizeCompletedHand(session, engine, potSelectionsList) {
  // Ein: session, engine, potSelectionsList | Aus: Promise<void> (atomare DB-Transaktion & Rotation)
  return 0;
}

function openShowdownModal(engine, gameVariant = "") {
  // Ein: engine, variantCode | Aus: void (öffnet Showdown-Modal mit Pots & Hi-Lo-Auswahl)
  return 0;
}

// =========================================================================
// 7. STATISTIK-ANSICHT & SVG-CHART
// =========================================================================
function formatBuyInStat(val) {
  const num = Number(val) || 0;
  if (Math.abs(num - Math.round(num)) < 1e-9) {
    return String(Math.round(num));
  }
  return num.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
}

function syncStatsPlayersTableHeader() {
  const tbody = document.getElementById("stats-players-body");
  const table = tbody?.closest("table");
  const theadRow = table?.querySelector("thead tr");
  if (!theadRow) return;

  theadRow.innerHTML = `
    <th>Spieler</th>
    <th class="num">Sessions</th>
    <th class="num">Hände</th>
    <th class="num">Buy-ins</th>
    <th class="num">All Ins</th>
    <th class="num">VPIP</th>
    <th class="num">3-Bet</th>
    <th class="num">Saw Flop</th>
    <th class="num">Showdown</th>
    <th class="num">Netto</th>
  `;
}

function getAllSortedSessionsForStats() {
  // Ein: - | Aus: Array<Session> (sortiert nach started_at/created_at DESC)
  return 0;
}

function getSelectedStatsSessions(scopeInput = null) {
  const allSessions = getAllSortedSessionsForStats();
  const validIds = new Set(allSessions.map(s => s.id));

  if (Array.isArray(scopeInput)) {
    AppState.statsSelectedSessionIds = scopeInput.filter(id => validIds.has(id));
  } else if (typeof scopeInput === "string") {
    if (scopeInput === "ALL" || scopeInput === "all") {
      AppState.statsSelectedSessionIds = allSessions.map(s => s.id);
    } else if (validIds.has(scopeInput)) {
      AppState.statsSelectedSessionIds = [scopeInput];
    }
  } else if (!Array.isArray(AppState.statsSelectedSessionIds)) {
    AppState.statsSelectedSessionIds = allSessions.map(s => s.id);
  } else {
    AppState.statsSelectedSessionIds = AppState.statsSelectedSessionIds.filter(id => validIds.has(id));
  }

  const selectedSet = new Set(AppState.statsSelectedSessionIds);
  return {
    allSessions,
    selectedIds: AppState.statsSelectedSessionIds,
    selectedSessions: allSessions.filter(s => selectedSet.has(s.id))
  };
}

function renderStatsScopeDropdown() {
  // Ein: - | Aus: void (befüllt Session-Filter-Dropdown)
  return 0;
}

function renderStatsView(selectedSessionId = null) {
  // Ein: selectedSessionId | Aus: void (rendert Tabelle, Hand-Historie, Chart, H2H, Highlights)
  return 0;
}

function renderEquityChart(sessions, statsList) {
  // Ein: sessions, statsList | Aus: void (rendert SVG-Verlaufschart aus hand_players.net_delta)
  return 0;
}

function formatPlayerActionsDiagnostic(playerId, hand) {
  // Ein: playerId, hand | Aus: { actionCount, sumPaid, byStreet, formattedAll }
  return 0;
}

function logChipMismatchDiagnostic(session, hand, player, expectedDelta, storedDelta) {
  // Ein: session, hand, player, expectedDelta, storedDelta | Aus: void (Konsolen-Diagnose)
  return 0;
}

function replayAndValidateSession(session) {
  // Ein: session | Aus: boolean (Replay & Integritätsprüfung gegen neues Schema)
  return 0;
}


// =========================================================================
// 8. V3 EXPORT & SMART-MERGE IMPORT INKL. V2-MIGRATION & VALIDIERUNG
// =========================================================================
async function exportAllData() {
  // Ein: - | Aus: Promise<void> (lädt V4-JSON herunter & speichert last_export_at)
  return 0;
}

async function importAndMergeData(file) {
  // Ein: File (.json) | Aus: Promise<void> (Normalisierung, UUID-Upsert-Merge, SQL-Checks, Report)
  return 0;
}

// =========================================================================
// V1 -> V3 KONVERTER FÜR ALTES EXPORTFORMAT ("format": "poker-tracker", version: 1)
// =========================================================================
function isV1PokerTrackerExport(rawData) {
  return Boolean(
    rawData &&
    rawData.format === "poker-tracker" &&
    Number(rawData.version) === 1 &&
    Array.isArray(rawData.players) &&
    Array.isArray(rawData.sessions)
  );
}

function parseIsoTimestampMs(val) {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string" && val.trim()) {
    const ms = Date.parse(val);
    if (!Number.isNaN(ms)) return ms;
  }
  return null;
}

function convertV1ActionToV3(rawAct, streetBetByPlayer, playerStacks) {
  // Ein: rawAct, streetBetByPlayer, playerStacks | Aus: hand_actions-Zeilenobjekt (Zielschema V4)
  return 0;
}
function convertV1HandToV3(rawHand, sessionDefaults = {}) {
  // Ein: rawHand, sessionDefaults | Aus: normalisiertes Hand-Objekt für neue Tabellen (Zielschema V4)
  return 0;
}

function normalizeV1ToV3Root(rawData) {
  // Ein: rawData (V1) | Aus: normalisiertes Import-Paket (Version 4)
  return 0;
}

// =========================================================================
// 9. EVENT-LISTENER & INITIALISIERUNG
// =========================================================================
function bindEvents() {
  navhome?.addEventListener("click", () => switchView("view-home"));
  navtable?.addEventListener("click", () => switchView("view-table"));
  navstats?.addEventListener("click", () => switchView("view-stats"));

  const toggleResizersBtn = document.getElementById("btn-toggle-resizers");
  const resizerX = document.getElementById("layout-resizer-x");
  const resizerY = document.getElementById("layout-resizer-y");
  const resizerProtocol = document.getElementById("layout-resizer-protocol");
  const workspaceEl = document.getElementById("table-workspace");
  const cellProtocolEl = document.querySelector(".cell-protocol");
  const viewTableEl = document.getElementById("view-table");

  const homeSplitEl = document.getElementById("home-split-layout");
  const leftCardEl = document.getElementById("home-card-new-session");
  const rightCardEl = document.getElementById("home-card-sessions");
  const leftBodyEl = leftCardEl?.querySelector(".home-card-body");
  const rightBodyEl = rightCardEl?.querySelector(".home-card-body");
  const btnToggleNewSession = document.getElementById("btn-toggle-new-session");
  const btnToggleSavedSessions = document.getElementById("btn-toggle-saved-sessions");

  let homeSplitAnimTimer = null;
  let currentHomeSplitMode = null;

  const getSplitDurationMs = () => {
    if (!homeSplitEl) return 580;
    const raw = getComputedStyle(homeSplitEl).getPropertyValue("--home-split-duration").trim();
    if (raw.endsWith("ms")) return parseFloat(raw) || 580;
    if (raw.endsWith("s")) return (parseFloat(raw) || 0.58) * 1000;
    return 580;
  };

  const unlockBodyWidths = () => {
    [leftBodyEl, rightBodyEl].forEach(el => el?.style.removeProperty("--locked-body-width"));
  };

  const applyFinalHomeBodyState = (mode) => {
    if (mode === "left") {
      leftBodyEl?.classList.add("body-hidden");
      leftBodyEl?.classList.remove("body-fading-out");
      rightBodyEl?.classList.remove("body-hidden", "body-fading-out");
    } else if (mode === "right") {
      rightBodyEl?.classList.add("body-hidden");
      rightBodyEl?.classList.remove("body-fading-out");
      leftBodyEl?.classList.remove("body-hidden", "body-fading-out");
    } else {
      leftBodyEl?.classList.remove("body-hidden", "body-fading-out");
      rightBodyEl?.classList.remove("body-hidden", "body-fading-out");
    }
    homeSplitEl?.classList.remove("is-animating");
    unlockBodyWidths();
  };

  const setHomeSplitMode = (mode) => {
    if (!homeSplitEl) return;
    currentHomeSplitMode = mode;

    if (homeSplitAnimTimer) {
      clearTimeout(homeSplitAnimTimer);
      homeSplitAnimTimer = null;
    }

    const durationMs = getSplitDurationMs();

    [leftBodyEl, rightBodyEl].forEach(bodyEl => {
      if (!bodyEl) return;
      if (bodyEl.classList.contains("body-hidden")) {
        bodyEl.classList.remove("body-hidden");
        bodyEl.classList.add("body-fading-out");
      }
      const w = bodyEl.getBoundingClientRect().width;
      if (w > 0) bodyEl.style.setProperty("--locked-body-width", `${Math.ceil(w)}px`);
    });

    homeSplitEl.classList.add("is-animating");

    if (mode === "left") {
      leftBodyEl?.classList.add("body-fading-out");
    } else if (mode === "right") {
      rightBodyEl?.classList.add("body-fading-out");
    }

    homeSplitEl.classList.toggle("collapse-left", mode === "left");
    homeSplitEl.classList.toggle("collapse-right", mode === "right");

    if (btnToggleNewSession) {
      btnToggleNewSession.classList.toggle("active", mode === "left");
      btnToggleNewSession.setAttribute("aria-expanded", String(mode !== "left"));
    }
    if (btnToggleSavedSessions) {
      btnToggleSavedSessions.classList.toggle("active", mode === "right");
      btnToggleSavedSessions.setAttribute("aria-expanded", String(mode !== "right"));
    }

    homeSplitAnimTimer = setTimeout(() => {
      homeSplitAnimTimer = null;
      applyFinalHomeBodyState(currentHomeSplitMode);
    }, durationMs);
  };

  btnToggleNewSession?.addEventListener("click", () => {
    const nextMode = currentHomeSplitMode === "left" ? null : "left";
    setHomeSplitMode(nextMode);
  });

  btnToggleSavedSessions?.addEventListener("click", () => {
    const nextMode = currentHomeSplitMode === "right" ? null : "right";
    setHomeSplitMode(nextMode);
  });

  document.getElementById("sessions-list-body")?.addEventListener("click", (e) => {
    const deleteBtn = e.target.closest("[data-delete-session-id]");
    if (!deleteBtn) return;
    e.stopPropagation();
    session_delete(deleteBtn.dataset.deleteSessionId);
  });

  function openEditStakesModal() {
    // Ein: - | Aus: void (füllt Stakes-Modal aus Session & game_variants)
    return 0;
  }

  const closeEditStakesModal = () => {
    document.getElementById("modal-edit-stakes")?.classList.add("hidden");
  };

  document.getElementById("top-stakes-ticker")?.addEventListener("click", (e) => {
    if (e.target.closest("#btn-open-edit-stakes")) {
      e.stopPropagation();
      openEditStakesModal();
    }
  });

  document.getElementById("btn-close-stakes")?.addEventListener("click", closeEditStakesModal);
  document.getElementById("btn-cancel-stakes")?.addEventListener("click", closeEditStakesModal);

  document.getElementById("stakes-quick-presets")?.addEventListener("click", (e) => {
    const presetBtn = e.target.closest("[data-preset-sb]");
    if (presetBtn) {
      document.getElementById("edit-stakes-sb").value = presetBtn.dataset.presetSb;
      document.getElementById("edit-stakes-bb").value = presetBtn.dataset.presetBb;
      return;
    }
    if (e.target.closest("[data-double-stakes]")) {
      const sbEl = document.getElementById("edit-stakes-sb");
      const bbEl = document.getElementById("edit-stakes-bb");
      const anteEl = document.getElementById("edit-stakes-ante");
      sbEl.value = Math.max(1, (Number(sbEl.value) || 5) * 2);
      bbEl.value = Math.max(1, (Number(bbEl.value) || 10) * 2);
      if (!anteEl.disabled && Number(anteEl.value) > 0) {
        anteEl.value = Number(anteEl.value) * 2;
      }
    }
  });

  async function handleSaveStakes() {
    // Ein: - (DOM-Inputs) | Aus: Promise<void> (speichert default_sb/bb/ante in sessions)
    return 0;
  }
  document.getElementById("btn-save-stakes")?.addEventListener("click", handleSaveStakes);

  const minPctX = Number(resizerX?.getAttribute("aria-valuemin")) || 20;
  const maxPctX = Number(resizerX?.getAttribute("aria-valuemax")) || 50;
  let currentPctX = Number(resizerX?.getAttribute("aria-valuenow")) || AppState.layoutResizerXPct || 27;

  const minHeightY = 190;
  const maxHeightY = Number(resizerY?.getAttribute("aria-valuemax")) || 320;
  let currentHeightY = Math.max(
    minHeightY,
    Math.min(maxHeightY, Number(resizerY?.getAttribute("aria-valuenow")) || AppState.layoutResizerYHeight || 200)
  );
  if (resizerY) resizerY.setAttribute("aria-valuemin", String(minHeightY));

  const minHeightProtocol = Number(resizerProtocol?.getAttribute("aria-valuemin")) || 95;
  const maxHeightProtocol = Number(resizerProtocol?.getAttribute("aria-valuemax")) || 420;
  let currentHeightProtocol = Number(resizerProtocol?.getAttribute("aria-valuenow")) || AppState.layoutResizerProtocolHeight || 180;

  let saveResizerTimer = null;

  const setResizerEnabledState = (enabled) => {
    AppState.resizersEnabled = Boolean(enabled);
    viewTableEl?.classList.toggle("resizers-active", AppState.resizersEnabled);
    toggleResizersBtn?.classList.toggle("active", AppState.resizersEnabled);
    toggleResizersBtn?.setAttribute("aria-pressed", String(AppState.resizersEnabled));
    [resizerX, resizerY, resizerProtocol].forEach(el => {
      if (el) el.setAttribute("aria-disabled", String(!AppState.resizersEnabled));
    });
  };

  const applyLayoutResizers = (nextPctX, nextHeightY, nextHeightProtocol) => {
    if (typeof nextPctX === "number" && !Number.isNaN(nextPctX)) {
      currentPctX = Math.max(minPctX, Math.min(maxPctX, Math.round(nextPctX)));
      viewTableEl?.style.setProperty("--sidebar-pct", `${currentPctX}%`);
      if (resizerX) {
        resizerX.setAttribute("aria-valuenow", String(currentPctX));
        resizerX.setAttribute("aria-valuetext", `${currentPctX} Prozent rechte Spalte`);
      }
    }

    if (typeof nextHeightY === "number" && !Number.isNaN(nextHeightY)) {
      currentHeightY = Math.max(minHeightY, Math.min(maxHeightY, Math.round(nextHeightY)));
      viewTableEl?.style.setProperty("--controls-height", `${currentHeightY}px`);
      if (resizerY) {
        resizerY.setAttribute("aria-valuenow", String(currentHeightY));
        resizerY.setAttribute("aria-valuetext", `${currentHeightY} Pixel Control-Panels`);
      }
    }

    if (typeof nextHeightProtocol === "number" && !Number.isNaN(nextHeightProtocol)) {
      currentHeightProtocol = Math.max(minHeightProtocol, Math.min(maxHeightProtocol, Math.round(nextHeightProtocol)));
      viewTableEl?.style.setProperty("--standings-height", `${currentHeightProtocol}px`);
      if (resizerProtocol) {
        resizerProtocol.setAttribute("aria-valuenow", String(currentHeightProtocol));
        resizerProtocol.setAttribute("aria-valuetext", `${currentHeightProtocol} Pixel Session-Bilanz`);
      }
    }

    const exportSelect = document.getElementById("export-session-select");
    exportSelect?.addEventListener("change", updateExportScopeUI);

    const dropzone = document.getElementById("backup-dropzone");
    const importInput = document.getElementById("input-import-file");
    const importFilePill = document.getElementById("import-file-name");

    importInput?.addEventListener("change", () => {
      const file = importInput.files?.[0];
      if (importFilePill) importFilePill.textContent = file ? file.name : "Keine Datei gewählt";
      dropzone?.classList.toggle("has-file", Boolean(file));
    });

    ["dragenter", "dragover"].forEach(evt => {
      dropzone?.addEventListener(evt, e => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
    });

    dropzone?.addEventListener("dragleave", e => {
      if (!dropzone.contains(e.relatedTarget)) {
        dropzone.classList.remove("is-dragover");
      }
    });

    dropzone?.addEventListener("drop", e => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
      const files = e.dataTransfer?.files;
      if (files && files.length > 0 && importInput) {
        importInput.files = files;
        importInput.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });

  };

  window.applyLayoutResizers = applyLayoutResizers;

  async function saveResizerValues() {
    // Ein: - | Aus: Promise<void> (speichert Resizer-Werte in app_preferences)
    return 0;
  }

  const scheduleResizerSave = () => {
    if (saveResizerTimer) clearTimeout(saveResizerTimer);
    saveResizerTimer = setTimeout(() => {
      saveResizerTimer = null;
      saveResizerValues();
    }, 150);
  };

  setResizerEnabledState(false);
  applyLayoutResizers(currentPctX, currentHeightY, currentHeightProtocol);

  toggleResizersBtn?.addEventListener("click", () => {
    const nextEnabled = !AppState.resizersEnabled;
    setResizerEnabledState(nextEnabled);
    showToast(nextEnabled ? "Layout-Resizer aktiviert" : "Layout-Resizer gesperrt");
  });

  if (resizerX && workspaceEl) {
    resizerX.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !AppState.resizersEnabled || resizerX.getAttribute("aria-disabled") === "true") return;
      e.preventDefault();
      resizerX.setPointerCapture(e.pointerId);
      resizerX.classList.add("resizing");

      const onPointerMove = (ev) => {
        const rect = workspaceEl.getBoundingClientRect();
        if (rect.width <= 0) return;
        const rightPaneWidth = rect.right - ev.clientX - 9;
        applyLayoutResizers((rightPaneWidth / rect.width) * 100, currentHeightY, currentHeightProtocol);
      };

      const stopResize = () => {
        resizerX.classList.remove("resizing");
        resizerX.removeEventListener("pointermove", onPointerMove);
        resizerX.removeEventListener("pointerup", stopResize);
        resizerX.removeEventListener("pointercancel", stopResize);
        resizerX.removeEventListener("lostpointercapture", stopResize);
        saveResizerValues();
      };

      resizerX.addEventListener("pointermove", onPointerMove);
      resizerX.addEventListener("pointerup", stopResize);
      resizerX.addEventListener("pointercancel", stopResize);
      resizerX.addEventListener("lostpointercapture", stopResize);
    });

    resizerX.addEventListener("keydown", (e) => {
      if (!AppState.resizersEnabled || resizerX.getAttribute("aria-disabled") === "true") return;
      const step = e.shiftKey ? 10 : 2;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        applyLayoutResizers(currentPctX - step, currentHeightY, currentHeightProtocol);
        scheduleResizerSave();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        applyLayoutResizers(currentPctX + step, currentHeightY, currentHeightProtocol);
        scheduleResizerSave();
      }
    });
  }

  if (resizerY && workspaceEl) {
    resizerY.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !AppState.resizersEnabled || resizerY.getAttribute("aria-disabled") === "true") return;
      e.preventDefault();
      resizerY.setPointerCapture(e.pointerId);
      resizerY.classList.add("resizing");

      const onPointerMove = (ev) => {
        const rect = workspaceEl.getBoundingClientRect();
        if (rect.height <= 0) return;
        const bottomPaneHeight = rect.bottom - ev.clientY - 9;
        applyLayoutResizers(currentPctX, bottomPaneHeight, currentHeightProtocol);
      };

      const stopResize = () => {
        resizerY.classList.remove("resizing");
        resizerY.removeEventListener("pointermove", onPointerMove);
        resizerY.removeEventListener("pointerup", stopResize);
        resizerY.removeEventListener("pointercancel", stopResize);
        resizerY.removeEventListener("lostpointercapture", stopResize);
        saveResizerValues();
      };

      resizerY.addEventListener("pointermove", onPointerMove);
      resizerY.addEventListener("pointerup", stopResize);
      resizerY.addEventListener("pointercancel", stopResize);
      resizerY.addEventListener("lostpointercapture", stopResize);
    });

    resizerY.addEventListener("keydown", (e) => {
      if (!AppState.resizersEnabled || resizerY.getAttribute("aria-disabled") === "true") return;
      const step = e.shiftKey ? 20 : 6;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        applyLayoutResizers(currentPctX, currentHeightY + step, currentHeightProtocol);
        scheduleResizerSave();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        applyLayoutResizers(currentPctX, currentHeightY - step, currentHeightProtocol);
        scheduleResizerSave();
      }
    });
  }

  if (resizerProtocol && cellProtocolEl) {
    resizerProtocol.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !AppState.resizersEnabled || resizerProtocol.getAttribute("aria-disabled") === "true") return;
      e.preventDefault();
      resizerProtocol.setPointerCapture(e.pointerId);
      resizerProtocol.classList.add("resizing");

      const onPointerMove = (ev) => {
        const rect = cellProtocolEl.getBoundingClientRect();
        if (rect.height <= 0) return;
        const standingsHeight = ev.clientY - rect.top - 9;
        applyLayoutResizers(currentPctX, currentHeightY, standingsHeight);
      };

      const stopResize = () => {
        resizerProtocol.classList.remove("resizing");
        resizerProtocol.removeEventListener("pointermove", onPointerMove);
        resizerProtocol.removeEventListener("pointerup", stopResize);
        resizerProtocol.removeEventListener("pointercancel", stopResize);
        resizerProtocol.removeEventListener("lostpointercapture", stopResize);
        saveResizerValues();
      };

      resizerProtocol.addEventListener("pointermove", onPointerMove);
      resizerProtocol.addEventListener("pointerup", stopResize);
      resizerProtocol.addEventListener("pointercancel", stopResize);
      resizerProtocol.addEventListener("lostpointercapture", stopResize);
    });

    resizerProtocol.addEventListener("keydown", (e) => {
      if (!AppState.resizersEnabled || resizerProtocol.getAttribute("aria-disabled") === "true") return;
      const step = e.shiftKey ? 20 : 6;
      if (e.key === "ArrowUp") {
        e.preventDefault();
        applyLayoutResizers(currentPctX, currentHeightY, currentHeightProtocol - step);
        scheduleResizerSave();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        applyLayoutResizers(currentPctX, currentHeightY, currentHeightProtocol + step);
        scheduleResizerSave();
      }
    });
  }

  const openBackup = () => {
    populateExportSessionSelect();
    document.getElementById("modal-backup")?.classList.remove("hidden");
  };
  navbackup?.addEventListener("click", openBackup);
  document.getElementById("btn-open-export-from-banner")?.addEventListener("click", openBackup);
  document.getElementById("btn-close-backup")?.addEventListener("click", () => {
    document.getElementById("modal-backup")?.classList.add("hidden");
  });
  document.getElementById("btn-download-export")?.addEventListener("click", exportAllData);
  document.getElementById("input-import-file")?.addEventListener("change", (e) => {
    if (e.target.files[0]) importAndMergeData(e.target.files[0]);
  });

  document.getElementById("btn-add-seat-draft")?.addEventListener("click", () => {
    const nameInput = document.getElementById("new-player-name");
    const stackInput = document.getElementById("new-player-stack");
    const defaultBuyin = Number(document.getElementById("new-session-buyin")?.value) || 1000;
    const name = nameInput?.value.trim() || "";
    const stack = Number(stackInput?.value) || defaultBuyin;

    if (!name) return showToast("Bitte einen Spielernamen eingeben.", true);
    if (AppState.draftSeats.some(s => normalizeName(s.name) === normalizeName(name))) {
      return showToast("Dieser Spieler sitzt bereits am Tisch.", true);
    }

    AppState.draftSeats.push({ name, stack });
    if (nameInput) nameInput.value = "";
    if (stackInput) stackInput.value = "";
    renderHomeView();
  });

  async function handleStartSession() {
    // Ein: - (Draft-Form) | Aus: Promise<void> (legt sessions, session_players & buyin-Adjustments an)
    return 0;
  }
  document.getElementById("btn-start-session")?.addEventListener("click", handleStartSession);

  function triggerDealHand() {
    // Ein: - | Aus: void (startet PokerHandEngine mit active_variant_code & Limits)
    return 0;
  }

  document.getElementById("btn-deal-hand")?.addEventListener("click", (e) => {
    if (e.target.closest("[data-dealer-guard]") || e.target.closest("[data-orbit-switch]")) {
      return;
    }
    triggerDealHand();
  });

  document.getElementById("btn-deal-hand")?.addEventListener("keydown", (e) => {
    if (e.target.closest("[data-dealer-guard]")) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      triggerDealHand();
    }
  });

  async function handleOrbitModeTrigger(e) {
    // Ein: ClickEvent | Aus: Promise<void> (aktualisiert orbit_mode & orbit_hand_count in sessions)
    return 0;
  }
  document.getElementById("bh-orbit-mode-trigger")?.addEventListener("click", handleOrbitModeTrigger);

  async function handleDealerSeatChange(e) {
    // Ein: ChangeEvent | Aus: Promise<void> (aktualisiert current_dealer_seat in sessions)
    return 0;
  }
  document.getElementById("dealer-seat-select")?.addEventListener("change", handleDealerSeatChange);

  async function handleGameVariantChange(e) {
    // Ein: ChangeEvent | Aus: Promise<void> (aktualisiert active_variant_code/rotation_index/orbit_hand_count)
    return 0;
  }
  document.getElementById("game-variant-select")?.addEventListener("change", handleGameVariantChange);

  const performTurnAction = (type, amount = 0) => {
    if (!AppState.liveEngine) return;
    const p = AppState.liveEngine.getActivePlayer();
    if (!p) return;
    try {
      AppState.liveEngine.act(p.playerId, type, amount);
      renderTableView();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  document.querySelectorAll(".fixed-bet-btn[data-fixed]").forEach(btn => {
    btn.addEventListener("click", () => {
      const targetVal = Number(btn.dataset.fixed);
      if (!targetVal || btn.disabled) return;
      performTurnAction("raise", targetVal);
    });
  });

  document.getElementById("btn-slider-allin")?.addEventListener("click", () => {
    const bounds = getLiveBetBounds();
    if (bounds) setLiveRaiseValue(bounds.maxBet, "exact");
  });

  document.getElementById("btn-act-fold")?.addEventListener("click", () => performTurnAction("fold"));
  document.getElementById("btn-act-call")?.addEventListener("click", () => {
    const legal = AppState.liveEngine?.getLegalActions();
    if (!legal) return;
    if (legal.canCheck) performTurnAction("check");
    else performTurnAction("call");
  });

  const raiseInput = document.getElementById("input-raise-to");

  function commitRaiseInputValue() {
    const bounds = getLiveBetBounds();
    if (!bounds || !raiseInput) return;

    const raw = Number(raiseInput.value);
    if (raiseInput.value.trim() === "" || Number.isNaN(raw)) {
      setLiveRaiseValue(bounds.minBet, "exact");
      return;
    }

    setLiveRaiseValue(raw, "exact");
  }

  raiseInput?.addEventListener("input", () => {
    const bounds = getLiveBetBounds();
    const raiseLabel = document.getElementById("raise-btn-label");
    if (!bounds || !raiseLabel) return;

    const allInTotal = bounds.allInTotal ?? bounds.legal?.allInTotal ?? bounds.maxBet;
    const rawStr = raiseInput.value.trim();
    const typed = Number(rawStr);

    const preview = (rawStr === "" || Number.isNaN(typed))
      ? bounds.minBet
      : Math.max(bounds.minBet, Math.min(bounds.maxBet, Math.round(typed)));

    const verb = bounds.isBet ? "Bet" : "Raise";
    const label = preview >= allInTotal ? `${verb} [R] (All-In)` : `${verb} [R]`;
    raiseLabel.innerHTML = formatActionBtnHtml(preview, label);
  });


  raiseInput?.addEventListener("change", commitRaiseInputValue);
  raiseInput?.addEventListener("blur", commitRaiseInputValue);

  raiseInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      raiseInput.blur();
    }
  });

  const raiseBtn = document.getElementById("btn-act-raise");
  const holdBar = document.getElementById("raise-hold-bar");
  const TAP_MAX_MS = 250;
  const HOLD_START_DELAY_MS = 100;
  const HOLD_ALLIN_MS = 1000;

  let holdStartTimer = null;
  let raiseHoldTimer = null;
  let raiseDownAt = 0;
  let didTriggerAllIn = false;
  let holdSource = null;

  function resetRaiseHold() {
    if (holdStartTimer) {
      clearTimeout(holdStartTimer);
      holdStartTimer = null;
    }
    if (raiseHoldTimer) {
      clearTimeout(raiseHoldTimer);
      raiseHoldTimer = null;
    }
    raiseDownAt = 0;
    holdSource = null;
    raiseBtn?.classList.remove("holding");
    if (holdBar) {
      holdBar.style.transition = "width 0s linear";
      holdBar.style.width = "0%";
      void holdBar.offsetWidth;
      holdBar.style.transition = "";
      holdBar.style.width = "";
    }
  }


  function startRaiseHold(source) {
    if (!raiseBtn || raiseBtn.disabled || raiseDownAt) return;

    resetRaiseHold();
    holdSource = source;
    didTriggerAllIn = false;
    raiseDownAt = Date.now();

    holdStartTimer = setTimeout(() => {
      holdStartTimer = null;
      if (!raiseDownAt) return;
      if (holdBar) {
        holdBar.style.width = "0%";
        void holdBar.offsetWidth;
        holdBar.style.width = "";
      }
      raiseBtn.classList.add("holding");

      raiseHoldTimer = setTimeout(() => {
        raiseHoldTimer = null;
        if (!raiseDownAt || !raiseBtn || raiseBtn.disabled) {
          resetRaiseHold();
          return;
        }

        didTriggerAllIn = true;
        raiseDownAt = 0;
        raiseBtn.classList.remove("holding");
        if (holdBar) {
          holdBar.style.transition = "width 0s linear";
          holdBar.style.width = "0%";
          void holdBar.offsetWidth;
          holdBar.style.transition = "";
          holdBar.style.width = "";
        }

        const bounds = getLiveBetBounds();
        if (!bounds?.legal) return;
        const { canAllIn, canRaise, maxRaiseTo, allInTotal } = bounds.legal;

        if (canAllIn && maxRaiseTo >= allInTotal) {
          performTurnAction("allin");
        } else if (canRaise) {
          performTurnAction("raise", maxRaiseTo);
        }
      }, Math.max(0, HOLD_ALLIN_MS - HOLD_START_DELAY_MS));
    }, HOLD_START_DELAY_MS);
  }

  function releaseRaiseHold(source) {
    if (!raiseDownAt && !didTriggerAllIn) return;
    if (holdSource && source && holdSource !== source) return;

    const pressDuration = raiseDownAt ? (Date.now() - raiseDownAt) : Infinity;
    const wasAllInTriggered = didTriggerAllIn;
    resetRaiseHold();
    didTriggerAllIn = false;

    if (!wasAllInTriggered && pressDuration <= TAP_MAX_MS && raiseBtn && !raiseBtn.disabled) {
      commitRaiseInputValue();
      const val = Number(raiseInput?.value);
      performTurnAction("raise", val);
    }
  }

  raiseBtn?.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || raiseBtn.disabled) return;
    startRaiseHold("pointer");
  });

  raiseBtn?.addEventListener("pointerup", (e) => {
    e.preventDefault();
    e.stopPropagation();
    releaseRaiseHold("pointer");
  });

  raiseBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  raiseBtn?.addEventListener("pointerleave", () => {
    if (holdSource === "pointer") resetRaiseHold();
  });
  raiseBtn?.addEventListener("pointercancel", () => {
    if (holdSource === "pointer") resetRaiseHold();
  });

  function setStudBringInSeat(targetSeat) {
    // Ein: targetSeat | Aus: void (aktualisiert Stud-Lead in hand_streets statt set_lead-Action)
    return 0;
  }


  document.getElementById("stud-seat-numpad")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-stud-seat]");
    if (!btn || btn.disabled) return;
    setStudBringInSeat(Number(btn.dataset.studSeat));
  });

  document.getElementById("btn-act-stud-fold")?.addEventListener("click", () => performTurnAction("fold"));
  document.getElementById("btn-act-stud-call")?.addEventListener("click", () => {
    const legal = AppState.liveEngine?.getLegalActions();
    if (!legal) return;
    performTurnAction(legal.canCheck ? "check" : "call");
  });

  const studRaiseBtn = document.getElementById("btn-act-stud-raise");
  const studHoldBar = document.getElementById("raise-stud-hold-bar");
  let studHoldStartTimer = null;
  let studRaiseHoldTimer = null;
  let studRaiseDownAt = 0;
  let studDidTriggerAllIn = false;
  let studHoldSource = null;

  function resetStudRaiseHold() {
    if (studHoldStartTimer) {
      clearTimeout(studHoldStartTimer);
      studHoldStartTimer = null;
    }
    if (studRaiseHoldTimer) {
      clearTimeout(studRaiseHoldTimer);
      studRaiseHoldTimer = null;
    }
    studRaiseDownAt = 0;
    studHoldSource = null;
    studRaiseBtn?.classList.remove("holding");
    if (studHoldBar) {
      studHoldBar.style.transition = "width 0s linear";
      studHoldBar.style.width = "0%";
      void studHoldBar.offsetWidth;
      studHoldBar.style.transition = "";
      studHoldBar.style.width = "";
    }
  }

  function startStudRaiseHold(source) {
    if (!studRaiseBtn || studRaiseBtn.disabled || studRaiseDownAt) return;
    resetStudRaiseHold();
    studHoldSource = source;
    studDidTriggerAllIn = false;
    studRaiseDownAt = Date.now();

    studHoldStartTimer = setTimeout(() => {
      studHoldStartTimer = null;
      if (!studRaiseDownAt) return;
      if (studHoldBar) {
        studHoldBar.style.width = "0%";
        void studHoldBar.offsetWidth;
        studHoldBar.style.width = "";
      }
      studRaiseBtn.classList.add("holding");

      studRaiseHoldTimer = setTimeout(() => {
        studRaiseHoldTimer = null;
        if (!studRaiseDownAt || !studRaiseBtn || studRaiseBtn.disabled) {
          resetStudRaiseHold();
          return;
        }

        studDidTriggerAllIn = true;
        studRaiseDownAt = 0;
        studRaiseBtn.classList.remove("holding");
        if (studHoldBar) {
          studHoldBar.style.transition = "width 0s linear";
          studHoldBar.style.width = "0%";
          void studHoldBar.offsetWidth;
          studHoldBar.style.transition = "";
          studHoldBar.style.width = "";
        }

        const legal = AppState.liveEngine?.getLegalActions();
        if (!legal) return;

        if (legal.canAllIn && !legal.isCapped && legal.maxRaiseTo >= legal.allInTotal) {
          performTurnAction("allin");
        } else if (legal.canRaise) {
          performTurnAction("raise", legal.maxRaiseTo);
        }
      }, Math.max(0, HOLD_ALLIN_MS - HOLD_START_DELAY_MS));
    }, HOLD_START_DELAY_MS);
  }


  function releaseStudRaiseHold(source) {
    if (!studRaiseDownAt && !studDidTriggerAllIn) return;
    if (studHoldSource && source && studHoldSource !== source) return;

    const pressDuration = studRaiseDownAt ? (Date.now() - studRaiseDownAt) : Infinity;
    const wasAllInTriggered = studDidTriggerAllIn;
    resetStudRaiseHold();
    studDidTriggerAllIn = false;

    if (!wasAllInTriggered && pressDuration <= TAP_MAX_MS && studRaiseBtn && !studRaiseBtn.disabled) {
      const legal = AppState.liveEngine?.getLegalActions();
      if (legal) performTurnAction("raise", legal.minRaiseTo);
    }
  }

  studRaiseBtn?.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || studRaiseBtn.disabled) return;
    startStudRaiseHold("pointer");
  });

  studRaiseBtn?.addEventListener("pointerup", (e) => {
    e.preventDefault();
    e.stopPropagation();
    releaseStudRaiseHold("pointer");
  });

  studRaiseBtn?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  studRaiseBtn?.addEventListener("pointerleave", () => {
    if (studHoldSource === "pointer") resetStudRaiseHold();
  });

  studRaiseBtn?.addEventListener("pointercancel", () => {
    if (studHoldSource === "pointer") resetStudRaiseHold();
  });

  document.getElementById("toggle-scale-mode")?.addEventListener("change", (e) => {
    AppState.isLogScale = e.target.checked;
    const scaleLabel = document.getElementById("scale-mode-label");
    if (scaleLabel) scaleLabel.textContent = AppState.isLogScale ? "Log" : "Lin";
    const curVal = Number(raiseInput?.value) || 0;
    setLiveRaiseValue(curVal, "exact");
  });

  document.querySelectorAll(".step-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      if (btn.disabled) return;
      const delta = Number(btn.dataset.step);
      const cur = Number(raiseInput?.value) || 0;
      setLiveRaiseValue(cur + delta, "exact");
    });
  });

  const betTrack = document.getElementById("bet-track");
  function handleBetTrackPointer(e) {
    const bounds = getLiveBetBounds();
    if (!bounds || !betTrack) return;
    const rect = betTrack.getBoundingClientRect();
    const relY = Math.max(0, Math.min(rect.height, rect.bottom - e.clientY));
    const ratio = relY / rect.height;
    const rawVal = ratioToChips(ratio, bounds.minBet, bounds.maxBet);
    setLiveRaiseValue(rawVal, "drag");
  }
  betTrack?.addEventListener("mousedown", (e) => {
    handleBetTrackPointer(e);
    const onMove = (ev) => handleBetTrackPointer(ev);
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  });

  document.getElementById("btn-toggle-theme")?.addEventListener("click", () => {
    AppState.isRedTheme = !AppState.isRedTheme;
    renderTableView();
  });

  document.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.metaKey) return;
    if (document.getElementById("view-table")?.classList.contains("hidden")) return;
    if (!AppState.liveEngine || AppState.liveEngine.street === "showdown") return;
    if (AppState.liveEngine.mode === "stud") return;

    if (e.target.closest("#current-hand-log")) return;

    const standingsCard = e.target.closest(".cell-protocol > .card:first-child");
    if (standingsCard && standingsCard.scrollHeight > standingsCard.clientHeight) {
      return;
    }

    if (e.deltaY === 0) return;

    e.preventDefault();
    const bounds = getLiveBetBounds();
    if (!bounds) return;

    const direction = e.deltaY < 0 ? 1 : -1;
    const prev = Number(raiseInput?.value) || bounds.minBet;

    if (e.shiftKey) {
      setLiveRaiseValue(prev + direction, "exact", prev);
    } else if (!AppState.isLogScale) {
      setLiveRaiseValue(prev + direction * 5, "wheel", prev);
    } else {
      const curRatio = chipsToRatio(prev, bounds.minBet, bounds.maxBet);
      const nextRatio = Math.max(0, Math.min(1, curRatio + direction * 0.035));
      let nextVal = Math.round(ratioToChips(nextRatio, bounds.minBet, bounds.maxBet));
      if (nextVal === prev) nextVal = prev + direction * 5;
      setLiveRaiseValue(nextVal, "wheel", prev);
    }
  }, { passive: false });

  function handleConfirmShowdown() {
    // Ein: - (Modal-Checkboxes) | Aus: void (übergibt Awards mit portion an Engine & finalizeCompletedHand)
    return 0;
  }
  document.getElementById("btn-confirm-showdown")?.addEventListener("click", handleConfirmShowdown);

  async function handleUndoLastClick() {
    // Ein: - | Aus: Promise<void> (startet Live-Undo oder DB-Undo der letzten Hand)
    return 0;
  }
  document.getElementById("btn-undo-last")?.addEventListener("click", handleUndoLastClick);

  function handleOpenRebuy() {
    // Ein: - | Aus: void (füllt Rebuy-Select aus session_players)
    return 0;
  }
  document.getElementById("btn-open-rebuy")?.addEventListener("click", handleOpenRebuy);

  document.getElementById("btn-close-rebuy")?.addEventListener("click", () => {
    document.getElementById("modal-rebuy")?.classList.add("hidden");
  });

  async function handleApplyRebuy() {
    // Ein: - (Rebuy-Modal) | Aus: Promise<void> (INSERT in stack_adjustments)
    return 0;
  }
  document.getElementById("btn-apply-rebuy")?.addEventListener("click", handleApplyRebuy);

  async function handleAddLatePlayer() {
    // Ein: - (Late-Reg-Inputs) | Aus: Promise<void> (INSERT session_players + buyin in stack_adjustments)
    return 0;
  }
  document.getElementById("btn-add-late-player")?.addEventListener("click", handleAddLatePlayer);

  function handleFinishSessionOpen() {
    // Ein: - | Aus: void (füllt Audit-Tabelle aus session_players & computeSessionStacks)
    return 0;
  }
  document.getElementById("btn-finish-session")?.addEventListener("click", handleFinishSessionOpen);

  document.getElementById("btn-cancel-finish")?.addEventListener("click", () => {
    document.getElementById("modal-finish")?.classList.add("hidden");
  });

  async function handleConfirmFinish() {
    // Ein: - (Audit-Inputs) | Aus: Promise<void> (correction/cashout in stack_adjustments, Session abschließen)
    return 0;
  }
  document.getElementById("btn-confirm-finish")?.addEventListener("click", handleConfirmFinish);

  const statsDropdownEl = document.getElementById("stats-scope-dropdown");
  const statsTriggerEl = document.getElementById("stats-scope-trigger");
  const statsMenuEl = document.getElementById("stats-scope-menu");
  const statsListEl = document.getElementById("stats-scope-list");
  const statsDoneBtn = document.getElementById("btn-stats-scope-done");
  const statsAllBtn = document.getElementById("btn-stats-scope-all");
  const statsClearBtn = document.getElementById("btn-stats-scope-clear");

  const setStatsDropdownOpen = (open) => {
    if (!statsDropdownEl || !statsMenuEl || !statsTriggerEl) return;
    statsDropdownEl.classList.toggle("open", open);
    statsMenuEl.classList.toggle("hidden", !open);
    statsTriggerEl.setAttribute("aria-expanded", String(open));
  };

  statsTriggerEl?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = statsDropdownEl?.classList.contains("open");
    setStatsDropdownOpen(!isOpen);
  });

  statsDoneBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setStatsDropdownOpen(false);
  });

  statsListEl?.addEventListener("change", (e) => {
    if (e.target.type !== "checkbox") return;
    const checkedIds = Array.from(statsListEl.querySelectorAll('input[type="checkbox"]:checked'))
      .map(cb => cb.value);
    AppState.h2hPair = null;
    renderStatsView(checkedIds);
  });

  statsAllBtn?.addEventListener("click", () => {
    const allIds = getAllSortedSessionsForStats().map(s => s.id);
    AppState.h2hPair = null;
    renderStatsView(allIds);
  });

  statsClearBtn?.addEventListener("click", () => {
    AppState.h2hPair = null;
    renderStatsView([]);
  });

  document.addEventListener("click", (e) => {
    if (statsDropdownEl && !statsDropdownEl.contains(e.target)) {
      setStatsDropdownOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (document.getElementById("view-table")?.classList.contains("hidden")) return;

    const anyModalOpen = Array.from(document.querySelectorAll(".modal-backdrop"))
      .some(m => !m.classList.contains("hidden"));
    if (anyModalOpen) return;

    const key = e.key.toLowerCase();

    if ((e.ctrlKey || e.metaKey) && e.shiftKey && key === "z") {
      e.preventDefault();
      if (isViewTableActive() && isUndoLastHandMode()) {
        undoLastCompletedHand();
      }
      return;
    }

    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && key === "z") {
      e.preventDefault();
      if (isViewTableActive() && isUndoLastHandMode()) {
        return;
      }
      document.getElementById("btn-undo-last")?.click();
      return;
    }

    if (e.code === "Space" || e.key === " ") {
      e.preventDefault();
      if (!AppState.liveEngine) {
        triggerDealHand();
      }
      return;
    }

    if (!AppState.liveEngine || AppState.liveEngine.street === "showdown") return;

    if (AppState.liveEngine.mode === "stud") {
      if (e.key === "Tab") {
        e.preventDefault();
        if (!AppState.liveEngine.hasActionsOnCurrentStreet()) {
          const eligible = AppState.liveEngine.players.filter(p => !p.folded && !p.allIn);
          if (eligible.length > 0) {
            const curIdx = eligible.findIndex(p => p.seat === AppState.liveEngine.bringInSeat);
            const nextPlayer = eligible[(curIdx + 1) % eligible.length];
            if (nextPlayer) setStudBringInSeat(nextPlayer.seat);
          }
        }
        return;
      }
      if (/^[1-9]$/.test(e.key) && !AppState.liveEngine.hasActionsOnCurrentStreet()) {
        const targetPlayer = AppState.liveEngine.players[Number(e.key) - 1];
        if (targetPlayer && !targetPlayer.folded && !targetPlayer.allIn) {
          setStudBringInSeat(targetPlayer.seat);
        }
        return;
      }
      if (key === "f") document.getElementById("btn-act-stud-fold")?.click();
      if (key === "c") document.getElementById("btn-act-stud-call")?.click();
      if (key === "r" && studRaiseBtn && !studRaiseBtn.disabled) {
        e.preventDefault();
        if (!e.repeat) {
          startStudRaiseHold("key");
        }
      }
      return;
    }

    if (key === "f") document.getElementById("btn-act-fold")?.click();
    if (key === "c") document.getElementById("btn-act-call")?.click();
    if (key === "r" && raiseBtn && !raiseBtn.disabled) {
      e.preventDefault();
      if (!e.repeat) {
        commitRaiseInputValue();
        startRaiseHold("key");
      }
    }
  });

  document.addEventListener("keyup", (e) => {
    if (e.key.toLowerCase() === "r") {
      if (studHoldSource === "key") {
        e.preventDefault();
        releaseStudRaiseHold("key");
      } else if (holdSource === "key") {
        e.preventDefault();
        releaseRaiseHold("key");
      }
    }
  });
}

bindEvents();

// Boot
(async function boot() {
  // Ein: - | Aus: Promise<void> (DB öffnen, Preferences/Variante/Spieler/Sessions laden, UI starten)
  return 0;
})();

async function clearSessionsMemory({ keepActive = false, clearPlayers = false } = {}) {
  // Ein: { keepActive, clearPlayers } | Aus: Promise<void> (DELETE sessions/players in DB + UI-Reset)
  return 0;
}

function syncBackupStatusDot() {
  if (!AppState) {
    console.error("AppState is not initialized");
    return;
  }
  const dot = document.getElementById("backup-status-dot");
  const label = document.getElementById("last-export-label");
  if (!dot || !label) return;
  if (!AppState.lastExportAt) {
    label.textContent = "Noch nie";
    dot.classList.remove("is-ok");
  } else {
    const lastExportDate = new Date(AppState.lastExportAt);
    label.textContent = lastExportDate.toLocaleString("de-DE", {
      dateStyle: "short",
      timeStyle: "short"
    });
    const daysSince = (Date.now() - AppState.lastExportAt) / (1000 * 60 * 60 * 24);
    dot.classList.toggle("is-ok", daysSince <= 7);
  }
}

function updateExportScopeUI() {
  const select = document.getElementById("export-session-select");
  const hint = document.getElementById("export-scope-hint");
  const btnLabel = document.getElementById("export-btn-label");
  if (!select) return;

  const isSingle = select.value !== "all";
  if (hint) {
    hint.textContent = isSingle
      ? "Exportiert nur die gewählte Session inkl. beteiligter Spieler (setzt das 7-Tage-Backup nicht zurück)."
      : "Exportiert alle gespeicherten Sessions und Spieler.";
  }
  if (btnLabel) {
    btnLabel.textContent = isSingle ? "Session exportieren" : "JSON-Backup herunterladen";
  }
}

function populateExportSessionSelect() {
  // Ein: - | Aus: void (befüllt Export-Dropdown aus sessions inkl. Hand-Anzahl)
  return 0;
}

function buildExportPayload(selectedSessionId = "all") {
  // Ein: selectedSessionId | Aus: { isSingle, sessionTitle, payload } (V4-JSON-Export aus DB)
  return 0;
}
