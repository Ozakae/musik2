<?php
include "connection.php";
session_start();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit;
}

$song_id = $_GET['song_id'] ?? null;
$success = '';
$error = '';

// Ambil daftar lagu dan album
$albums = mysqli_query($conn, "SELECT id, title FROM albums ORDER BY title ASC");
$songs = mysqli_query($conn, "SELECT id, title FROM songs ORDER BY title ASC");

// Jika user kirim form
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $song_id = intval($_POST['song_id']);
    $selected_albums = $_POST['album_ids'] ?? [];

    if (empty($selected_albums)) {
        $error = "Pilih minimal satu album!";
    } else {
        $added = 0;
        foreach ($selected_albums as $album_id) {
            $album_id = intval($album_id);

            // Cek duplikasi
            $check = mysqli_query($conn, "SELECT * FROM album_songs WHERE album_id=$album_id AND song_id=$song_id");
            if (mysqli_num_rows($check) === 0) {
                $insert = mysqli_query($conn, "INSERT INTO album_songs (album_id, song_id) VALUES ($album_id, $song_id)");
                if ($insert) $added++;
            }
        }

        if ($added > 0) {
            $success = "Lagu berhasil ditambahkan ke $added album!";
        } else {
            $error = "Lagu sudah ada di semua album yang dipilih!";
        }
    }
}
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Tambah Lagu ke Beberapa Album</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
</head>

<body class="d-flex flex-column min-vh-100">

    <nav class="navbar navbar-custom mb-4">
        <div class="container">
            <span class="navbar-brand">🎧 Tambah Lagu ke Beberapa Album</span>
            <div>
                <a href="admin.php" class="btn btn-neon-primary btn-sm me-2">⬅ Kembali</a>
                <a href="logout.php" class="btn btn-neon-action btn-sm">Logout</a>
            </div>
        </div>
    </nav>

    <div class="flex-grow-1 d-flex align-items-center justify-content-center">
        <div class="card bg-dark border-neon p-4 mx-auto" style="max-width: 650px;">
            <h3 class="text-center mb-4 text-neon">Tambah Lagu ke Album</h3>

            <?php if ($success): ?>
            <div class="alert alert-success text-center"><?= htmlspecialchars($success) ?></div>
            <?php elseif ($error): ?>
            <div class="alert alert-danger text-center"><?= htmlspecialchars($error) ?></div>
            <?php endif; ?>

            <form method="POST">
                <!-- Pilih Lagu -->
                <div class="mb-3">
                    <label for="song_id" class="form-label">Pilih Lagu</label>
                    <select name="song_id" id="song_id" class="form-select bg-dark text-light border-neon" required>
                        <option value="">-- Pilih Lagu --</option>
                        <?php while ($s = mysqli_fetch_assoc($songs)): ?>
                        <option value="<?= $s['id'] ?>" <?= ($song_id == $s['id']) ? 'selected' : '' ?>>
                            <?= htmlspecialchars($s['title']) ?>
                        </option>
                        <?php endwhile; ?>
                    </select>
                </div>

                <!-- Pilih Album -->
                <div class="mb-3">
                    <label class="form-label">Pilih Album</label>
                    <div class="album-checkbox-list border rounded p-3 bg-dark"
                        style="max-height: 300px; overflow-y: auto;">
                        <?php mysqli_data_seek($albums, 0); // reset hasil query ?>
                        <?php while ($a = mysqli_fetch_assoc($albums)): ?>
                        <div class="form-check mb-2">
                            <input class="form-check-input" type="radio" name="album_ids[]" value="<?= $a['id'] ?>"
                                id="album<?= $a['id'] ?>">
                            <label class="form-check-label" for="album<?= $a['id'] ?>">
                                <?= htmlspecialchars($a['title']) ?>
                            </label>
                        </div>
                        <?php endwhile; ?>
                    </div>
                </div>

                <div class="text-center mt-4">
                    <button type="submit" class="btn btn-neon-primary px-4">Tambah ke Album</button>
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
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>

</html>