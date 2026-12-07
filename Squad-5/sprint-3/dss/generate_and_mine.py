import csv
import math
import random
from collections import Counter

# Set seed for reproducible exact dataset
random.seed(42)

destinations = ["DEST-BOROBUDUR", "DEST-BROMO", "DEST-KELIMUTU", "DEST-TOBA"]
gates = ["Gerbang_Utama", "Gerbang_Timur", "Gerbang_Barat", "Gerbang_VIP"]
devices = ["Handheld_Scanner", "Turnstile_Gate", "Mobile_Petugas", "Aplikasi_Tidak_Dikenal"]

rows = []

# Generate 120 realistic log rows:
# Distribution:
# ~70 Valid entries (normal visitors during operating hours, official devices, valid HMAC, active status, matching gate)
# ~50 Failed entries:
#   - 14 HMAC Invalid (tampered / forged QR)
#   - 16 Already Used (duplicate scan / screenshot reuse)
#   - 10 Wrong Location (visitor went to wrong gate/destination)
#   - 7 Expired Date (visit date passed)
#   - 3 Unauthorized Device (unknown device scanning)

# 1. 70 Valid scans
for i in range(1, 71):
    scan_id = f"SCN-{i:03d}"
    tkt_id = f"TKT-{random.randint(100, 499)}"
    dest = random.choice(destinations)
    gate = random.choice(gates[:3])
    # Operating hours: morning 07:00-11:59 or afternoon 12:00-17:00
    is_morning = random.choice([True, False])
    hour = random.randint(7, 11) if is_morning else random.randint(12, 16)
    minute = random.randint(0, 59)
    jam_scan = f"{hour:02d}:{minute:02d}"
    kategori_waktu = "Pagi" if hour < 12 else "Siang_Sore"
    device = random.choice(["Handheld_Scanner", "Turnstile_Gate", "Mobile_Petugas"])
    hmac = "VALID"
    db_status = "ACTIVE"
    lokasi = "SESUAI"
    interval = random.choice(["Normal_1_sd_60_mnt", "Pertama_Hari_Ini"])
    hasil = "VALID"
    alasan = "NONE"
    rows.append({
        "scan_id": scan_id,
        "ticket_id": tkt_id,
        "destination_id": dest,
        "jam_scan": jam_scan,
        "kategori_waktu": kategori_waktu,
        "gerbang": gate,
        "tipe_perangkat": device,
        "validitas_hmac": hmac,
        "status_tiket_db": db_status,
        "kesesuaian_lokasi": lokasi,
        "interval_scan": interval,
        "hasil_scan": hasil,
        "keterangan": alasan
    })

# 2. 14 Tampered / HMAC Invalid
for i in range(71, 85):
    scan_id = f"SCN-{i:03d}"
    tkt_id = f"TKT-FAKE-{random.randint(500, 999)}"
    dest = random.choice(destinations)
    gate = random.choice(gates)
    hour = random.choice([random.randint(6, 17), random.randint(18, 23)])
    minute = random.randint(0, 59)
    jam_scan = f"{hour:02d}:{minute:02d}"
    kategori_waktu = "Pagi" if hour < 12 else ("Siang_Sore" if hour < 18 else "Malam_Tutup")
    device = random.choice(["Aplikasi_Tidak_Dikenal", "Mobile_Petugas", "Handheld_Scanner"])
    hmac = "INVALID"
    db_status = random.choice(["ACTIVE", "NOT_FOUND"])
    lokasi = random.choice(["SESUAI", "SALAH_LOKASI"])
    interval = "Cepat_Kurang_1_mnt" if random.random() < 0.5 else "Normal_1_sd_60_mnt"
    hasil = "GAGAL"
    alasan = "TAMPERED_HMAC"
    rows.append({
        "scan_id": scan_id,
        "ticket_id": tkt_id,
        "destination_id": dest,
        "jam_scan": jam_scan,
        "kategori_waktu": kategori_waktu,
        "gerbang": gate,
        "tipe_perangkat": device,
        "validitas_hmac": hmac,
        "status_tiket_db": db_status,
        "kesesuaian_lokasi": lokasi,
        "interval_scan": interval,
        "hasil_scan": hasil,
        "keterangan": alasan
    })

