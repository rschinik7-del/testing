/*
  Song pool for "Guess the Song".

  Each level has its own pool of candidate songs (level 1 = easiest/most
  recognizable, level 5 = hardest/most obscure or least intuitive title).
  Every day, one song is deterministically picked from each level's pool
  based on the date (America/New_York), so everyone playing on the same
  day gets the same 5 songs, and the set changes at midnight ET.

  HOW TO FILL THIS IN:
  For each song, set `spotifyId` to the track ID from its Spotify share
  link, e.g. for https://open.spotify.com/track/2dpaYNEQHiRqRDFvyMu80U
  the id is "2dpaYNEQHiRqRDFvyMu80U". Open the track in Spotify, hit
  Share > Copy Song Link, and grab the id from the URL.
*/

const SONG_POOL = {
  1: [
    { title: "I Gotta Feeling", artist: "The Black Eyed Peas", spotifyId: "" },
    { title: "Uptown Funk", artist: "Mark Ronson ft. Bruno Mars", spotifyId: "" },
    { title: "Shake It Off", artist: "Taylor Swift", spotifyId: "" },
  ],
  2: [
    { title: "Mr. Brightside", artist: "The Killers", spotifyId: "" },
    { title: "Levitating", artist: "Dua Lipa", spotifyId: "" },
    { title: "Take On Me", artist: "a-ha", spotifyId: "" },
  ],
  3: [
    { title: "Such Great Heights", artist: "The Postal Service", spotifyId: "" },
    { title: "Electric Feel", artist: "MGMT", spotifyId: "" },
    { title: "Time to Pretend", artist: "MGMT", spotifyId: "" },
  ],
  4: [
    { title: "Two Weeks", artist: "Grizzly Bear", spotifyId: "" },
    { title: "Northern Wind", artist: "City and Colour", spotifyId: "" },
    { title: "Holocene", artist: "Bon Iver", spotifyId: "" },
  ],
  5: [
    { title: "Bombtrack", artist: "Rage Against the Machine", spotifyId: "" },
    { title: "Visions of Gideon", artist: "Sufjan Stevens", spotifyId: "" },
    { title: "Helplessness Blues", artist: "Fleet Foxes", spotifyId: "" },
  ],
};

// Returns YYYY-MM-DD for "today" in America/New_York, used as the
// daily seed so the puzzle flips at midnight ET for everyone.
function getEasternDateString() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const map = {};
  for (const p of parts) map[p.type] = p.value;
  return `${map.year}-${map.month}-${map.day}`;
}

function hashString(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

// Deterministically picks today's 5 songs (one per level).
function getDailyPuzzle() {
  const dateStr = getEasternDateString();
  const songs = [];
  for (let level = 1; level <= 5; level++) {
    const pool = SONG_POOL[level];
    const idx = hashString(dateStr + "-L" + level) % pool.length;
    songs.push({ level, ...pool[idx] });
  }
  return { date: dateStr, songs };
}
