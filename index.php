<?php
include "connection.php";
session_start();

$loggedIn = isset($_SESSION['user_id']);

$search = $_GET['search'] ?? '';
if ($search !== '') {
    $albums_sql = "
        SELECT a.id, a.title, ar.name AS artist_name, a.cover_image_url 
        FROM albums a
        JOIN artists ar ON a.artist_id = ar.id
        WHERE a.title LIKE ? OR ar.name LIKE ?
        ORDER BY a.id DESC
    ";
    $stmt_album = $conn->prepare($albums_sql);
    $like = '%' . $search . '%';
    $stmt_album->bind_param('ss', $like, $like);
    $stmt_album->execute();
    $albums_result = $stmt_album->get_result();
} else {
    $albums_sql = "
        SELECT a.id, a.title, ar.name AS artist_name, a.cover_image_url 
        FROM albums a 
        JOIN artists ar ON a.artist_id = ar.id 
        ORDER BY a.id DESC
    ";
    $albums_result = mysqli_query($conn, $albums_sql);
}
if ($search !== '') {
    $songs_sql = "
        SELECT s.*, ar.name AS artist_name 
        FROM songs s
        JOIN artists ar ON s.artist_id = ar.id
        WHERE s.title LIKE ? OR ar.name LIKE ? 
        ORDER BY s.id DESC";
    
    $like = '%' . $search . '%';     
    $stmt_song = $conn->prepare($songs_sql);
    $stmt_song->bind_param('ss', $like, $like);
    
    $stmt_song->execute();
    $songs_result = $stmt_song->get_result();

} else {
    $songs_sql = "
          SELECT s.*, ar.name AS artist_name 
          FROM songs s
          JOIN artists ar ON s.artist_id = ar.id
          ORDER BY s.id DESC";
    $songs_result = mysqli_query($conn, $songs_sql);
}

$all_songs_data = [];
if ($songs_result) {
    $all_songs_data = mysqli_fetch_all($songs_result, MYSQLI_ASSOC);
}?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Corael Music App</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>

<body>
    <nav class="navbar navbar-expand-lg navbar-dark navbar-custom">
        <div class="container-fluid">
            <a class="navbar-brand fw-bold" href="index.php">🎵 Corael Music</a>

            <form class="d-flex mx-auto w-50" role="search" method="get" action="index.php">
                <input id="searchInput" name="search" class="form-control me-2" type="search"
                    placeholder="Ketik judul lagu atau album..." value="<?= htmlspecialchars($search) ?>">
                <button class="btn btn-neon-action" type="submit">🔍</button>
            </form>

            <div class="ms-auto d-flex align-items-center">
                <?php if ($loggedIn): ?>
                <span class="navbar-text me-3">Halo, <?= htmlspecialchars($_SESSION['username']) ?>!</span>
                <a href="playlist.php" class="btn btn-neon-action btn-sm me-2">🎶 Playlist</a>
                <a href="logout.php" class="btn btn-neon-action btn-sm">Logout</a>
                <?php else: ?>
                <a href="register.php" class="btn btn-neon-primary btn-sm me-2">Register</a>
                <a href="login.php" class="btn btn-neon-primary btn-sm">Login</a>
                <?php endif; ?>
            </div>
        </div>
    </nav>

    <div class="container mt-5">
        <?php if ($search !== ''): ?>
        <h3 class="text-center mb-5">Hasil pencarian untuk "<strong><?= htmlspecialchars($search) ?></strong>"</h3>
        <?php else: ?>
        <h3 class="text-center mb-5">Albums</h3>
        <?php endif; ?>

        <div id="album-list" class="row g-4">
            <?php if ($albums_result && mysqli_num_rows($albums_result) > 0): ?>
            <?php while ($album = mysqli_fetch_assoc($albums_result)): ?>
            <div class="col-md-3">
                <div class="card song-card text-light">
                    <img src="<?= !empty($album['cover_image_url']) ? htmlspecialchars($album['cover_image_url']) : 'uploads/cover/default_album.png'; ?>"
                        class="card-img-top" alt="Cover Album">
                    <div class="card-body text-center">
                        <h6 class="card-title mb-2"><?= htmlspecialchars($album['title']) ?></h6>
                        <p class="mb-1">👤 <?= htmlspecialchars($album['artist_name']) ?></p>
                        <?php if ($loggedIn): ?>
                        <a href="lihat_album_user.php?id=<?= $album['id'] ?>" class="btn btn-neon-action btn-sm">Lihat
                            Album</a>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
            <?php endwhile; ?>
            <?php else: ?>
            <p class="text-center">Tidak ada album ditemukan.</p>
            <?php endif; ?>
        </div>
    </div>
    <div class="container mt-5">
        <h3 class="text-center mb-5">All the Music</h3>
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h3 class="mb-0">All the Music</h3>
            <button id="unstoppableToggleBtn" class="btn btn-neon-action btn-sm"> Unstoppable Play OFF
            </button>
        </div>
        <div id="song-list" class="row g-4">
            <?php if (!empty($all_songs_data)): ?>
            <?php foreach ($all_songs_data as $row): ?>
            <div class="col-md-3">
                <div class="card song-card text-light">
                    <img src="<?= !empty($row['cover_img_url']) ? htmlspecialchars($row['cover_img_url']) : 'uploads/covers/default_song.png'; ?>"
                        class="card-img-top" alt="Cover Lagu">
                    <div class="card-body text-center">
                        <h6 class="card-title mb-2"><?= htmlspecialchars($row['title']) ?></h6>
                        <?php if ($loggedIn): ?>
                        <div class="d-flex justify-content-center gap-2 mt-3">
                            <button id="playBtn<?= $row['id'] ?>" class="btn btn-neon-action btn-sm"
                                onclick="playSongFromCard(this)" data-id="<?= $row['id'] ?>"
                                data-src="<?= htmlspecialchars($row['file_url']) ?>"
                                data-title="<?= htmlspecialchars($row['title']) ?>"
                                data-artist="<?= htmlspecialchars($row['artist_name'] ?? '-') ?>"
                                data-cover="<?= htmlspecialchars($row['cover_img_url'] ?? '') ?>">
                                ▶ Play
                            </button>
                            <button id="loopBtn<?= $row['id'] ?>" class="btn btn-outline-warning btn-sm"
                                onclick="toggleLoopCard(<?= $row['id']?>)">Loop</button>
                            <a href="tambah_ke_playlist.php?song_id=<?= $row['id'] ?>"
                                class="btn btn-neon-action btn-sm">➕ Playlist</a>
                        </div>
                        <?php endif; ?>
                    </div>
                </div>
            </div>
            <?php endforeach; ?>
            <?php else: ?>
            <p class="text-center">Tidak ada lagu ditemukan.</p>
            <?php endif; ?>
        </div>
    </div>

    <!-- 🎵 MUSIC BAR -->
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
    <script>
    function playSongFromCard(element) {
        const id = element.getAttribute('data-id');
        togglePlay(id);
    }
    </script>
    <script src="script.js"></script>
</body>
</html>