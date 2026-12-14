// ===== BlackJack + boutique de fonds d'écran =====

const START_TOKENS = 500;
const REFILL_TOKENS = 100; // petit bonus si on n'a plus rien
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
    if (data && typeof data.tokens === "number") return data;
  } catch (e) { /* sauvegarde invalide */ }
  return { tokens: START_TOKENS, owned: ["tapis"], active: "tapis" };
}
function persist() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(save));
}

// ----- Cartes -----
const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
let shoe = [];

function newShoe(decks = 4) {
  shoe = [];
  for (let d = 0; d < decks; d++)
    for (const s of SUITS)
      for (const r of RANKS) shoe.push({ rank: r, suit: s });
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
}
function draw() {
  if (shoe.length < 20) newShoe();
  return shoe.pop();
}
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

const $ = (id) => document.getElementById(id);
const el = {
  tokens: $("tokens"), bet: $("bet"), message: $("message"),
  dealerHand: $("dealerHand"), playerHand: $("playerHand"),
  dealerScore: $("dealerScore"), playerScore: $("playerScore"),
  betControls: $("betControls"), playControls: $("playControls"), endControls: $("endControls"),
  dealBtn: $("dealBtn"), doubleBtn: $("doubleBtn"),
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

  document.querySelectorAll(".chip").forEach((b) => {
    b.disabled = bet + Number(b.dataset.chip) > save.tokens;
  });
  el.dealBtn.disabled = bet === 0;
  el.doubleBtn.disabled = !(player.length === 2 && save.tokens >= bet);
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
  dealer = [draw(), draw()];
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
  if (save.tokens <= 0) {
    save.tokens = REFILL_TOKENS;
    el.message.textContent += ` — Plus de jetons ! Bonus de ${REFILL_TOKENS} 🪙 offert.`;
  }
  persist();
  showControls("end");
  render(true);
}

function newHand() {
  player = [];
  dealer = [];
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
  bet = Math.min(bet, save.tokens);
  persist();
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
$("shopBtn").onclick = () => { renderShop(); $("shopModal").classList.remove("hidden"); };
$("closeShop").onclick = () => $("shopModal").classList.add("hidden");
$("shopModal").onclick = (e) => { if (e.target.id === "shopModal") $("shopModal").classList.add("hidden"); };

// ----- Démarrage -----
newShoe();
applyWallpaper();
render();
