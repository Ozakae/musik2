// =====================
// 🎵 Album Player Script (sinkron & keyboard control)
// =====================
const player = document.getElementById('globalPlayer');
const titleBar = document.getElementById('bar-title');
const artistBar = document.getElementById('bar-artist');
const coverBar = document.getElementById('bar-cover');
const playPauseBtn = document.getElementById('playPauseBtn');
const nextBtn = document.getElementById('nextBtn');
const prevBtn = document.getElementById('prevBtn');
const loopBtn = document.getElementById('loopToggleBtn');

let currentIndex = 0;
let loopActive = false;
let isPlaying = false;

const albumButtons = Array.from(document.querySelectorAll('button[data-src]'));
let playlist = albumButtons.map(btn => ({
    src: btn.dataset.src,
    title: btn.dataset.title,
    artist: btn.dataset.artist,
    cover: btn.dataset.cover
}));

// 🔸 Fungsi Play Lagu
function playSong(index) {
    if (index < 0 || index >= playlist.length) return;
    const song = playlist[index];
    currentIndex = index;
    player.src = song.src;
    titleBar.textContent = song.title;
    artistBar.textContent = song.artist;
    coverBar.src = song.cover || "https://via.placeholder.com/50x50?text=Album";
    player.play();
    isPlaying = true;
    updateButtons();
}

// 🔸 Update tampilan tombol Play/Pause agar sinkron
function updateButtons() {
    playPauseBtn.textContent = isPlaying ? "⏸" : "▶";

    albumButtons.forEach((btn, i) => {
        if (i === currentIndex && isPlaying) {
            btn.textContent = "⏸ Pause";
            btn.classList.add("btn-neon-success");
        } else {
            btn.textContent = "▶ Play";
            btn.classList.remove("btn-neon-success");
        }
    });
}

// 🔸 Event tombol Play di daftar lagu
albumButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => {
        if (currentIndex === index && isPlaying) {
            player.pause();
            isPlaying = false;
        } else {
            playSong(index);
        }
        updateButtons();
    });
});

// 🔸 Tombol global Play/Pause
playPauseBtn.addEventListener('click', () => {
    if (!player.src) return;
    if (player.paused) {
        player.play();
        isPlaying = true;
    } else {
        player.pause();
        isPlaying = false;
    }
    updateButtons();
});

// 🔸 Tombol Next & Prev
if (nextBtn) {
    nextBtn.addEventListener("click", () => {
        if (!currentPlaylist.length) return;
        currentIndex++;
        if (currentIndex >= currentPlaylist.length) {
            currentIndex = isLoopPlaylist ? 0 : currentPlaylist.length - 1;
        }
        playCurrent();
    });
}

if (prevBtn) {
    prevBtn.addEventListener("click", () => {
        if (!currentPlaylist.length) return;
        currentIndex--;
        if (currentIndex < 0) {
            currentIndex = isLoopPlaylist ? currentPlaylist.length - 1 : 0;
        }
        playCurrent();
    });
}

// 🔸 Auto Next setelah lagu selesai
player.addEventListener('ended', () => {
    let next = currentIndex + 1;
    if (next < playlist.length) {
        playSong(next);
    } else if (loopActive) {
        playSong(0);
    } else {
        isPlaying = false;
        updateButtons();
    }
});

// 🔸 Tombol Loop toggle
loopBtn.addEventListener('click', () => {
    loopActive = !loopActive;
    loopBtn.textContent = loopActive ? "🔁 Loop ON" : "🔁 Loop OFF";
    loopBtn.classList.toggle('btn-neon-danger', loopActive);    
    loopBtn.classList.toggle('btn-neon-danger', !loopActive);
});