# 3. 16 Already Used (Duplicate scan / screenshot sharing)
for i in range(85, 101):
    scan_id = f"SCN-{i:03d}"
    tkt_id = f"TKT-{random.randint(100, 499)}"
    dest = random.choice(destinations)
    gate = random.choice(gates)
    hour = random.randint(8, 16)
    minute = random.randint(0, 59)
    jam_scan = f"{hour:02d}:{minute:02d}"
    kategori_waktu = "Pagi" if hour < 12 else "Siang_Sore"
    device = random.choice(["Handheld_Scanner", "Turnstile_Gate", "Mobile_Petugas"])
    hmac = "VALID"
    db_status = "USED"
    lokasi = "SESUAI"
    interval = "Cepat_Kurang_1_mnt"  # Duplicate scan attempts happen rapidly!
    hasil = "GAGAL"
    alasan = "ALREADY_USED"
    rows.append({
        "scan_id": scan_id,
        "ticket_id": tkt_id,
        "destination_id": dest,
        "jam_scan": jam_scan,
        "kategori_waktu": kategori_waktu,
        "gerbang": gate,
        "tipe_perangkat": device,
        "validitas_hmac": hmac,
        "status_tiket_db": db_status,
        "kesesuaian_lokasi": lokasi,
        "interval_scan": interval,
        "hasil_scan": hasil,
        "keterangan": alasan
    })

# 4. 10 Wrong Location (Destination / Gate Mismatch)
for i in range(101, 111):
    scan_id = f"SCN-{i:03d}"
    tkt_id = f"TKT-{random.randint(100, 499)}"
    dest = random.choice(destinations)
    gate = random.choice(gates)
    hour = random.randint(8, 15)
    minute = random.randint(0, 59)
    jam_scan = f"{hour:02d}:{minute:02d}"
    kategori_waktu = "Pagi" if hour < 12 else "Siang_Sore"
    device = random.choice(["Handheld_Scanner", "Turnstile_Gate"])
    hmac = "VALID"
    db_status = "ACTIVE"
    lokasi = "SALAH_LOKASI"
    interval = "Normal_1_sd_60_mnt"
    hasil = "GAGAL"
    alasan = "WRONG_GATE"
    rows.append({
        "scan_id": scan_id,
        "ticket_id": tkt_id,
        "destination_id": dest,
        "jam_scan": jam_scan,
        "kategori_waktu": kategori_waktu,
        "gerbang": gate,
        "tipe_perangkat": device,
        "validitas_hmac": hmac,
        "status_tiket_db": db_status,
        "kesesuaian_lokasi": lokasi,
        "interval_scan": interval,
        "hasil_scan": hasil,
        "keterangan": alasan
    })

# 5. 7 Expired Date
for i in range(111, 118):
    scan_id = f"SCN-{i:03d}"
    tkt_id = f"TKT-{random.randint(100, 499)}"
    dest = random.choice(destinations)
    gate = random.choice(gates)
    hour = random.randint(9, 14)
    minute = random.randint(0, 59)
    jam_scan = f"{hour:02d}:{minute:02d}"
    kategori_waktu = "Pagi" if hour < 12 else "Siang_Sore"
    device = random.choice(["Handheld_Scanner", "Turnstile_Gate"])
    hmac = "VALID"
    db_status = "EXPIRED"
    lokasi = "SESUAI"
    interval = "Pertama_Hari_Ini"
    hasil = "GAGAL"
    alasan = "EXPIRED_DATE"
    rows.append({
        "scan_id": scan_id,
        "ticket_id": tkt_id,
        "destination_id": dest,
        "jam_scan": jam_scan,
        "kategori_waktu": kategori_waktu,
        "gerbang": gate,
        "tipe_perangkat": device,
        "validitas_hmac": hmac,
        "status_tiket_db": db_status,
        "kesesuaian_lokasi": lokasi,
        "interval_scan": interval,
        "hasil_scan": hasil,
        "keterangan": alasan
    })

