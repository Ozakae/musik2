/* ============================================================
   🎧 CORAEL MUSIC — Global Player
   ============================================================ */

// --- Elemen DOM Global ---
let player, barTitle, barArtist, barCover, playPauseBtn, loopPlaylistBtn;

// --- Variabel State Global ---
let currentPlaylist = [];
let currentIndex = 0;
let isPlaylistMode = false;
let isLoopPlaylist = false;
let isUnstoppableMode = false;
let loopCardId = null;
let activeBtn = null;
let currentlyPlayingSrc = null; // Melacak URL lagu yang sedang diputar
let isIndexPage = false; // Flag untuk halaman index

// --- Konstanta ---
const STORAGE_KEY = "globalPlayerState";
const SAVE_INTERVAL = 1000;

/* ============================================================
   ▶️ PUTAR LAGU SAAT INI (Core)
   ============================================================ */
function playCurrent() {
    if (!currentPlaylist.length) return;

    const song = currentPlaylist[currentIndex];
    if (!song?.file_url) return console.warn("❌ File tidak ditemukan:", song);

    player.src = song.file_url;
    currentlyPlayingSrc = song.file_url;
    player.play()
        .then(() => {
            updateMusicBar(song);
            syncButtons(currentlyPlayingSrc, false);
        })
        .catch(err => console.error("Gagal memutar lagu:", err));
}

/* ============================================================
   🎵 TOGGLE PLAY DARI CARD (Core)
   ============================================================ */
function togglePlay(id, fromPlaylist = false) {
    const btn = document.getElementById("playBtn" + id);
    if (!btn) return console.error("❌ Tombol tidak ditemukan:", id);

    // Ambil data mentah dari dataset
    const { src: rawSrc, title = "Tidak diketahui", artist = "-", cover } = btn.dataset;
    if (!rawSrc) return alert("File lagu tidak ditemukan!");

    // Buat URL yang di-resolve penuh
    const a = document.createElement('a');
    a.href = rawSrc;
    const resolvedSrc = a.href;
    
    // --- LOGIKA PAUSE/RESUME (Prioritas Utama) ---
    // Cek jika lagu yg diklik SAMA DENGAN yg sedang main
    if (currentlyPlayingSrc === resolvedSrc) {
        if (!player.paused) {
            player.pause();
            btn.textContent = "▶ Play";
        } else {
            player.play();
            btn.textContent = "⏸ Pause";
        }
        syncButtons(resolvedSrc, false);
        return; // Selesai
    }

    // --- JIKA BUKAN DARI HALAMAN INDEX (cth: album.php, playlist.php) ---
    if (!isIndexPage) {
        // Halaman ini selalu memutar sebagai playlist
        // (Pengecekan pause sudah di atas, jadi ini pasti lagu baru)
        playFromPlaylist(id); 
        return; 
    }

    // --- JIKA DARI HALAMAN INDEX (dan ini lagu BARU) ---
    
    // 1. Cek jika mode unstoppable ON
    if (isUnstoppableMode && !fromPlaylist) {
        playFromPlaylist(id); // Mainkan sebagai playlist
        return;
    }

    // 2. Mainkan sebagai single track (jika unstoppable OFF)
    isPlaylistMode = fromPlaylist; // Ini akan false

    // Reset semua tombol play
    document.querySelectorAll("button[id^='playBtn']").forEach(b => {
        b.textContent = "▶ Play";
    });

    activeBtn = btn;

    // Buat single-track playlist
    if (!isPlaylistMode) {
        currentPlaylist = [{ file_url: resolvedSrc, title, artist, cover }];
        currentIndex = 0;
        isPlaylistMode = true; // Set true agar event 'ended' bisa cek loop
    }

    // Muat lagu sekali saja → lalu play
    if (player.src !== resolvedSrc) {
        player.src = resolvedSrc;
    }
    currentlyPlayingSrc = resolvedSrc; 

    player.play()
        .then(() => {
            updateMusicBar({ title, artist, cover });
            btn.textContent = "⏸ Pause";
            syncButtons(resolvedSrc, false);
        })
        .catch(err => console.error("Gagal memutar:", err));
}
/* ============================================================
   🎵 TOGGLE PLAY DARI MUSIC BAR
   ============================================================ */
function globalTogglePlay() {
    if (!currentlyPlayingSrc) return;

    if (player.paused) {
        player.play();
    } else {
        player.pause();
    }
}

/* ============================================================
   🔁 LOOP CARD (LAGU TUNGGAL)
   ============================================================ */
