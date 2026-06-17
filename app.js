/* Guess the Song — app logic (PIN-gate via cookies + daily game flow) */

const COOKIE_NAME = "gts_pin";
const COOKIE_DAYS = 365;

function setCookie(name, value, days) {
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${d.toUTCString()}; path=/; SameSite=Lax`;
}

function getCookie(name) {
  const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

function deleteCookie(name) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

// Simple non-cryptographic hash so the PIN isn't stored in plain text.
function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h.toString(16);
}

const screens = {
  pinSetup: document.getElementById("pin-setup"),
  pinLogin: document.getElementById("pin-login"),
  home: document.getElementById("home"),
  game: document.getElementById("game"),
  end: document.getElementById("end"),
};

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.add("hidden"));
  screens[name].classList.remove("hidden");
}

function normalize(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function isCorrectGuess(guess, title) {
  return normalize(guess) === normalize(title);
}

// ---- Daily progress persistence (per device, per day) ----

function progressKey(dateStr) {
  return `gts_progress_${dateStr}`;
}

function loadProgress(dateStr) {
  const raw = localStorage.getItem(progressKey(dateStr));
  return raw ? JSON.parse(raw) : null;
}

function saveProgress(dateStr, progress) {
  localStorage.setItem(progressKey(dateStr), JSON.stringify(progress));
}

// ---- Init ----

let puzzle = null;
let currentLevelIndex = 0;
let results = []; // "correct" | "wrong" per level

function init() {
  puzzle = getDailyPuzzle();
  const savedPin = getCookie(COOKIE_NAME);
  if (!savedPin) {
    showScreen("pinSetup");
  } else {
    showScreen("pinLogin");
  }
}

document.getElementById("setup-pin-btn").addEventListener("click", () => {
  const pin = document.getElementById("setup-pin").value.trim();
  if (!/^\d{4}$/.test(pin)) {
    alert("Please enter a 4-digit PIN.");
    return;
  }
  setCookie(COOKIE_NAME, simpleHash(pin), COOKIE_DAYS);
  goHome();
});

document.getElementById("login-pin-btn").addEventListener("click", attemptLogin);
document.getElementById("login-pin").addEventListener("keydown", (e) => {
  if (e.key === "Enter") attemptLogin();
});

function attemptLogin() {
  const pin = document.getElementById("login-pin").value.trim();
  const saved = getCookie(COOKIE_NAME);
  if (simpleHash(pin) === saved) {
    document.getElementById("login-error").classList.add("hidden");
    goHome();
  } else {
    document.getElementById("login-error").classList.remove("hidden");
  }
}

document.getElementById("forget-btn").addEventListener("click", () => {
  deleteCookie(COOKIE_NAME);
  showScreen("pinSetup");
});

document.getElementById("logout-btn").addEventListener("click", () => {
  showScreen("pinLogin");
  document.getElementById("login-pin").value = "";
});

document.getElementById("home-btn").addEventListener("click", goHome);

function goHome() {
  showScreen("home");
  const existing = loadProgress(puzzle.date);
  const playBtn = document.getElementById("play-btn");
  const alreadyPlayed = document.getElementById("already-played");

  if (existing && existing.completed) {
    playBtn.classList.add("hidden");
    alreadyPlayed.classList.remove("hidden");
    renderResultGrid(document.getElementById("result-grid"), existing.results);
  } else {
    playBtn.classList.remove("hidden");
    alreadyPlayed.classList.add("hidden");
  }
}

document.getElementById("play-btn").addEventListener("click", startGame);

function startGame() {
  const existing = loadProgress(puzzle.date);
  currentLevelIndex = existing && !existing.completed ? existing.results.length : 0;
  results = existing && !existing.completed ? existing.results.slice() : [];
  showScreen("game");
  renderLevel();
}

function refreshLevelDots() {
  const row = document.getElementById("level-row");
  row.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const dot = document.createElement("div");
    dot.className = "level-dot";
    if (results[i] === "correct") dot.classList.add("correct");
    else if (results[i] === "wrong") dot.classList.add("wrong");
    else if (i === currentLevelIndex) dot.classList.add("current");
    dot.textContent = i + 1;
    row.appendChild(dot);
  }
}

function renderLevel() {
  const song = puzzle.songs[currentLevelIndex];
  document.getElementById("level-title").textContent = `Level ${song.level} of 5`;
  refreshLevelDots();

  const embedWrap = document.getElementById("embed-wrap");
  embedWrap.innerHTML = song.spotifyId
    ? `<iframe src="https://open.spotify.com/embed/track/${song.spotifyId}" width="100%" height="152" frameborder="0" allow="encrypted-media"></iframe>`
    : `<p style="color:#9d9dc7">(No track configured for this song yet — add a Spotify ID in songs.js)</p>`;

  document.getElementById("guess-input").value = "";
  document.getElementById("guess-input").disabled = false;
  document.getElementById("feedback").classList.add("hidden");
  document.getElementById("next-btn").classList.add("hidden");
  document.querySelector("#guess-form button").disabled = false;
}

document.getElementById("guess-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const guessInput = document.getElementById("guess-input");
  const guess = guessInput.value.trim();
  if (!guess) return;

  const song = puzzle.songs[currentLevelIndex];
  const correct = isCorrectGuess(guess, song.title);
  results[currentLevelIndex] = correct ? "correct" : "wrong";

  refreshLevelDots();

  const feedback = document.getElementById("feedback");
  feedback.classList.remove("hidden", "correct", "wrong");
  feedback.classList.add(correct ? "correct" : "wrong");
  feedback.textContent = correct
    ? "Correct!"
    : `Nope — it was "${song.title}" by ${song.artist}.`;

  guessInput.disabled = true;
  document.querySelector("#guess-form button").disabled = true;
  document.getElementById("next-btn").classList.remove("hidden");

  saveProgress(puzzle.date, { completed: false, results });
});

document.getElementById("next-btn").addEventListener("click", () => {
  currentLevelIndex++;
  if (currentLevelIndex >= 5) {
    finishGame();
  } else {
    renderLevel();
  }
});

function finishGame() {
  saveProgress(puzzle.date, { completed: true, results });
  const correctCount = results.filter((r) => r === "correct").length;
  showScreen("end");
  document.getElementById("end-title").textContent =
    correctCount === 5 ? "🏆 Perfect score!" : `You got ${correctCount} / 5`;
  document.getElementById("end-sub").textContent =
    "Come back tomorrow after midnight ET for a new puzzle.";
  renderResultGrid(document.getElementById("result-grid-final"), results);
}

function renderResultGrid(container, resultArr) {
  container.innerHTML = "";
  for (let i = 0; i < 5; i++) {
    const dot = document.createElement("div");
    dot.className = "level-dot " + (resultArr[i] === "correct" ? "correct" : "wrong");
    dot.textContent = i + 1;
    container.appendChild(dot);
  }
}

init();
