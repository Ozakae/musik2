<?php
include "connection.php";
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$user_id = $_SESSION['user_id'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = mysqli_real_escape_string($conn, $_POST['name']);

    if (!empty($name)) {
        $query = "INSERT INTO playlists (name, user_id) VALUES ('$name', $user_id)";
        if (mysqli_query($conn, $query)) {
            echo "<script>alert('Playlist berhasil dibuat!'); window.location='playlist.php';</script>";
        } else {
            echo "Error: " . mysqli_error($conn);
        }
    } else {
        echo "<script>alert('Nama playlist tidak boleh kosong!');</script>";
    }
}
?>

<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Tambah Playlist</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>

<body class="d-flex flex-column min-vh-100">
    <div class="container mt-5">
        <h3 class="text-center mb-4">➕ Tambah Playlist</h3>

        <div class="form-card mx-auto" style="max-width: 500px;">
            <form method="POST">
                <div class="mb-3">
                    <label class="form-label fw-bold">Nama Playlist</label>
                    <input type="text" name="name" class="form-control" placeholder="Contoh: Lagu Favoritku" required>
                </div>

                <div class="d-flex justify-content-between mt-4">
                    <button type="submit" class="btn btn-neon-primary">💾 Simpan</button>
                    <a href="playlist.php" class="btn btn-neon-action">⬅ Kembali</a>
                </div>
            </form>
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
            <button id="loopToggleBtn" class="btn btn-neon-warning btn-sm" onclick="toggleLoopPlaylist()">🔁 Loop
                Playlist OFF</button>
        </div>
    </div>

    <script src="script.js"></script>
</body>

</html>