function toggleLoopCard(id) {
    const btn = document.getElementById("loopBtn" + id);
    if (!btn) return;

    if (loopCardId === id) {
        loopCardId = null;
        player.loop = false;
        btn.classList.replace("btn-warning", "btn-outline-warning");
    } else {
        document.querySelectorAll("[id^='loopBtn']").forEach(b => {
            b.classList.replace("btn-warning", "btn-outline-warning");
        });
        loopCardId = id;
        player.loop = true;
        btn.classList.replace("btn-outline-warning", "btn-warning");
    }
}

/* ============================================================
   🔁 LOOP PLAYLIST (GLOBAL)
   ============================================================ */
function toggleLoopPlaylist() {
    isLoopPlaylist = !isLoopPlaylist;
    if (!loopPlaylistBtn) return;

    const currentText = loopPlaylistBtn.textContent;
    const baseText = currentText.includes("Album") ? "🔁 Loop Album" : "🔁 Loop Playlist";

    loopPlaylistBtn.textContent = isLoopPlaylist
        ? `${baseText} ON`
        : `${baseText} OFF`;

    loopPlaylistBtn.classList.toggle("btn-warning", isLoopPlaylist);
    loopPlaylistBtn.classList.toggle("btn-outline-warning", !isLoopPlaylist);
}

/* ============================================================
   ▶️ UNSTOPPABLE PLAY (INDEX)
   ============================================================ */
function updateUnstoppableButton(isOn) {
    const btn = document.getElementById("unstoppableToggleBtn");
    if (!btn) return;

    if (isOn) {
        btn.textContent = "Unstoppable Play ON";
        btn.classList.replace("btn-neon-info", "btn-neon-primary");
    } else {
        btn.textContent = "Unstoppable Play OFF";
        btn.classList.replace("btn-neon-primary", "btn-neon-info");
    }
}

function toggleUnstoppableMode() {
    isUnstoppableMode = !isUnstoppableMode;
    updateUnstoppableButton(isUnstoppableMode);
}

/* ============================================================
   🎶 PUTAR DARI PLAYLIST (Core)
   ============================================================ */
function playFromPlaylist(id) {
    const songButtons = [...document.querySelectorAll("button[id^='playBtn']")];

    currentPlaylist = songButtons.map(btn => {
        // Resolve URL saat membuat playlist agar konsisten
        const a = document.createElement('a');
        a.href = btn.dataset.src;
        return {
           file_url: a.href, // Gunakan URL yang sudah di-resolve
           title: btn.dataset.title,
           artist: btn.dataset.artist,
           cover: btn.dataset.cover
        };
    });

    currentIndex = songButtons.findIndex(btn => btn.id === "playBtn" + id);
    if (currentIndex === -1) currentIndex = 0; // Penjaga jika ID tidak ketemu

    player.loop = false;
    loopCardId = null;
    isPlaylistMode = true;

    playCurrent();
}

/* ============================================================
   🎨 FUNGSI UI & SINKRONISASI
   ============================================================ */
function updateMusicBar(song) {
    barTitle.textContent = song.title || "Tidak ada judul";
    barArtist.textContent = song.artist || "-";
    barCover.src = song.cover?.trim()
        ? song.cover
        : "https://via.placeholder.com/50x50?text=🎵";
}

function syncButtons(currentSrc, isEnded) {
    document.querySelectorAll("button[id^='playBtn']").forEach(btn => {
        // Ambil src mentah dan resolve
        const a = document.createElement('a');
        a.href = btn.dataset.src;
        const resolvedBtnSrc = a.href;

        // Bandingkan URL yang sudah di-resolve
        btn.textContent = (resolvedBtnSrc === currentSrc && !isEnded && !player.paused)
            ? "⏸ Pause"
            : "▶ Play";
    });
    
    if (playPauseBtn) {
        playPauseBtn.textContent = player.paused || isEnded ? "▶" : "⏸";
    }
}

/**
 * [PERBAIKAN] Fungsi ini sekarang mencari tombol yang benar
 * dengan mencocokkan URL yang sudah di-resolve, sama seperti syncButtons.
 */
function scrollToActiveSong() {
    if (!currentlyPlayingSrc) return;
    
    const allPlayButtons = document.querySelectorAll("button[id^='playBtn']");
    for (const btn of allPlayButtons) {
        // Resolve URL dari tombol
        const a = document.createElement('a');
        a.href = btn.dataset.src;
        
        if (a.href === currentlyPlayingSrc) {
            btn.scrollIntoView({ behavior: "smooth", block: "center" });
            return; // Ketemu, langsung keluar
        }
    }
}

