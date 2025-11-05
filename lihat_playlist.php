<?php
include "connection.php";
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$playlist_id = intval($_GET['id']);
$user_id = $_SESSION['user_id'];

// Ambil info playlist
$playlist = mysqli_fetch_assoc(mysqli_query($conn, "
    SELECT * FROM playlists WHERE id = $playlist_id AND user_id = $user_id
"));
if (!$playlist) {
    die("Playlist tidak ditemukan.");
}

// Ambil semua lagu di playlist
$songs = mysqli_query($conn, "
    SELECT s.* 
    FROM playlist_songs ps
    JOIN songs s ON ps.song_id = s.id
    WHERE ps.playlist_id = $playlist_id
    ORDER BY ps.added_at DESC
");
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title><?= htmlspecialchars($playlist['name']) ?></title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>

<body>
    <div class="container mt-4 mb-5">
        <h3>🎵 Playlist: <?= htmlspecialchars($playlist['name']) ?></h3>
        <p class="text-muted"><?= htmlspecialchars($playlist['description'] ?? 'Tidak ada deskripsi.') ?></p>

        <div class="mb-3">
            <a href="playlist.php" class="btn btn-secondary">← Kembali</a>
        </div>

        <table class="table table-dark table-striped align-middle text-center">
            <thead>
                <tr>
                    <th>#</th>
                    <th>Judul Lagu</th>
                    <th>Audio</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
                <?php if (mysqli_num_rows($songs) > 0): $no=1; ?>
                <?php while ($s = mysqli_fetch_assoc($songs)): ?>
                <tr>
                    <td><?= $no++ ?></td>
                    <td>
                        <strong><?= htmlspecialchars($s['title']) ?></strong><br>
                        <small class="text-muted"><?= htmlspecialchars($s['artist'] ?? 'Tidak diketahui') ?></small>
                    </td>
                    <td>
                        <button id="playBtn<?= $s['id'] ?>" class="btn btn-light btn-sm play-btn"
                            onclick="togglePlay(<?= $s['id'] ?>)"
                            data-src="<?= htmlspecialchars($s['file_url']) ?>"
                            data-title="<?= htmlspecialchars($s['title']) ?>"
                            data-artist="<?= htmlspecialchars($s['artist'] ?? 'Tidak diketahui') ?>"
                            data-cover="<?= htmlspecialchars($s['cover'] ?? 'https://via.placeholder.com/300x300?text=Lagu') ?>">
                            ▶ Play
                        </button>
                    </td>
                    <td>
                        <a href="hapus_lagu_playlist.php?playlist_id=<?= $playlist_id ?>&song_id=<?= $s['id'] ?>"
                            class="btn btn-danger btn-sm"
                            onclick="return confirm('Hapus lagu ini dari playlist?');">Hapus</a>
                    </td>
                </tr>
                <?php endwhile; ?>
                <?php else: ?>
                <tr>
                    <td colspan="4"><em>Belum ada lagu di playlist ini.</em></td>
                </tr>
                <?php endif; ?>
            </tbody>
        </table>
    </div>

    <!-- 🎵 Global Music Bar -->
    <div id="music-bar"
        class="fixed-bottom bg-secondary text-light p-3 shadow-lg d-flex align-items-center justify-content-between">
        <div class="d-flex align-items-center">
            <img id="bar-cover" src="https://via.placeholder.com/50x50" class="rounded me-3" width="50" height="50">
            <div>
                <strong id="bar-title">Tidak ada lagu</strong><br>
                <small id="bar-artist">—</small>
            </div>
        </div>
        <audio id="globalPlayer" controls style="width: 90%; margin-top: 10px;">
            <source src="" type="audio/mpeg">
            Browser kamu tidak mendukung pemutar audio.
        </audio>
        <div class="d-flex align-items-center gap-3">
            <button id="prevBtn" class="btn btn-neon-action btn-sm">⏮</button>
            <button id="playPauseBtn" class="btn btn-light btn-sm">▶</button>
            <button id="nextBtn" class="btn btn-neon-action btn-sm">⏭</button>
            <button id="loopToggleBtn" class="btn btn-neon-warning btn-sm" onclick="toggleLoopPlaylist()">🔁 Loop
                Playlist OFF</button>
        </div>
    </div>

    <script src="script.js"></script>
    <script>
    document.addEventListener("DOMContentLoaded", function() {
        const playlistSongs = [
            <?php
        mysqli_data_seek($songs, 0);
        while ($s = mysqli_fetch_assoc($songs)): ?> {
                file_url: "<?= addslashes($s['file_url']) ?>",
                title: "<?= addslashes($s['title']) ?>",
                artist: "<?= addslashes($s['artist'] ?? '-') ?>",
                cover: "<?= addslashes($s['cover_img_url'] ?? 'https://via.placeholder.com/150x150?text=Lagu') ?>"
            },
            <?php endwhile; ?>
        ];
        initPlaylist(playlistSongs);
    });
    </script>
</body>

</html>