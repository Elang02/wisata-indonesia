"""Membuat foto uji (JPEG/PNG) dengan metadata EXIF GPS berbeda-beda.

Jalankan dari folder geospasial:  python3 tools/make_fixtures.py
Membutuhkan: pip install pillow
"""
from pathlib import Path
from PIL import Image, ExifTags

OUT = Path(__file__).resolve().parent.parent / "test" / "fixtures"
OUT.mkdir(parents=True, exist_ok=True)


def dms(value):
    """Derajat desimal (positif) -> (derajat, menit, detik)."""
    d = int(value)
    m = int((value - d) * 60)
    s = round((value - d - m / 60) * 3600, 4)
    return (float(d), float(m), float(s))


def make_jpeg(name, lat=None, lng=None, alt=None, taken=None):
    img = Image.new("RGB", (64, 48), (30, 120, 90))
    exif = Image.Exif()
    if taken:
        exif.get_ifd(ExifTags.IFD.Exif)[ExifTags.Base.DateTimeOriginal.value] = taken
    if lat is not None:
        gps = exif.get_ifd(ExifTags.IFD.GPSInfo)
        gps[ExifTags.GPS.GPSLatitudeRef] = "N" if lat >= 0 else "S"
        gps[ExifTags.GPS.GPSLatitude] = dms(abs(lat))
        gps[ExifTags.GPS.GPSLongitudeRef] = "E" if lng >= 0 else "W"
        gps[ExifTags.GPS.GPSLongitude] = dms(abs(lng))
        if alt is not None:
            gps[ExifTags.GPS.GPSAltitudeRef] = b"\x00"
            gps[ExifTags.GPS.GPSAltitude] = alt
    img.save(OUT / name, "JPEG", exif=exif)


# Candi Prambanan, Yogyakarta (selatan & timur => lintang negatif, bujur positif)
make_jpeg("prambanan_gps.jpg", -7.7520, 110.4915, alt=160.0, taken="2026:11:25 09:30:15")
# Foto di luar Indonesia (Tokyo)
make_jpeg("tokyo_gps.jpg", 35.6812, 139.7671)
# GPS belum mengunci: 0,0
make_jpeg("null_island.jpg", 0.0, 0.0)
# Tanpa GPS sama sekali (hanya tanggal)
make_jpeg("no_gps.jpg", taken="2026:11:25 09:30:15")
# Bukan JPEG
Image.new("RGB", (16, 16), (200, 0, 0)).save(OUT / "bukan_jpeg.png", "PNG")
print("Fixture dibuat di", OUT)
