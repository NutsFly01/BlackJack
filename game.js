// ===== BlackJack + boutique de fonds d'écran =====

const START_TOKENS = 500;
const REFILL_TOKENS = 100; // petit bonus si on n'a plus de quoi miser
const MIN_BET = 10;         // plus petit jeton
const SAVE_KEY = "blackjack-save-v1";

// Fonds d'écran disponibles à l'achat
const WALLPAPERS = [
  { id: "tapis", name: "Tapis vert", price: 0,
    css: "radial-gradient(circle at center, #1f7a3f, #0b3d1e)" },
  { id: "nuit", name: "Nuit bleue", price: 150,
    css: "radial-gradient(circle at 30% 20%, #2b4c9c, #0a1030 70%)" },
  { id: "sunset", name: "Coucher de soleil", price: 300,
    css: "linear-gradient(160deg, #ff7e5f, #feb47b 40%, #6a3093)" },
  { id: "ocean", name: "Océan", price: 500,
    css: "linear-gradient(180deg, #00c6ff, #0072ff 50%, #001f54)" },
  { id: "neon", name: "Néon", price: 800,
    css: "linear-gradient(135deg, #f400ff 0%, #12001f 45%, #12001f 55%, #00f0ff 100%)" },
  { id: "aurore", name: "Aurore boréale", price: 1200,
    css: "linear-gradient(200deg, #0f2027, #203a43 30%, #2c7744 60%, #7af5c0 85%, #0f2027)" },
  { id: "lave", name: "Lave", price: 1800,
    css: "radial-gradient(circle at 50% 110%, #ffdd00, #ff3d00 30%, #5a0000 65%, #120000)" },
  { id: "or", name: "Or royal", price: 2500,
    css: "linear-gradient(135deg, #3a2a00, #bf953f 25%, #fcf6ba 45%, #b38728 65%, #3a2a00)" },
  { id: "galaxie", name: "Galaxie", price: 4000,
    css: "radial-gradient(ellipse at 20% 30%, rgba(255,0,200,.55), transparent 45%), radial-gradient(ellipse at 80% 70%, rgba(0,180,255,.55), transparent 45%), radial-gradient(circle at 50% 50%, #1a0b3d, #000 80%)" },
];

// ----- Sauvegarde -----
let save = loadSave();

function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (data && typeof data.tokens === "number") return { decks: 6, showCount: false, ...data };
  } catch (e) { /* sauvegarde invalide */ }
  return { tokens: START_TOKENS, owned: ["tapis"], active: "tapis", decks: 6, showCount: false };
}
// Si on ne peut plus miser, on complète jusqu'à REFILL_TOKENS. Renvoie le bonus donné.
function refillIfBroke() {
  if (save.tokens >= MIN_BET) return 0;
  const bonus = REFILL_TOKENS - save.tokens;
  save.tokens = REFILL_TOKENS;
  persist();
  return bonus;
}

function persist() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

// ----- Cartes -----
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const DECK_OPTIONS = [1, 2, 4, 6, 8];
const PENETRATION = 0.75; // la carte de coupe est placée à 75 % du sabot, comme au casino

// Le sabot : plusieurs paquets mélangés ensemble
let shoe = [];
let shoeSize = 0;
let cutCard = 0;       // nombre de cartes restantes auquel on remélange
let discards = 0;      // cartes dans la défausse
let runningCount = 0;  // compte Hi-Lo des cartes vues
let reshuffleNext = false;

function newShoe() {
  const decks = save.decks;
  shoe = [];
  for (let d = 0; d < decks; d++)
    for (const s of SUITS)
      for (const r of RANKS) shoe.push({ rank: r, suit: s });
  // mélange de Fisher-Yates
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  shoeSize = shoe.length;
  cutCard = Math.round(shoeSize * (1 - PENETRATION));
  runningCount = 0;
  reshuffleNext = false;
  // comme au casino, la première carte est brûlée (face cachée, non comptée)
  shoe.pop();
  discards = 1;
}

// Valeur Hi-Lo : 2-6 = +1, 7-9 = 0, 10/J/Q/K/A = -1
function hiLo(card) {
  if (["2", "3", "4", "5", "6"].includes(card.rank)) return 1;
  if (["7", "8", "9"].includes(card.rank)) return 0;
  return -1;
}
function seeCard(card) { runningCount += hiLo(card); }

function draw(faceUp = true) {
  if (shoe.length === 0) newShoe(); // sécurité, n'arrive pas avec la carte de coupe
  const card = shoe.pop();
  if (shoe.length <= cutCard) reshuffleNext = true; // carte de coupe sortie
  if (faceUp) seeCard(card);
  return card;
}

