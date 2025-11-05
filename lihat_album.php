<?php
include "connection.php";
session_start();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit;
}

$id = $_GET['id'] ?? 0;

// Ambil data album
$album_query = mysqli_query($conn, "
    SELECT a.title, ar.name AS artist_name, a.cover_image_url
    FROM albums a
    JOIN artists ar ON a.artist_id = ar.id
    WHERE a.id = $id
");
$album = mysqli_fetch_assoc($album_query);

if (!$album) {
    die("<h3 class='text-center text-danger mt-5'>Album tidak ditemukan!</h3>");
}

// Ambil lagu di album ini
$song_query = mysqli_query($conn, "
    SELECT s.id, s.title, s.file_url, g.name AS genre_name 
    FROM album_songs als 
    JOIN songs s ON als.song_id = s.id 
    JOIN genres g ON s.genre_id = g.id
    WHERE als.album_id = $id
");
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Lihat Album - <?= htmlspecialchars($album['title']) ?></title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
</head>
<body>

<nav class="navbar navbar-custom mb-4">
    <div class="container">
        <span class="navbar-brand">🎧 Detail Album</span>
        <div>
            <a href="admin.php" class="btn btn-neon-primary btn-sm me-2">⬅ Kembali</a>
            <a href="logout.php" class="btn btn-neon-action btn-sm">Logout</a>
        </div>
    </div>
</nav>

<div class="container text-light">
    <div class="mb-4 text-center">
        <h2 class="text-neon"><?= htmlspecialchars($album['title']) ?></h2>
        <p>Artis: <strong><?= htmlspecialchars($album['artist_name']) ?></strong></p>
    </div>

    <div class="table-responsive">
        <table class="table table-dark table-striped text-center align-middle">
            <thead>
                <tr>
                    <th>Judul Lagu</th>
                    <th>Genre</th>
                    <th>Audio</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
                <?php if (mysqli_num_rows($song_query) > 0): ?>
                    <?php while ($s = mysqli_fetch_assoc($song_query)): ?>
                    <tr>
                        <td><?= htmlspecialchars($s['title']) ?></td>
                        <td><?= htmlspecialchars($s['genre_name']) ?></td>
                        <td>
                            <button id="playBtn<?= $s['id'] ?>" class="btn btn-neon-action btn-sm"
                                data-src="<?= htmlspecialchars($s['file_url']) ?>"
                                data-title="<?= htmlspecialchars($s['title']) ?>"
                                data-artist="<?= htmlspecialchars($album['artist_name']) ?>"
                                data-cover="<?= htmlspecialchars($album['cover_image_url']) ?>"
                                onclick="togglePlay(<?= $s['id'] ?>)">
                                ▶ Play
                            </button>
                        </td>
                        <td>
                            <a href="hapus_dari_album.php?song_id=<?= $s['id'] ?>&album_id=<?= $id ?>" class="btn btn-neon-action btn-sm"
                                onclick="return confirm('Yakin ingin menghapus lagu dari album ini?');">🗑 Hapus</a>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                <?php else: ?>
                    <tr><td colspan="4" class="text-muted">Belum ada lagu di album ini.</td></tr>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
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
            <button id="loopToggleBtn" class="btn btn-neon-warning btn-sm">🔁 Loop
                Album OFF</button>
        </div>
    </div>

<script src="script.js"></script>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>