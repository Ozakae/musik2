<?php
include "connection.php";
session_start();

// 1. Pastikan user sudah login
if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$user_id = $_SESSION['user_id'];
$playlist_id = $_GET['id'] ?? null;
$error = '';
$success = '';

// Jika tidak ada ID di URL, kembalikan ke halaman playlist
if (!$playlist_id) {
    header("Location: playlist.php");
    exit;
}

// 2. Ambil data playlist saat ini (pastikan milik user yang login)
$stmt = mysqli_prepare($conn, "SELECT * FROM playlists WHERE id = ? AND user_id = ?");
mysqli_stmt_bind_param($stmt, "ii", $playlist_id, $user_id);
mysqli_stmt_execute($stmt);
$result = mysqli_stmt_get_result($stmt);

if (mysqli_num_rows($result) === 0) {
    // Jika playlist tidak ditemukan atau bukan milik user ini
    die("Playlist tidak ditemukan atau Anda tidak memiliki akses.");
}
$playlist = mysqli_fetch_assoc($result);


// 3. Proses form jika ada data yang dikirim (method POST)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $new_name = trim($_POST['playlist_name']);

    if (empty($new_name)) {
        $error = "Nama playlist tidak boleh kosong!";
    } else {
        // Update nama playlist di database
        $update_stmt = mysqli_prepare($conn, "UPDATE playlists SET name = ? WHERE id = ? AND user_id = ?");
        mysqli_stmt_bind_param($update_stmt, "sii", $new_name, $playlist_id, $user_id);
        
        if (mysqli_stmt_execute($update_stmt)) {
            // Jika berhasil, kembali ke halaman daftar playlist
            $_SESSION['success_message'] = "Nama playlist berhasil diubah!";
            header("Location: playlist.php");
            exit;
        } else {
            $error = "Gagal mengubah nama playlist. Coba lagi.";
        }
    }
}

// Cek apakah ada pesan sukses dari session (setelah redirect)
if (isset($_SESSION['success_message'])) {
    $success = $_SESSION['success_message'];
    unset($_SESSION['success_message']);
}
?>

<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Edit Nama Playlist</title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="user.css"> </head>

<body class="d-flex flex-column min-vh-100">
    <main class="flex-grow-1 d-flex align-items-center justify-content-center">
        <div class="container" style="max-width: 600px;">
            <div class="card bg-dark text-light border-neon p-4">
                <h3 class="text-center mb-4 text-neon">✏️ Edit Nama Playlist</h3>

                <?php if ($error): ?>
                <div class="alert alert-danger text-center"><?= htmlspecialchars($error) ?></div>
                <?php endif; ?>
                
                <form method="POST">
                    <div class="mb-4">
                        <label for="playlist_name" class="form-label">Nama Playlist Baru</label>
                        <input type="text" name="playlist_name" id="playlist_name" class="form-control bg-dark text-light border-neon" 
                        value="<?= htmlspecialchars($playlist['name']) ?>" required>
                    </div>

                    <div class="mt-5 d-grid gap-3">
                        <button type="submit" class="btn btn-neon-primary">Simpan</button>
                        <a href="playlist.php" class="btn btn-neon-action">Batal</a>
                    </div>
                </form>
            </div>
        </div>
    </main>
</body>

</html>