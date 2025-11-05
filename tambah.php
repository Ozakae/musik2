<?php
include "connection.php";
session_start();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit;
}

$type = $_GET['type'] ?? '';
$action = $_GET['action'] ?? 'tambah';
$id = isset($_GET['id']) ? (int)$_GET['id'] : null;
$error = '';
$data = null;

if (!in_array($type, ['lagu', 'album'])) {
    die("Tipe data tidak valid!");
}

function get_or_create_artist_id($conn, $artist_name) {
    $artist_name_trimmed = trim($artist_name);
    $stmt = mysqli_prepare($conn, "SELECT id FROM artists WHERE name = ? LIMIT 1");
    mysqli_stmt_bind_param($stmt, "s", $artist_name_trimmed);
    mysqli_stmt_execute($stmt);
    $result = mysqli_stmt_get_result($stmt);

    if (mysqli_num_rows($result) > 0) {
        return mysqli_fetch_assoc($result)['id'];
    } else {
        $stmt = mysqli_prepare($conn, "INSERT INTO artists (name) VALUES (?)");
        mysqli_stmt_bind_param($stmt, "s", $artist_name_trimmed);
        mysqli_stmt_execute($stmt);
        return mysqli_insert_id($conn);
    }
}

function handle_upload($file_key, $base_dir, &$error_msg) {
    if (empty($_FILES[$file_key]['name'])) {
        return null;
    }

    if (!is_dir($base_dir)) {
        mkdir($base_dir, 0755, true);
    }

    $file_name = basename($_FILES[$file_key]['name']);
    $target_file = $base_dir . time() . '_' . preg_replace("/[^a-zA-Z0-9.\-_]/", "_", $file_name);

    if (move_uploaded_file($_FILES[$file_key]['tmp_name'], $target_file)) {
        return $target_file;
    } else {
        $error_msg = "Gagal memindahkan file upload: " . htmlspecialchars($file_name);
        return false;
    }
}

