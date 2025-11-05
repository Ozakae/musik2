<?php
include "connection.php";
session_start();

if (!isset($_SESSION['role']) || $_SESSION['role'] !== 'admin') {
    header("Location: login.php");
    exit;
}

$album_id = $_GET['album_id'] ?? null;
$song_id = $_GET['song_id'] ?? null;

if ($album_id && $song_id) {
    mysqli_query($conn, "DELETE FROM album_songs WHERE album_id='$album_id' AND song_id='$song_id'");
}

header("Location: admin.php?status=deleted");
exit;
?>