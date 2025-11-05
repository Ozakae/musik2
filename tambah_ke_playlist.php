<?php
include "connection.php";
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$user_id = $_SESSION['user_id'];
$song_id = $_GET['song_id'] ?? null;

if (!$song_id) {
    echo "Lagu tidak ditemukan.";
    exit;
}

$song_id = intval($song_id);
$song_res = mysqli_query($conn, "SELECT title FROM songs WHERE id = $song_id");
if ($song_res && mysqli_num_rows($song_res) > 0) {
    $song = mysqli_fetch_assoc($song_res);
    $song_title = $song['title'];
} else {
    $song_title = "Lagu tidak ditemukan";
}

$playlists = mysqli_query($conn, "SELECT id, name FROM playlists WHERE user_id = $user_id");

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $selected_playlists = $_POST['playlists'] ?? [];

    if (!empty($selected_playlists)) {
        foreach ($selected_playlists as $playlist_id) {
            $playlist_id = intval($playlist_id);
            mysqli_query($conn, "INSERT IGNORE INTO playlist_songs (playlist_id, song_id) VALUES ($playlist_id, $song_id)");
        }

        $last_playlist = end($selected_playlists);
        echo "<script>alert('Lagu berhasil ditambahkan ke playlist!'); window.location='playlist.php?id=$last_playlist';</script>";
        exit;
    } else {
        echo "<script>alert('Silakan pilih minimal satu playlist!');</script>";
    }
}
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Tambah Lagu ke Playlist</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>

<body>
    <div class="container d-flex align-items-center justify-content-center min-vh-100">

        <form method="POST" class="form-card w-100" style="max-width: 500px;">
            <h3 class="text-center mb-2">🎵 Tambah Lagu ke Playlist</h3>
            <p class="text-center text-muted mb-4 form-song-info    ">
                Lagu: <br><strong><?= htmlspecialchars($song_title) ?></strong>
            </p>

            <h5>Pilih Playlist:</h5>

            <div class="playlist-selector-container">
                <?php if (mysqli_num_rows($playlists) > 0):
                    mysqli_data_seek($playlists, 0);
                ?>
                <?php while ($p = mysqli_fetch_assoc($playlists)): ?>
                <label class="playlist-selector-item" for="playlist<?= $p['id'] ?>">
                    <input class="form-check-input" type="checkbox" name="playlists[]" value="<?= $p['id'] ?>"
                        id="playlist<?= $p['id'] ?>">
                    <span><?= htmlspecialchars($p['name']) ?></span>
                </label>
                <?php endwhile; ?>
                <?php else: ?>
                <p class="text-muted small">Kamu belum punya playlist. <a href="tambah_playlist.php">Buat dulu di
                        sini</a>.</p>
                <?php endif; ?>
            </div>

            <div class="mt-4 d-flex justify-content-between">
                <a href="index.php" class="btn btn-neon-action">Batal</a>
                <button type="submit" class="btn btn-neon-primary"
                    <?= mysqli_num_rows($playlists) === 0 ? 'disabled' : '' ?>>✅ Tambah</button>
            </div>
        </form>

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
        <audio id="globalPlayer" class="d-none"></audio>
    </div>
    <script src="script.js"></script>
</body>

</html>