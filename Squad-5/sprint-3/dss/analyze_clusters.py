import csv
from collections import Counter

csv_path = "c:/Users/User/wisata-indonesia/Squad-5/sprint-3/dss/dataset_log_pemindaian_tiket.csv"
with open(csv_path, mode="r", encoding="utf-8") as f:
    data = list(csv.DictReader(f))

clusters = {
    "Kluster 1: Normal Visitor Check-in (Pola Sah)": [],
    "Kluster 2: Replay / Screenshot Sharing Fraud (Kecurangan Tiket Ganda)": [],
    "Kluster 3: Forged / Tampered Ticket (Pemalsuan Signature QR)": [],
    "Kluster 4: Misdirection / Human Error (Salah Gerbang & Expired)": []
}

for r in data:
    if r["hasil_scan"] == "VALID":
        clusters["Kluster 1: Normal Visitor Check-in (Pola Sah)"].append(r)
    elif r["keterangan"] == "ALREADY_USED" or (r["status_tiket_db"] == "USED" and r["interval_scan"] == "Cepat_Kurang_1_mnt"):
        clusters["Kluster 2: Replay / Screenshot Sharing Fraud (Kecurangan Tiket Ganda)"].append(r)
    elif r["keterangan"] in ["TAMPERED_HMAC", "DEVICE_UNAUTHORIZED"] or r["validitas_hmac"] == "INVALID":
        clusters["Kluster 3: Forged / Tampered Ticket (Pemalsuan Signature QR)"].append(r)
    else:
        clusters["Kluster 4: Misdirection / Human Error (Salah Gerbang & Expired)"].append(r)

for name, rows in clusters.items():
    print(f"=== {name} ===")
    print(f"Jumlah: {len(rows)} ({len(rows)/len(data)*100:.1f}%)")
    keterangan = Counter([r["keterangan"] for r in rows])
    jam = Counter([r["kategori_waktu"] for r in rows])
    device = Counter([r["tipe_perangkat"] for r in rows])
    print(f"Detail Kasus: {dict(keterangan)}")
    print(f"Waktu Scan: {dict(jam)}")
    print(f"Perangkat: {dict(device)}")
    print()