function showVolumeOverlay(vol) {
    let overlay = document.getElementById("volumeOverlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.id = "volumeOverlay";
        Object.assign(overlay.style, {
            position: "fixed", bottom: "100px", right: "30px", padding: "12px 20px",
            background: "rgba(0,0,0,0.8)", color: "#fff", borderRadius: "12px",
            zIndex: "9999", fontSize: "15px", fontWeight: "600",
            transition: "opacity 0.4s ease, transform 0.3s ease",
            opacity: "0", transform: "translateY(20px)"
        });
        document.body.appendChild(overlay);
    }
    overlay.textContent = `🔊 Volume: ${Math.round(vol * 100)}%`;
    overlay.style.opacity = "1";
    overlay.style.transform = "translateY(0)";
    clearTimeout(overlay.timer);
    overlay.timer = setTimeout(() => {
        overlay.style.opacity = "0";
        overlay.style.transform = "translateY(20px)";
    }, 1200);
}

/* ============================================================
   ⏮ / ⏭ NAVIGASI LAGU
   ============================================================ */
function changeSong(direction) {
    if (!currentPlaylist.length) return;
    let newIndex = currentIndex + direction;

    if (newIndex >= currentPlaylist.length)
        newIndex = isLoopPlaylist ? 0 : currentPlaylist.length - 1;
    if (newIndex < 0)
        newIndex = isLoopPlaylist ? currentPlaylist.length - 1 : 0;

    // Logika untuk berhenti di akhir playlist jika loop nonaktif
    if (!isLoopPlaylist && (newIndex >= currentPlaylist.length || newIndex < 0)) {
        // Jika sudah di akhir dan 'next', atau di awal dan 'prev', jangan lakukan apa-apa
        if (direction === 1 && currentIndex === currentPlaylist.length - 1) return;
        if (direction === -1 && currentIndex === 0) return;
        // Set ke lagu terakhir/pertama jika over-index
        newIndex = Math.max(0, Math.min(newIndex, currentPlaylist.length - 1));
    }

    currentIndex = newIndex;
    playCurrent();
    scrollToActiveSong();
}

/* ============================================================
   🎹 KEYBOARD SHORTCUTS
   ============================================================ */
function handleKeyShortcuts(e) {
    if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
    switch (e.code) {
        case "Space":
            e.preventDefault();
            globalTogglePlay();
            break;
        case "ArrowRight":
            player.currentTime = Math.min(player.currentTime + 5, player.duration || player.currentTime);
            break;
        case "ArrowLeft":
            player.currentTime = Math.max(player.currentTime - 5, 0);
            break;
        case "ArrowUp":
            e.preventDefault();
            player.volume = Math.min(player.volume + 0.1, 1);
            showVolumeOverlay(player.volume);
            break;
        case "ArrowDown":
            e.preventDefault();
            player.volume = Math.max(player.volume - 0.1, 0);
            showVolumeOverlay(player.volume);
            break;
        case "KeyN":
            e.preventDefault();
            changeSong(1);
            break;
        case "KeyP":
            e.preventDefault();
            changeSong(-1);
            break;
        case "Escape":
            e.preventDefault();
            document.querySelector('.btn-back')?.click();
            break;
    }
}

/* ============================================================
   💾 SIMPAN DAN PULIHKAN STATE PLAYER
   ============================================================ */
