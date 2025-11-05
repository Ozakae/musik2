<?php
include "connection.php";
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

if (!isset($_GET['id'])) {
    echo "<script>alert('ID playlist tidak ditemukan!'); window.location='playlist.php';</script>";
    exit;
}

$playlist_id = intval($_GET['id']);
$user_id = $_SESSION['user_id'];

// 🔹 Hapus lagu-lagu di tabel relasi dulu (agar tidak orphan data)
mysqli_query($conn, "DELETE FROM playlist_songs WHERE playlist_id = $playlist_id");

// 🔹 Hapus playlist milik user
$result = mysqli_query($conn, "DELETE FROM playlists WHERE id = $playlist_id AND user_id = $user_id");

if ($result && mysqli_affected_rows($conn) > 0) {
    echo "<script>alert('Playlist berhasil dihapus!'); window.location='playlist.php';</script>";
} else {
    echo "<script>alert('Gagal menghapus playlist!'); window.location='playlist.php';</script>";
}
?>