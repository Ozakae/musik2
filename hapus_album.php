<?php
include "connection.php";
session_start();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: index.php");
    exit;
}

if (isset($_GET['id'])) {
    $album_id = intval($_GET['id']);

    $delete_relations = "DELETE FROM album_songs WHERE album_id = $album_id";
    mysqli_query($conn, $delete_relations);

    $delete_album = "DELETE FROM albums WHERE id = $album_id";
    $result = mysqli_query($conn, $delete_album);

    if ($result) {
        echo "<script>
            alert('Album berhasil dihapus!');
            window.location.href = 'admin.php';
        </script>";
    } else {
        echo "<script>
            alert('Gagal menghapus album: " . mysqli_error($conn) . "');
            window.location.href = 'admin.php';
        </script>";
    }
} else {
    header("Location: admin.php");
    exit;
}
?>