// === PROSES FORM === //
if ($_SERVER['REQUEST_METHOD'] == 'POST' || $action == 'hapus') {

    if ($action == 'hapus' && $id) {
        // 🔹 [PERBAIKAN] Menggunakan prepared statement juga untuk SELECT
        if ($type == 'lagu') {
            $stmt_select = mysqli_prepare($conn, "SELECT file_url, cover_img_url FROM songs WHERE id=?");
            mysqli_stmt_bind_param($stmt_select, "i", $id);
            mysqli_stmt_execute($stmt_select);
            $res = mysqli_stmt_get_result($stmt_select);
            if ($row = mysqli_fetch_assoc($res)) {
                if (!empty($row['file_url']) && file_exists($row['file_url'])) unlink($row['file_url']);
                if (!empty($row['cover_img_url']) && file_exists($row['cover_img_url'])) unlink($row['cover_img_url']);
            }
            mysqli_stmt_close($stmt_select);
            $sql = "DELETE FROM songs WHERE id=?";
        } else {
            $stmt_select = mysqli_prepare($conn, "SELECT cover_image_url FROM albums WHERE id=?");
            mysqli_stmt_bind_param($stmt_select, "i", $id);
            mysqli_stmt_execute($stmt_select);
            $res = mysqli_stmt_get_result($stmt_select);
            if ($row = mysqli_fetch_assoc($res)) {
                if (!empty($row['cover_image_url']) && file_exists($row['cover_image_url'])) unlink($row['cover_image_url']);
            }
            mysqli_stmt_close($stmt_select);
            $sql = "DELETE FROM albums WHERE id=?";
        }
        $stmt = mysqli_prepare($conn, $sql);
        mysqli_stmt_bind_param($stmt, "i", $id);

    } elseif ($type == 'lagu') {
        $title = $_POST['title'];
        $artist_name = $_POST['artist_name'];
        $genre_id = (int)$_POST['genre_id'];
        $album_id = !empty($_POST['album_id']) ? (int)$_POST['album_id'] : null;
        $artist_id = get_or_create_artist_id($conn, $artist_name);

        $file_url_new = handle_upload('file', 'uploads/', $error);
        $cover_url_new = handle_upload('cover', 'uploads/covers/', $error);

        if (empty($error)) {
            if ($action == 'tambah') {
                $sql = "INSERT INTO songs (title, artist_id, genre_id, file_url, album_id, cover_img_url)
                        VALUES (?, ?, ?, ?, ?, ?)";
                $stmt = mysqli_prepare($conn, $sql);
                mysqli_stmt_bind_param($stmt, "siisis", $title, $artist_id, $genre_id, $file_url_new, $album_id, $cover_url_new);
            } elseif ($action == 'edit' && $id) {
                $fields = "title=?, artist_id=?, genre_id=?, album_id=?";
                $params = [$title, $artist_id, $genre_id, $album_id];
                $types = "siii";
                if ($file_url_new) {
                    $fields .= ", file_url=?";
                    $params[] = $file_url_new;
                    $types .= "s";
                }
                if ($cover_url_new) {
                    $fields .= ", cover_img_url=?";
                    $params[] = $cover_url_new;
                    $types .= "s";
                }
                $params[] = $id;
                $types .= "i";
                $sql = "UPDATE songs SET $fields WHERE id=?";
                $stmt = mysqli_prepare($conn, $sql);
                mysqli_stmt_bind_param($stmt, $types, ...$params);
            }
        }

    } elseif ($type == 'album') {
        $album_name = $_POST['album_name'];
        $artist_name = $_POST['artist_name'];
        $artist_id = get_or_create_artist_id($conn, $artist_name);

        // 🔹 [REFAKTOR] Menggunakan fungsi handle_upload
        $cover_url_new = handle_upload('cover', 'uploads/covers/', $error);

        if (empty($error)) {
            if ($action == 'tambah') {
                $sql = "INSERT INTO albums (title, artist_id, cover_image_url)
                        VALUES (?, ?, ?)";
                $stmt = mysqli_prepare($conn, $sql);
                mysqli_stmt_bind_param($stmt, "sis", $album_name, $artist_id, $cover_url_new);
            } elseif ($action == 'edit' && $id) {
                // 🔹 [REFAKTOR] Dibuat dinamis seperti 'lagu' agar lebih bersih
                $fields = "title=?, artist_id=?";
                $params = [$album_name, $artist_id];
                $types = "si";

                if ($cover_url_new) {
                    $fields .= ", cover_image_url=?";
                    $params[] = $cover_url_new;
                    $types .= "s";
                }
                $params[] = $id;
                $types .= "i";
                
                $sql = "UPDATE albums SET $fields WHERE id=?";
                $stmt = mysqli_prepare($conn, $sql);
                mysqli_stmt_bind_param($stmt, $types, ...$params);
            }
        }
    }

    // Jalankan query dan redirect
    if (isset($stmt) && empty($error)) { // Ditambah cek empty($error)
        if (mysqli_stmt_execute($stmt)) {
            header("Location: admin.php?status=sukses");
            exit;
        } else {
            $error = "Terjadi kesalahan database: " . mysqli_stmt_error($stmt);
        }
        mysqli_stmt_close($stmt);
    }
}

// === AMBIL DATA UNTUK EDIT === //
if ($action == 'edit' && $id) {
    if ($type == 'lagu') {
        $query = "SELECT s.*, a.name AS artist_name FROM songs s JOIN artists a ON s.artist_id=a.id WHERE s.id=$id";
    } else {
        $query = "SELECT al.*, ar.name AS artist_name FROM albums al JOIN artists ar ON al.artist_id=ar.id WHERE al.id=$id";
    }
    $data = mysqli_fetch_assoc(mysqli_query($conn, $query));
    if (!$data) die("Data tidak ditemukan!");
}

$genres = mysqli_query($conn, "SELECT id, name FROM genres ORDER BY name ASC");
$albums = mysqli_query($conn, "SELECT id, title FROM albums ORDER BY title ASC");
?>
<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title><?= ucfirst($action) . " " . ucfirst($type) ?></title>
    <link rel="icon" href="images/Corael.png" type="image/png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
</head>