document.addEventListener('keydown', (e) => {
    // Abaikan jika sedang mengetik di input/textarea
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

    // Gunakan switch statement untuk kode yang lebih rapi
    switch (e.code) {
        case 'Space':
            e.preventDefault(); // Hindari scroll halaman
            if (!player.src) return;

            if (player.paused) {
                player.play();
                isPlaying = true; // Asumsi variabel ini masih relevan
            } else {
                player.pause();
                isPlaying = false; // Asumsi variabel ini masih relevan
            }
            // updateButtons(); // Pastikan fungsi ini ada
            break;

        // --- FUNGSI BARU DITAMBAHKAN DI SINI ---
        case 'ArrowRight':
            e.preventDefault(); // Hindari scroll horizontal
            // Majukan waktu lagu 5 detik, tapi jangan melebihi durasi total
            player.currentTime = Math.min(player.currentTime + 5, player.duration);
            break;
            
        case 'ArrowLeft':
            e.preventDefault(); // Hindari scroll horizontal
            // Mundurkan waktu lagu 5 detik, tapi jangan kurang dari 0
            player.currentTime = Math.max(player.currentTime - 5, 0);
            break;
        // --- AKHIR FUNGSI BARU ---

        case 'KeyN': // Tombol N untuk next lagu
            // Logika next lagu Anda
            let next = currentIndex + 1;
            if (next >= playlist.length) next = loopActive ? 0 : playlist.length - 1;
            playSong(next);
            break;

        case 'KeyP': // Tombol P untuk prev lagu
            // Logika prev lagu Anda
            let prev = currentIndex - 1;
            if (prev < 0) prev = loopActive ? playlist.length - 1 : 0;
            playSong(prev);
            break;

        case 'Escape':
            e.preventDefault(); // Mencegah fungsi default browser
            const backButton = document.querySelector('.btn-back');
            if (backButton) {
                backButton.click(); // Mensimulasikan klik pada tombol kembali
            }
            break;

        case "ArrowUp":
            // Jika tombol atas, tingkatkan volume
            e.preventDefault();
            player.volume = Math.min(player.volume + 0.1, 1);
            showVolumeOverlay(player.volume);
            break;

        case "ArrowDown":
            // Jika tombol bawah, turunkan volume
            e.preventDefault();
            player.volume = Math.max(player.volume - 0.1, 0);
            showVolumeOverlay(player.volume);
            break;
    }
});
// 🔸 Update tombol saat player manual play/pause
player.addEventListener('play', () => { isPlaying = true; updateButtons(); });
player.addEventListener('pause', () => { isPlaying = false; updateButtons(); });
    
// Fungsi untuk memutar lagu selanjutnya atau sebelumnya
function changeSong(direction) {
    if (currentPlaylist.length === 0) return; // Pastikan ada playlist yang dimuat

    // Tentukan index lagu berikutnya atau sebelumnya
    let newIndex = currentIndex + direction;

    // Jika mencapai akhir playlist dan loop tidak aktif, set ke index terakhir
    if (newIndex >= currentPlaylist.length) {
        newIndex = isLoopPlaylist ? 0 : currentPlaylist.length - 1;
    }
    // Jika mencapai awal playlist dan loop tidak aktif, set ke index pertama
    if (newIndex < 0) {
        newIndex = isLoopPlaylist ? currentPlaylist.length - 1 : 0;
    }

    // Perbarui currentIndex dan putar lagu
    currentIndex = newIndex;
    playCurrent();
}

// Event listener untuk tombol Next
document.getElementById('nextBtn').addEventListener('click', () => {
    changeSong(1); // 1 berarti next lagu
});

// Event listener untuk tombol Prev
document.getElementById('prevBtn').addEventListener('click', () => {
    changeSong(-1); // -1 berarti prev lagu
});

// Fungsi untuk memutar lagu saat tombol dipilih
function playCurrent() {
    if (currentPlaylist.length === 0) return;
    const song = currentPlaylist[currentIndex];

    // Pastikan ada file untuk diputar
    if (!song.file_url) return;

    // Atur src dan mulai memutar
    player.src = song.file_url;
    player.play()
        .then(() => {
            updateMusicBar(song); // Update info musik di bar
            syncButtons(song.file_url, false); // Sinkronisasi tombol
        })
        .catch(err => console.error("Gagal memutar lagu:", err));
}
