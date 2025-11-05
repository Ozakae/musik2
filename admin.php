<?php
include "connection.php";
session_start();

// Cek login dan role admin
if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit;
}

$lagu_result = mysqli_query($conn, "
    SELECT 
        s.id, 
        s.title, 
        s.file_url,
        ar.name AS artist_name,
        g.name AS genre_name,
        GROUP_CONCAT(al.title SEPARATOR ', ') AS album_names,
        s.cover_img_url
    FROM songs s
    JOIN artists ar ON s.artist_id = ar.id
    JOIN genres g ON s.genre_id = g.id
    LEFT JOIN album_songs als ON als.song_id = s.id
    LEFT JOIN albums al ON al.id = als.album_id
    GROUP BY s.id
    ORDER BY s.id DESC
");

$album_result = mysqli_query($conn, "
    SELECT 
        al.id,
        al.title AS album_name,
        ar.name AS artist_name
    FROM albums al
    JOIN artists ar ON al.artist_id = ar.id
    ORDER BY al.id DESC
");

$album_songs = [];
$res = mysqli_query($conn, "
    SELECT 
        als.album_id,
        s.id,
        s.title AS song_title,
        s.file_url
    FROM album_songs als
    JOIN songs s ON als.song_id = s.id
");
while ($row = mysqli_fetch_assoc($res)) {
    $album_songs[$row['album_id']][] = $row;
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Admin Dashboard - Music App</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
</head>
<body class="d-flex flex-column min-vh-100">

    <nav class="navbar navbar-custom mb-4">
        <div class="container">
            <span class="navbar-brand">🎧 Admin Dashboard</span>
            <div>
                <span class="me-3">Halo, <?= htmlspecialchars($_SESSION['username']) ?></span>
                <a href="logout.php" class="btn btn-neon-action btn-sm">Logout</a>
            </div>
        </div>
    </nav>

    <main class="flex-grow-1">
    <div class="container">
        <!-- === TABEL LAGU === -->
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h3>Daftar Lagu</h3>
            <a href="tambah.php?type=lagu&action=tambah" class="btn btn-neon-primary">+ Tambah Lagu</a>
        </div>

        <div class="table-responsive mb-5">
            <table class="table table-dark table-striped align-middle text-center">
                <thead>
                    <tr>
                        <th>Judul</th>
                        <th>Artis</th>
                        <th>Album</th>
                        <th>Genre</th>
                        <th>Audio</th>
                        <th class="text-center">Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    <?php while ($l = mysqli_fetch_assoc($lagu_result)): ?>
                    <tr>
                        <td><?= htmlspecialchars($l['title']) ?></td>
                        <td><?= htmlspecialchars($l['artist_name']) ?></td>
                        <td><?= htmlspecialchars($l['album_names'] ?? '-') ?></td>
                        <td><?= htmlspecialchars($l['genre_name']) ?></td>
                        <td>
                            <button id="playBtn<?= $l['id'] ?>" class="btn btn-neon-action btn-sm"
                                data-src="<?= htmlspecialchars($l['file_url']) ?>"
                                data-title="<?= htmlspecialchars($l['title']) ?>"
                                data-artist="<?= htmlspecialchars($l['artist_name']) ?>"
                                data-cover="<?= htmlspecialchars($l['cover_img_url']) ?>"
                                onclick="togglePlay(<?= $l['id'] ?>)">
                                ▶ Play
                            </button>
                        </td>
                        <td class="text-center">
                            <a href="tambah.php?type=lagu&action=edit&id=<?= $l['id'] ?>" class="btn btn-neon-warning btn-sm">Edit</a>
                            <a href="tambah.php?type=lagu&action=hapus&id=<?= $l['id'] ?>" class="btn btn-neon-action btn-sm"
                                onclick="return confirm('Yakin ingin menghapus lagu ini?');">Hapus</a>
                            <a href="tambah_ke_album.php?song_id=<?= $l['id'] ?>" class="btn btn-neon-info btn-sm">+ Tambah ke Album</a>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                </tbody>
            </table>
        </div>

        <!-- === TABEL ALBUM === -->
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h3>Daftar Album</h3>
            <a href="tambah.php?type=album&action=tambah" class="btn btn-neon-primary">+ Tambah Album</a>
        </div>

        <div class="table-responsive">
            <table class="table table-dark table-striped align-middle text-center">
                <thead>
                    <tr>
                        <th>Nama Album</th>
                        <th>Artis</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    <?php while ($a = mysqli_fetch_assoc($album_result)): ?>
                    <?php 
                        $songs = $album_songs[$a['id']] ?? [];
                    ?>
                    <tr>
                        <td><strong><?= htmlspecialchars($a['album_name']) ?></strong></td>
                        <td><?= htmlspecialchars($a['artist_name']) ?></td>
                        <td>
                            <a href="lihat_album.php?id=<?= $a['id'] ?>" class="btn btn-neon-info btn-sm me-1">Lihat Album</a>
                            <a href="tambah.php?type=album&action=edit&id=<?= $a['id'] ?>" class="btn btn-neon-warning btn-sm me-1">Edit Album</a>
                            <a href="hapus_album.php?id=<?= $a['id'] ?>" class="btn btn-neon-action btn-sm" onclick="return confirm('Yakin ingin menghapus album ini?');">Hapus Album</a>
                        </td>
                    </tr>
                    <?php endwhile; ?>
                </tbody>
            </table>
        </div>
    </div>
 </main>
 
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
            <button id="loopToggleBtn" class="btn btn-neon-warning btn-sm">🔁 Loop Album OFF</button>
        </div>
    </div>

    <script src="script.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>