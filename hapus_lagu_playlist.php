<?php
include "connection.php";
session_start();

if (!isset($_SESSION['user_id'])) {
    header("Location: login.php");
    exit;
}

$playlist_id = intval($_GET['playlist_id']);
$song_id = intval($_GET['song_id']);

mysqli_query($conn, "DELETE FROM playlist_songs WHERE playlist_id = $playlist_id AND song_id = $song_id");

echo "<script>alert('Lagu dihapus dari playlist!'); window.location='playlist.php?id=$playlist_id';</script>";