function savePlayerState() {
    if (!currentlyPlayingSrc) return;
    const song = currentPlaylist[currentIndex] || {};
    const state = {
        src: currentlyPlayingSrc,
        currentTime: player.currentTime,
        volume: player.volume,
        isPlaying: !player.paused,
        song,
        playlist: currentPlaylist,
        index: currentIndex,
        isPlaylistMode,
        isLoopPlaylist,
        isUnstoppableMode,
        loopCardId
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function restorePlayerState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    try {
        const state = JSON.parse(saved);
        if (!state.src) return;

        currentPlaylist = state.playlist || [];
        isPlaylistMode = state.isPlaylistMode || false;
        isUnstoppableMode = state.isUnstoppableMode || false;
        isLoopPlaylist = state.isLoopPlaylist || false;
        currentIndex = state.index || 0;
        loopCardId = state.loopCardId || null;

        updateUnstoppableButton(isUnstoppableMode);
        if (loopPlaylistBtn) {
            const currentText = loopPlaylistBtn.textContent; 
            const baseText = currentText.includes("Album") ? "🔁 Loop Album" : "🔁 Loop Playlist";

            loopPlaylistBtn.textContent = isLoopPlaylist ? `${baseText} ON` : `${baseText} OFF`;
            loopPlaylistBtn.classList.toggle("btn-warning", isLoopPlaylist);
            loopPlaylistBtn.classList.toggle("btn-outline-warning", !isLoopPlaylist);
        }

        player.src = state.src;
        currentlyPlayingSrc = state.src;
        player.currentTime = state.currentTime || 0;
        player.volume = state.volume || 1;
        updateMusicBar(state.song);
        if (loopCardId) player.loop = true;

        player.addEventListener("loadedmetadata", () => {
           player.currentTime = state.currentTime || 0;
           if (state.isPlaying) player.play().catch(() => {});
           if (currentlyPlayingSrc) syncButtons(currentlyPlayingSrc, false);
        },  
    { once: true });
    } catch (e) {
        console.error("Gagal memulihkan player:", e);
    }
}

/* ============================================================
   🚀 INISIALISASI APLIKASI
   ============================================================ */
function initApp() {
    // 1. Ambil semua elemen DOM
    player = document.getElementById("globalPlayer");
    barTitle = document.getElementById("bar-title");
    barArtist = document.getElementById("bar-artist");
    barCover = document.getElementById("bar-cover");
    playPauseBtn = document.getElementById("playPauseBtn");
    loopPlaylistBtn = document.getElementById("loopToggleBtn");
    isIndexPage = document.getElementById("unstoppableToggleBtn") !== null;

    // Penjaga jika elemen penting tidak ketemu
    if (!player || !barCover || !barTitle || !barArtist) {
        console.error("❌ Elemen music bar tidak ditemukan! Cek ID di HTML.");
        return; // Hentikan inisialisasi
    }

    // 2. Listener untuk player
    player.addEventListener("ended", () => {
        if (player.loop) return; // Abaikan jika loop lagu tunggal aktif

        if (isPlaylistMode && currentPlaylist.length > 0) {
            
            // Prioritas 1: Mode Unstoppable
            if (isUnstoppableMode && isIndexPage) {
                currentIndex = (currentIndex + 1) % currentPlaylist.length;
                playCurrent();
                scrollToActiveSong();
                return;
            }

            // Prioritas 2: Mode Loop Playlist
            if (isLoopPlaylist) {
                currentIndex = (currentIndex + 1) % currentPlaylist.length;
                playCurrent();
                scrollToActiveSong();   
                return;
            }

            // Prioritas 3: Mode Playlist Normal (berhenti di akhir)
            if (currentIndex < currentPlaylist.length - 1) {
                changeSong(1); // Pindah ke lagu berikutnya
            } else {
                // Sudah di akhir playlist, nonaktifkan tombol
                syncButtons("", true); 
                currentlyPlayingSrc = null;
            }
        } else {
            // Mode lagu tunggal (bukan playlist) dan lagu selesai
            syncButtons("", true);
            currentlyPlayingSrc = null;
        }
    });

    player.addEventListener("play", () => {
        if (currentlyPlayingSrc) syncButtons(currentlyPlayingSrc, false);
    });

    player.addEventListener("pause", () => {
        if (currentlyPlayingSrc) syncButtons(currentlyPlayingSrc, false);
    });

    // 3. Listener untuk tombol-tombol global
    playPauseBtn?.addEventListener("click", (globalTogglePlay));
    loopPlaylistBtn?.addEventListener("click", toggleLoopPlaylist);
    document.getElementById("unstoppableToggleBtn")?.addEventListener("click", toggleUnstoppableMode);
    document.getElementById("nextBtn")?.addEventListener("click", () => changeSong(1));
    document.getElementById("prevBtn")?.addEventListener("click", () => changeSong(-1));

    // 4. Listener untuk keyboard
    document.addEventListener("keydown", handleKeyShortcuts);

    // 5. Listener untuk form input (opsional, jika ada di halaman)
    const fileInput = document.getElementById("file_url");
    const coverInput = document.getElementById("cover_img_url");
    fileInput?.addEventListener("change", function() {
        const fileName = this.files[0]?.name || "Belum ada file";
        this.nextElementSibling.textContent = fileName;
    });
    coverInput?.addEventListener("change", function() {
        const fileName = this.files[0]?.name || "Belum ada cover";
        this.nextElementSibling.textContent = fileName;
    });

    // 6. Pulihkan state player terakhir
    restorePlayerState();

    // 7. Pasang interval & event 'unload' untuk simpan state
    setInterval(savePlayerState, SAVE_INTERVAL);
    window.addEventListener("beforeunload", savePlayerState);
    window.addEventListener("visibilitychange", () => {
        if (document.hidden) savePlayerState();
    });
}

// --- Mulai Aplikasi ---
document.addEventListener("DOMContentLoaded", initApp);