const decksLeft = () => shoe.length / 52;
const trueCount = () => runningCount / Math.max(decksLeft(), 0.5);
function handValue(hand) {
  let total = 0, aces = 0;
  for (const c of hand) {
    if (c.rank === "A") { total += 11; aces++; }
    else if (["J", "Q", "K"].includes(c.rank)) total += 10;
    else total += Number(c.rank);
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}
const isBlackjack = (hand) => hand.length === 2 && handValue(hand) === 21;

// ----- État de la partie -----
let bet = 0;
let player = [];
let dealer = [];
let inRound = false;
let holeSeen = false;

function revealHole() {
  if (!holeSeen && dealer.length > 1) { seeCard(dealer[1]); holeSeen = true; }
}

const $ = (id) => document.getElementById(id);
const el = {
  tokens: $("tokens"), bet: $("bet"), message: $("message"),
  dealerHand: $("dealerHand"), playerHand: $("playerHand"),
  dealerScore: $("dealerScore"), playerScore: $("playerScore"),
  betControls: $("betControls"), playControls: $("playControls"), endControls: $("endControls"),
  dealBtn: $("dealBtn"), doubleBtn: $("doubleBtn"),
  shoeCards: $("shoeCards"), shoeDecks: $("shoeDecks"), discards: $("discards"),
  shoeFill: $("shoeFill"), cutMark: $("cutMark"), deckSelect: $("deckSelect"),
  runningCount: $("runningCount"), trueCount: $("trueCount"),
  countValues: $("countValues"), countToggle: $("countToggle"),
};

// ----- Affichage -----
function cardEl(card, hidden = false) {
  const div = document.createElement("div");
  if (hidden) { div.className = "card back"; return div; }
  const red = card.suit === "♥" || card.suit === "♦";
  div.className = "card" + (red ? " red" : "");
  div.innerHTML = `<div>${card.rank}${card.suit}</div><div class="center">${card.suit}</div><div class="bottom">${card.rank}${card.suit}</div>`;
  return div;
}

function render(revealDealer = !inRound) {
  el.tokens.textContent = save.tokens;
  el.bet.textContent = bet;

  el.playerHand.replaceChildren(...player.map((c) => cardEl(c)));
  el.dealerHand.replaceChildren(...dealer.map((c, i) => cardEl(c, i === 1 && !revealDealer)));

  el.playerScore.textContent = player.length ? handValue(player) : "";
  el.dealerScore.textContent = dealer.length
    ? (revealDealer ? handValue(dealer) : handValue([dealer[0]]))
    : "";

  renderShoe();

  document.querySelectorAll(".chip").forEach((b) => {
    b.disabled = bet + Number(b.dataset.chip) > save.tokens;
  });
  el.dealBtn.disabled = bet === 0;
  el.doubleBtn.disabled = !(player.length === 2 && save.tokens >= bet);
}

function renderShoe() {
  el.shoeCards.textContent = shoe.length;
  el.shoeDecks.textContent = decksLeft().toFixed(1);
  el.discards.textContent = discards;
  el.shoeFill.style.width = (shoe.length / shoeSize) * 100 + "%";
  el.cutMark.style.left = (cutCard / shoeSize) * 100 + "%";
  el.deckSelect.value = save.decks;
  el.deckSelect.disabled = inRound || player.length > 0;

  const fmt = (n) => (n > 0 ? "+" : "") + n;
  el.runningCount.textContent = fmt(runningCount);
  el.trueCount.textContent = fmt(Math.round(trueCount() * 10) / 10);
  el.countValues.classList.toggle("hidden", !save.showCount);
  el.countToggle.textContent = save.showCount ? "🙈 Cacher le compte" : "👁 Vérifier mon compte";
}

function setMessage(text, kind = "") {
  el.message.textContent = text;
  el.message.className = "message " + kind;
}

function showControls(which) {
  el.betControls.classList.toggle("hidden", which !== "bet");
  el.playControls.classList.toggle("hidden", which !== "play");
  el.endControls.classList.toggle("hidden", which !== "end");
}

// ----- Déroulement -----
function addChip(value) {
  if (bet + value <= save.tokens) { bet += value; render(); }
}

function deal() {
  if (bet === 0 || bet > save.tokens) return;
  save.tokens -= bet; // la mise est retirée immédiatement
  persist();
  player = [draw(), draw()];
  dealer = [draw(), draw(false)]; // la 2e carte du croupier est face cachée
  holeSeen = false;
  inRound = true;
  setMessage("Tirer ou rester ?");
  showControls("play");
  render();

  if (isBlackjack(player) || isBlackjack(dealer)) finish();
}

function hit() {
  player.push(draw());
  render();
  if (handValue(player) > 21) finish();
  else if (handValue(player) === 21) stand();
}

function stand() {
  revealHole();
  while (handValue(dealer) < 17) dealer.push(draw());
  finish();
}

function doubleDown() {
  if (save.tokens < bet) return;
  save.tokens -= bet;
  bet *= 2;
  persist();
  player.push(draw());
  render();
  if (handValue(player) > 21) finish();
  else stand();
}

function finish() {
  revealHole();
  inRound = false;
  const p = handValue(player);
  const d = handValue(dealer);
  let payout = 0;

  if (isBlackjack(player) && !isBlackjack(dealer)) {
    payout = bet + Math.floor(bet * 1.5);
    setMessage(`BlackJack ! +${payout - bet} 🪙`, "win");
  } else if (isBlackjack(dealer) && !isBlackjack(player)) {
    setMessage("Le croupier a un BlackJack…", "lose");
  } else if (p > 21) {
    setMessage(`Tu dépasses 21. -${bet} 🪙`, "lose");
  } else if (d > 21) {
    payout = bet * 2;
    setMessage(`Le croupier saute ! +${bet} 🪙`, "win");
  } else if (p > d) {
    payout = bet * 2;
    setMessage(`Gagné ! +${bet} 🪙`, "win");
  } else if (p < d) {
    setMessage(`Perdu. -${bet} 🪙`, "lose");
  } else {
    payout = bet;
    setMessage("Égalité, mise rendue.", "push");
  }

  save.tokens += payout;
  const bonus = refillIfBroke();
  if (bonus) el.message.textContent += ` — Plus de jetons ! Bonus de ${bonus} 🪙 offert.`;
  persist();
  showControls("end");
  render(true);
}

function newHand() {
  discards += player.length + dealer.length; // les cartes jouées vont à la défausse
  player = [];
  dealer = [];
  if (reshuffleNext) {
    newShoe();
    setMessage("✂️ Carte de coupe atteinte : le sabot est remélangé (compte remis à 0).");
    showControls("bet");
    render();
    return;
  }
  // garde la mise précédente (divisée par 2 si on avait doublé) si possible
  bet = Math.min(bet, save.tokens);
  setMessage("Place ta mise pour commencer !");
  showControls("bet");
  render();
}

// ----- Boutique -----
function applyWallpaper() {
  const wp = WALLPAPERS.find((w) => w.id === save.active) || WALLPAPERS[0];
  document.body.style.setProperty("--wallpaper", wp.css);
}

function renderShop() {
  const grid = $("shopGrid");
  grid.replaceChildren();
  for (const wp of WALLPAPERS) {
    const owned = save.owned.includes(wp.id);
    const active = save.active === wp.id;
    const card = document.createElement("div");
    card.className = "wp" + (active ? " active" : "");

    const preview = document.createElement("div");
    preview.className = "preview";
    preview.style.background = wp.css;

    const info = document.createElement("div");
    info.className = "info";
    const name = document.createElement("div");
    name.className = "name";
    name.textContent = wp.name;

    const btn = document.createElement("button");
    btn.className = "btn" + (owned ? " secondary" : "");
    if (active) {
      btn.textContent = "✔ Équipé";
      btn.disabled = true;
    } else if (owned) {
      btn.textContent = "Équiper";
      btn.onclick = () => { save.active = wp.id; persist(); applyWallpaper(); renderShop(); };
    } else {
      btn.textContent = `Acheter – ${wp.price} 🪙`;
      btn.disabled = save.tokens < wp.price || inRound;
      btn.onclick = () => buy(wp);
    }

    info.append(name, btn);
    card.append(preview, info);
    grid.append(card);
  }
}

function buy(wp) {
  if (save.tokens < wp.price || save.owned.includes(wp.id) || inRound) return;
  save.tokens -= wp.price;
  save.owned.push(wp.id);
  save.active = wp.id;
  persist();
  const bonus = refillIfBroke();
  if (bonus) setMessage(`${wp.name} acheté ! Bonus de ${bonus} 🪙 offert pour continuer à jouer.`, "win");
  bet = Math.min(bet, save.tokens);
  applyWallpaper();
  renderShop();
  render();
}

// ----- Événements -----
document.querySelectorAll(".chip").forEach((b) =>
  b.addEventListener("click", () => addChip(Number(b.dataset.chip))));
$("clearBet").onclick = () => { bet = 0; render(); };
el.dealBtn.onclick = deal;
$("hitBtn").onclick = hit;
$("standBtn").onclick = stand;
el.doubleBtn.onclick = doubleDown;
$("againBtn").onclick = newHand;
el.deckSelect.innerHTML = DECK_OPTIONS.map((n) => `<option value="${n}">${n} paquet${n > 1 ? "s" : ""}</option>`).join("");
el.deckSelect.onchange = () => {
  save.decks = Number(el.deckSelect.value);
  persist();
  newShoe();
  setMessage(`Nouveau sabot de ${save.decks} paquet${save.decks > 1 ? "s" : ""} mélangé.`);
  render();
};
el.countToggle.onclick = () => { save.showCount = !save.showCount; persist(); render(); };
$("shopBtn").onclick = () => { renderShop(); $("shopModal").classList.remove("hidden"); };
$("closeShop").onclick = () => $("shopModal").classList.add("hidden");
$("shopModal").onclick = (e) => { if (e.target.id === "shopModal") $("shopModal").classList.add("hidden"); };

// ----- Démarrage -----
newShoe();
const startBonus = refillIfBroke();
if (startBonus) setMessage(`Plus de jetons ! Bonus de ${startBonus} 🪙 offert.`, "win");
applyWallpaper();
render();
