<?php
include "connection.php";
session_start();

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
    <title><?= htmlspecialchars($album['title']) ?> - Album</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>
<body class="bg-black text-light">

<nav class="navbar navbar-custom mb-4">
    <div class="container">
        <span class="navbar-brand">🎧 Album Detail</span>
        <a href="index.php" class="btn btn-neon-primary btn-sm">⬅ Kembali</a>
    </div>
</nav>

<div class="container">
    <div class="text-center mb-4">
        <img src="<?= !empty($album['cover_image_url']) ? htmlspecialchars($album['cover_image_url']) : 'https://via.placeholder.com/300x300?text=Album'; ?>" 
     alt="Cover" class="rounded mb-3" width="200">
        <h2><?= htmlspecialchars($album['title']) ?></h2>
        <p>Artis: <strong><?= htmlspecialchars($album['artist_name']) ?></strong></p>
    </div>

    <div class="table-responsive">
        <table class="table table-dark table-striped text-center align-middle">
            <thead>
                <tr>
                    <th>Judul Lagu</th>
                    <th>Artis</th>
                    <th>Putar</th>
                </tr>
            </thead>
            <tbody>
                <?php if (mysqli_num_rows($song_query) > 0): ?>
                    <?php while ($s = mysqli_fetch_assoc($song_query)): ?>
                    <tr>
                        <td><?= htmlspecialchars($s['title']) ?></td>
                        <td><?= htmlspecialchars($s['genre_name']) ?></td>
                        <td>
                            <button class="btn btn-neon-action btn-sm"
                                data-src="<?= htmlspecialchars($s['file_url']) ?>"
                                data-title="<?= htmlspecialchars($s['title']) ?>"
                                data-artist="<?= htmlspecialchars($album['artist_name']) ?>"
                                data-cover="<?= htmlspecialchars($album['cover_image_url']) ?>"
                                onclick="playFromAlbum(this)">
                                ▶ Play
                            </button>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                <?php else: ?>
                    <tr><td colspan="3" class="text-muted">Belum ada lagu di album ini.</td></tr>
                <?php endif; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- 🎵 Global Music Bar -->
<div id="music-bar" class="fixed-bottom bg-dark text-light p-3 shadow-lg d-flex align-items-center justify-content-between">
    <!-- 🎶 Info Lagu -->
    <div class="d-flex align-items-center">
        <img id="bar-cover" src="https://via.placeholder.com/50x50" class="rounded me-3" width="50" height="50">
        <div>
            <strong id="bar-title">Tidak ada lagu</strong><br>
            <small id="bar-artist">—</small>
        </div>
    </div>

    <!-- 🔊 Pemutar Musik -->
    <audio id="globalPlayer" controls style="width: 55%; margin-top: 10px;">
        <source src="" type="audio/mpeg">
        Browser kamu tidak mendukung pemutar audio.
    </audio>

    <!-- 🕹 Kontrol -->
    <div class="d-flex align-items-center gap-2">
        <button id="prevBtn" class="btn btn-neon-action btn-sm">⏮</button>
        <button id="playPauseBtn" class="btn btn-neon-primary btn-sm">▶</button>
        <button id="nextBtn" class="btn btn-neon-action btn-sm">⏭</button>
         <button id="loopToggleBtn" class="btn btn-neon-primary btn-sm">🔁 Loop OFF</button>
    </div>
</div>

<script src ="album_user.js"></script>
</body>
</html>