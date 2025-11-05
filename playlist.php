<?php
include "connection.php";
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$user_id = $_SESSION['user_id'];

if (!isset($_GET['id'])) {
    $result = mysqli_query($conn, "SELECT * FROM playlists WHERE user_id = $user_id ORDER BY id DESC");
    ?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Daftar Playlist</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>

<body>
    <div class="container mt-5">
        <h3 class="mb-4 text-center">🎵 Daftar Playlist Kamu</h3>

        <div class="d-flex justify-content-between mb-3">
            <a href="tambah_playlist.php" class="btn btn-neon-primary">+ Buat Playlist Baru</a>
            <a href="index.php" class="btn btn-neon-action">⬅ Kembali</a>
        </div>

        <?php if (mysqli_num_rows($result) > 0): ?>
        <?php while ($p = mysqli_fetch_assoc($result)): ?>
        <div class="playlist-item d-flex justify-content-between align-items-center mb-3">
            <a href="playlist.php?id=<?= $p['id'] ?>" class="flex-grow-1">
                <strong><?= htmlspecialchars($p['name']) ?></strong><br>
            </a>
            <a href="edit_playlist.php?id=<?= $p['id'] ?>" class="btn btn-neon-warning btn-sm ms-2">✏️ Rename </a>
            <a href="hapus_playlist.php?id=<?= $p['id'] ?>" class="btn btn-neon-warning btn-sm ms-2"
                onclick="return confirm('Yakin ingin menghapus playlist ini? Semua lagu di dalamnya juga akan terhapus.');">
                🗑 Hapus
            </a>
        </div>
        <?php endwhile; ?>
        <?php else: ?>
        <div class="alert alert-secondary text-center mt-4">Kamu belum punya playlist. 😅</div>
        <?php endif; ?>
    </div>
</body>

</html>
<?php
    exit;
}

// ========================
// 🎧 Jika ada id playlist → tampilkan isi playlist
// ========================
$playlist_id = intval($_GET['id']);
$playlist_res = mysqli_query($conn, "SELECT * FROM playlists WHERE id = $playlist_id AND user_id = $user_id");
if (!$playlist_res || mysqli_num_rows($playlist_res) === 0) {
    die("Playlist tidak ditemukan atau tidak milikmu.");
}
$playlist = mysqli_fetch_assoc($playlist_res);

$songs = mysqli_query($conn, "
    SELECT songs.*, artists.name AS artist_name 
    FROM playlist_songs 
    JOIN songs ON playlist_songs.song_id = songs.id
    JOIN artists ON songs.artist_id = artists.id
    WHERE playlist_songs.playlist_id = $playlist_id
");
?>

<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Playlist: <?= htmlspecialchars($playlist['name']) ?></title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css">
</head>

<body>
    <div class="container mt-5">
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h3>🎶 Playlist: <?= htmlspecialchars($playlist['name']) ?></h3>
            <a href="playlist.php" class="btn btn-neon-action btn-sm">⬅ Kembali</a>
        </div>

        <?php if (mysqli_num_rows($songs) > 0): ?>
        <table class="table table-dark table-hover align-middle text-center">
            <thead>
                <tr>
                    <th>#</th>
                    <th>Judul Lagu</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
                <?php $no = 1; while ($s = mysqli_fetch_assoc($songs)): ?>
                <tr>
                    <td><?= $no++ ?></td>
                    <td><strong><?= htmlspecialchars($s['title']) ?></strong></td>
                    <td>
                        <button id="playBtn<?= $s['id'] ?>" class="btn btn-neon-action btn-sm"
                            onclick="togglePlay(<?= $s['id'] ?>)"
                            data-src="<?= htmlspecialchars($s['file_url']) ?>"
                            data-title="<?= htmlspecialchars($s['title']) ?>" 
                            data-artist="<?= htmlspecialchars($s['artist_name']) ?>"
                            data-cover="<?= htmlspecialchars($s['cover_img_url'] ?? 'https://via.placeholder.com/300x300?text=Lagu') ?>">
                            ▶ Play
                        </button>
                        <a href="hapus_lagu_playlist.php?playlist_id=<?= $playlist_id ?>&song_id=<?= $s['id'] ?>"
                            class="btn btn-neon-action btn-sm"
                            onclick="return confirm('Yakin ingin hapus lagu ini dari playlist?')">🗑 Hapus</a>
                    </td>
                </tr>
                <?php endwhile; ?>
            </tbody>
        </table>
        <?php else: ?>
        <div class="alert alert-secondary text-center">Belum ada lagu di playlist ini.</div>
        <?php endif; ?>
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
            <button id="loopToggleBtn" class="btn btn-neon-warning btn-sm">🔁 Loop Playlist OFF</button>
        </div>
    </div>

    <script src="script.js"></script>
</body>

</html>