<body>
    <div class="container mt-5" style="max-width: 700px;">
        <h2 class="mb-4 text-center"><?= ucfirst($action) ?> <?= ucfirst($type) ?></h2>

        <?php if (!empty($error)): ?>
        <div class="alert alert-danger"><?= htmlspecialchars($error) ?></div>
        <?php endif; ?>

        <form method="POST" enctype="multipart/form-data" class="card p-4 rounded-3">
            
            <?php if ($type == 'lagu'): ?>
            <div class="mb-3">
                <label class="form-label">Judul Lagu</label>
                <input type="text" name="title" class="form-control" required
                    value="<?= htmlspecialchars($data['title'] ?? '') ?>">
            </div>
            <div class="mb-3">
                <label class="form-label">Nama Artis</label>
                <input type="text" name="artist_name" class="form-control" required
                    value="<?= htmlspecialchars($data['artist_name'] ?? '') ?>">
            </div>
            <div class="mb-3">
                <label class="form-label">Genre</label>
                <select name="genre_id" class="form-select" required>
                    <option value="">-- Pilih Genre --</option>
                    <?php mysqli_data_seek($genres, 0); while ($g = mysqli_fetch_assoc($genres)): ?>
                    <option value="<?= $g['id'] ?>"
                        <?= (isset($data['genre_id']) && $data['genre_id'] == $g['id']) ? 'selected' : '' ?>>
                        <?= htmlspecialchars($g['name']) ?>
                    </option>
                    <?php endwhile; ?>
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label">Album (Opsional)</label>
                <select name="album_id" class="form-select">
                    <option value="">-- Tanpa Album --</option>
                    <?php mysqli_data_seek($albums, 0); while ($al = mysqli_fetch_assoc($albums)): ?>
                    <option value="<?= $al['id'] ?>"
                        <?= (isset($data['album_id']) && $data['album_id'] == $al['id']) ? 'selected' : '' ?>>
                        <?= htmlspecialchars($al['title']) ?>
                    </option>
                    <?php endwhile; ?>
                </select>
            </div>
            <div class="mb-3">
                <label for="file_lagu_input" class="form-label">File Lagu</label>
                <input type="file" id="file_lagu_input" name="file" class="form-control" accept=".mp3,.wav">
                <?php if ($action == 'edit' && !empty($data['file_url'])): ?>
                <label class="form-label mt-2" style="font-size: 0.9em; color: #ccc;">File Saat Ini:</label>
                <input type="text" class="form-control" value="<?= htmlspecialchars(basename($data['file_url'])) ?>"
                    readonly>
                <?php endif; ?>
            </div>
            <div class="mb-3">
                <label for="cover_lagu_input" class="form-label">Cover Lagu</label>
                <input type="file" id="cover_lagu_input" name="cover" class="form-control" accept=".jpg,.jpeg,.png">
                <?php if ($action == 'edit' && !empty($data['cover_img_url'])): ?>
                <label class="form-label mt-2" style="font-size: 0.9em; color: #ccc;">Cover Saat Ini:</label>
                <input type="text" class="form-control"
                    value="<?= htmlspecialchars(basename($data['cover_img_url'])) ?>" readonly>
                <img src="<?= htmlspecialchars($data['cover_img_url']) ?>" alt="Cover Saat Ini" class="mt-2 rounded"
                    width="100">
                <?php endif; ?>
            </div>
            
            <?php elseif ($type == 'album'): ?>
            <div class="mb-3">
                <label class="form-label">Nama Album</label>
                <input type="text" name="album_name" class="form-control" required
                    value="<?= htmlspecialchars($data['title'] ?? '') ?>">
            </div>
            <div class="mb-3">
                <label class="form-label">Nama Artis</label>
                <input type="text" name="artist_name" class="form-control" required
                    value="<?= htmlspecialchars($data['artist_name'] ?? '') ?>">
            </div>
            <div class="mb-3">
                <label for="cover_album_input" class="form-label">Cover Album</label>
                <input type="file" id="cover_album_input" name="cover" class="form-control" accept=".jpg,.jpeg,.png">
                <?php if ($action == 'edit' && !empty($data['cover_image_url'])): ?>
                <label class="form-label mt-2" style="font-size: 0.9em; color: #ccc;">Cover Saat Ini:</label>
                <input type="text" class="form-control"
                    value="<?= htmlspecialchars(basename($data['cover_image_url'])) ?>" readonly>
                <img src="<?= htmlspecialchars($data['cover_image_url']) ?>" alt="Cover Saat Ini" class="mt-2 rounded"
                    width="100">
                <?php endif; ?>
            </div>
            
            <?php endif; ?>
            <div class="d-flex justify-content-between mt-3">
                <a href="admin.php" class="btn btn-neon-action">⬅ Kembali</a>
                <button type="submit" class="btn btn-neon-primary">💾 Simpan</button>
            </div>
            
        </form>
    </div>
</body>
</html>