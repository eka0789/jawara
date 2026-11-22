<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>500 — Terjadi kesalahan | JAWARA</title>
    <style>
        body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
               background: #F8F7F4; font-family: system-ui, -apple-system, sans-serif; color: #0B1F3A; }
        .card { background: #fff; border: 1px solid #E5E2DC; border-radius: 16px; padding: 48px 56px; text-align: center; max-width: 420px; }
        .code { font-size: 56px; font-weight: 800; color: #B45309; margin: 0; }
        h1 { font-size: 20px; margin: 12px 0 8px; }
        p { color: #64748B; font-size: 14px; line-height: 1.6; margin: 0 0 24px; }
        a { display: inline-block; background: #0B1F3A; color: #fff; text-decoration: none;
            padding: 12px 24px; border-radius: 10px; font-weight: 600; font-size: 14px; }
    </style>
</head>
<body>
    <div class="card">
        <p class="code">500</p>
        <h1>Terjadi kesalahan internal</h1>
        <p>Server JAWARA mengalami gangguan sesaat. Tim kami sudah diberi tahu — silakan coba lagi nanti.</p>
        <a href="{{ url('/') }}">Kembali ke Beranda</a>
    </div>
</body>
</html>
