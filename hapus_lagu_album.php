<?php
include "connection.php";
session_start();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: index.php");
    exit;
}

if (isset($_GET['album_id']) && isset($_GET['song_id'])) {
    $album_id = intval($_GET['album_id']);
    $song_id = intval($_GET['song_id']);

    // Hapus lagu dari relasi album_songs
    $query = "DELETE FROM album_songs WHERE album_id = $album_id AND song_id = $song_id";
    $result = mysqli_query($conn, $query);

    if ($result) {
        echo "<script>
            alert('Lagu berhasil dihapus dari album!');
            window.location.href = 'lihat_album.php?id=$album_id';
        </script>";
    } else {
        echo "<script>
            alert('Gagal menghapus lagu: " . mysqli_error($conn) . "');
            window.location.href = 'lihat_album.php?id=$album_id';
        </script>";
    }
} else {
    header("Location: admin.php");
    exit;
}
?>