# 6. 3 Unauthorized Device / Off-hours Scan
for i in range(118, 121):
    scan_id = f"SCN-{i:03d}"
    tkt_id = f"TKT-{random.randint(100, 499)}"
    dest = random.choice(destinations)
    gate = "Gerbang_Utama"
    hour = random.choice([20, 22, 23])
    minute = random.randint(0, 59)
    jam_scan = f"{hour:02d}:{minute:02d}"
    kategori_waktu = "Malam_Tutup"
    device = "Aplikasi_Tidak_Dikenal"
    hmac = "VALID"
    db_status = "ACTIVE"
    lokasi = "SESUAI"
    interval = "Cepat_Kurang_1_mnt"
    hasil = "GAGAL"
    alasan = "DEVICE_UNAUTHORIZED"
    rows.append({
        "scan_id": scan_id,
        "ticket_id": tkt_id,
        "destination_id": dest,
        "jam_scan": jam_scan,
        "kategori_waktu": kategori_waktu,
        "gerbang": gate,
        "tipe_perangkat": device,
        "validitas_hmac": hmac,
        "status_tiket_db": db_status,
        "kesesuaian_lokasi": lokasi,
        "interval_scan": interval,
        "hasil_scan": hasil,
        "keterangan": alasan
    })

# Save CSV
csv_path = "c:/Users/User/wisata-indonesia/Squad-5/sprint-3/dss/dataset_log_pemindaian_tiket.csv"
fieldnames = list(rows[0].keys())
with open(csv_path, mode="w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)

print(f"Generated {len(rows)} rows to {csv_path}")

# ==============================================================================
# PERHITUNGAN ENTROPY & INFORMATION GAIN
# Target: hasil_scan (VALID vs GAGAL)
# ==============================================================================

def entropy(labels):
    n = len(labels)
    if n == 0:
        return 0.0
    counts = Counter(labels)
    ent = 0.0
    for count in counts.values():
        p = count / n
        if p > 0:
            ent -= p * math.log2(p)
    return ent

total_labels = [r["hasil_scan"] for r in rows]
s_entropy = entropy(total_labels)
n_total = len(total_labels)
counts_target = Counter(total_labels)

print(f"\n--- TOTAL DATASET ---")
print(f"Total Baris (S): {n_total}")
print(f"Distribusi Target: VALID = {counts_target['VALID']}, GAGAL = {counts_target['GAGAL']}")
print(f"Entropy Total H(S): {s_entropy:.4f}")

attributes_to_test = [
    "validitas_hmac",
    "status_tiket_db",
    "kesesuaian_lokasi",
    "interval_scan",
    "tipe_perangkat",
    "kategori_waktu",
    "gerbang"
]

results = []

for attr in attributes_to_test:
    subsets = {}
    for r in rows:
        val = r[attr]
        if val not in subsets:
            subsets[val] = []
        subsets[val].append(r["hasil_scan"])
    
    # Calculate conditional entropy
    h_s_a = 0.0
    details = []
    for val, val_labels in subsets.items():
        sub_n = len(val_labels)
        sub_ent = entropy(val_labels)
        weight = sub_n / n_total
        h_s_a += weight * sub_ent
        c = Counter(val_labels)
        details.append({
            "nilai": val,
            "jumlah": sub_n,
            "valid": c.get("VALID", 0),
            "gagal": c.get("GAGAL", 0),
            "entropy": sub_ent
        })
    
    gain = s_entropy - h_s_a
    results.append({
        "atribut": attr,
        "entropy_kondisional": h_s_a,
        "information_gain": gain,
        "detail": details
    })

# Sort by Information Gain descending
results.sort(key=lambda x: x["information_gain"], reverse=True)

print("\n--- PERINGKAT INFORMATION GAIN (SELEKSI ATRIBUT M2) ---")
for idx, res in enumerate(results, 1):
    print(f"{idx}. {res['atribut']:<20} | Entropy: {res['entropy_kondisional']:.4f} | Info Gain: {res['information_gain']:.4f}")

