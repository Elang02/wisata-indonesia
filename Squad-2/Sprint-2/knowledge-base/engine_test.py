"""Mesin inferensi dan uji KB Squad 2 Sprint 2, Issue #7.

Membaca 03-rules.json, menjalankan forward chaining, mencatat working memory,
mencetak penjelasan aturan yang menyala, lalu menulis hasil-uji.txt.

Jalankan: python3 engine_test.py   (letakkan di folder yang sama dengan 03-rules.json)
Rekomendasi KB (SETUJUI, REVISI, TOLAK) bukan status database. Admin tetap pengambil keputusan akhir.
"""
import itertools
import json
import os
import re
import sys
from math import asin, cos, degrees, radians, sin, sqrt

HERE = os.path.dirname(os.path.abspath(__file__))
R_BUMI = 6371000.0
EXIST = (-7.9425, 112.9530)  # destinasi pembanding contoh, bukan data asli


def load_kb(path=None):
    with open(path or os.path.join(HERE, "03-rules.json"), encoding="utf-8") as f:
        return json.load(f)


KB = load_kb()


def haversine(a, b):
    """Jarak dalam meter, dibulatkan 1 desimal."""
    p1, l1, p2, l2 = map(radians, [a[0], a[1], b[0], b[1]])
    h = sin((p2 - p1) / 2) ** 2 + cos(p1) * cos(p2) * sin((l2 - l1) / 2) ** 2
    return round(2 * R_BUMI * asin(sqrt(h)), 1)


def fmt(v):
    if v is True: return "ya"
    if v is False: return "tidak"
    if v is None: return "tidak ada"
    return str(v)


def leaf(c, wm):
    v, op, x = wm.get(c["fact"]), c["op"], c["value"]
    if op == "eq": return v == x
    if op == "ne": return v != x
    if op == "in": return v in x
    if v is None: return False
    if op == "lte": return v <= x
    if op == "gt": return v > x
    raise ValueError(f"operator tidak dikenal: {op}")


def ev(node, wm):
    if "fact" in node: return leaf(node, wm)
    if "all" in node: return all(ev(n, wm) for n in node["all"])
    return any(ev(n, wm) for n in node["any"])


def describe(node, wm):
    """Teks kondisi dengan nilai sebenarnya di working memory. [OK] terpenuhi, [X] tidak terpenuhi."""
    if "fact" in node:
        v, op, x = wm.get(node["fact"]), node["op"], node["value"]
        mark = "[OK]" if leaf(node, wm) else "[X]"
        if op == "eq":
            return f"{node['fact']} = {fmt(v)} {mark}"
        sym = {"ne": "bukan", "lte": "<=", "gt": ">", "in": "salah satu dari"}[op]
        return f"{node['fact']} = {fmt(v)}, syarat {sym} {fmt(x)} {mark}"
    key = "all" if "all" in node else "any"
    glue = " DAN " if key == "all" else " ATAU "
    inner = glue.join(describe(n, wm) for n in node[key])
    return inner if len(node[key]) == 1 else "(" + inner + ")"


def run(facts, kb=None):
    """Forward chaining. Mengembalikan hasil lengkap termasuk working memory dan jejak aturan."""
    kb = kb or KB
    wm, log, fired, finals = {}, [], [], []
    for k, v in facts.items():
        wm[k] = v
        log.append(("input", k, v))
    seen, changed = set(), True
    while changed:
        changed = False
        for r in kb["rules"]:
            if r["id"] in seen: continue
            if ev(r, wm):
                seen.add(r["id"]); fired.append(r); changed = True
                for k, v in r["then"].items():
                    wm[k] = v; log.append((r["id"], k, v))
                for k, v in r.get("then_default", {}).items():
                    if k not in wm:
                        wm[k] = v; log.append((r["id"] + " default", k, v))
                if r["type"] == "akhir": finals.append(r)
    assert len(finals) == 1, f"harus tepat satu aturan akhir, dapat {[r['id'] for r in finals]}"
    return {"wm": wm, "log": log, "fired": fired, "final": finals[0], "facts": dict(facts)}


def explain(res):
    wm, fin = res["wm"], res["final"]
    out = [f"Rekomendasi KB : {wm['rekomendasi']} (cakupan: {wm['cakupan']}, CF {fin['cf']} biner)"]
    out.append("Status lokasi  : " + (wm.get("status_lokasi") or "tidak ada (jarak lebih dari 500 m)"))
    out.append("Aturan menyala : " + ", ".join(r["id"] for r in res["fired"]))
    out.append("Fakta awal     : " + "; ".join(f"{k} = {fmt(v)}" for k, v in res["facts"].items()))
    out.append("Kesimpulan berurutan di working memory:")
    for i, (src, k, v) in enumerate([x for x in res["log"] if x[0] != "input"], 1):
        out.append(f"  {i}. [{src}] {k} = {fmt(v)}")
    out.append("Penjelasan aturan:")
    for r in res["fired"]:
        out.append(f"  [{r['id']}] {r['name']} (CF {r['cf']}, sumber {', '.join(r['sources'])})")
        out.append("      JIKA  " + describe(r, wm))
        out.append("      MAKA  " + "; ".join(f"{k} = {fmt(v)}" for k, v in r["then"].items()))
        out.append("      ALASAN " + r["explain"])
    if fin.get("db_hint"):
        out.append("Catatan database (Sprint 1): " + fin["db_hint"])
    out.append("Rekomendasi ini bukan status database. Keputusan akhir ada di admin kurator.")
    return out


# ---------- kasus uji ----------
DOC_KEYS = ["ktp", "nib", "izin_pengelolaan", "sk_pokdarwis"]
BASE_DOCS = {f"{d}_{s}": True for d in DOC_KEYS for s in ("diunggah", "lolos_periksa")}
NO_NIB = dict(nib_diunggah=False, nib_lolos_periksa=False)
NO_SK = dict(sk_pokdarwis_diunggah=False, sk_pokdarwis_lolos_periksa=False)
NO_IZIN = dict(izin_pengelolaan_diunggah=False, izin_pengelolaan_lolos_periksa=False)
NO_DOCS = {k: False for k in BASE_DOCS}


def F(ptype, coord, antrean=None, nib_perlu=False, sk_perlu=False, **over):
    d = dict(BASE_DOCS); d.update(over)
    d.update(partner_type=ptype, nib_diperlukan=nib_perlu, sk_pokdarwis_diperlukan=sk_perlu)
    d["jarak_terdekat_m"] = haversine(coord, EXIST)
    if antrean: d["status_antrean_kurasi"] = antrean
    return d


LAT500 = EXIST[0] + degrees(500.0 / R_BUMI)
LAT5001 = EXIST[0] + degrees(500.1 / R_BUMI)
SAJA = "pengajuan_destinasi"
DOKM = "dokumen_mitra"
POT = "POTENTIAL_DUPLICATE"

# kode, deskripsi, koordinat, fakta, (rekomendasi, status_lokasi, cakupan)
CASES = [
 ("P1", "Attraction lokasi jauh, KTP dan bukti pengelolaan valid, NIB dan SK tidak berlaku",
   (-7.9190, 112.9500), F("attraction", (-7.9190, 112.9500), **NO_NIB, **NO_SK), ("SETUJUI", None, SAJA)),
 ("P2", "Attraction lokasi jauh, bukti hak pengelolaan tidak diunggah",
   (-7.9800, 112.9700), F("attraction", (-7.9800, 112.9700), **NO_IZIN, **NO_NIB, **NO_SK), ("REVISI", None, DOKM)),
 ("P3a", "Attraction sangat dekat (124,1 m), status antrean belum diisi sehingga default belum_ditinjau",
   (-7.9435, 112.9535), F("attraction", (-7.9435, 112.9535), **NO_NIB, **NO_SK), ("MENUNGGU_KURASI", POT, SAJA)),
 ("P3b", "Titik yang sama dengan P3a, admin mengonfirmasi duplikat",
   (-7.9435, 112.9535), F("attraction", (-7.9435, 112.9535), antrean="duplikat_terkonfirmasi", **NO_NIB, **NO_SK), ("TOLAK", POT, SAJA)),
 ("P4", "Attraction lokasi jauh, NIB dan SK Pokdarwis berlaku dan keduanya valid",
   (-7.9300, 112.9450), F("attraction", (-7.9300, 112.9450), nib_perlu=True, sk_perlu=True), ("SETUJUI", None, SAJA)),
 ("P5", "Attraction dikelola Pokdarwis, SK Pokdarwis tidak diunggah",
   (-7.9300, 112.9450), F("attraction", (-7.9300, 112.9450), sk_perlu=True, **NO_NIB, **NO_SK), ("REVISI", None, DOKM)),
 ("P6", "Attraction dalam 500 m, admin menyatakan destinasi berbeda (bukan_duplikat), dokumen lengkap",
   (-7.9400, 112.9520), F("attraction", (-7.9400, 112.9520), antrean="bukan_duplikat", nib_perlu=True, **NO_SK), ("SETUJUI", POT, SAJA)),
 ("P7", "Attraction dengan NIB berlaku tetapi NIB tidak lolos pemeriksaan",
   (-7.9600, 112.9400), F("attraction", (-7.9600, 112.9400), nib_perlu=True, nib_lolos_periksa=False, **NO_SK), ("REVISI", None, DOKM)),
 ("P8", "Attraction dengan NIB tidak berlaku, NIB terunggah tetapi tidak lolos, diabaikan",
   (-7.9100, 112.9600), F("attraction", (-7.9100, 112.9600), nib_lolos_periksa=False, **NO_SK), ("SETUJUI", None, SAJA)),
 ("P9", "tour_agent lokasi jauh tanpa dokumen, syarat dokumen belum ditentukan",
   (-7.9190, 112.9500), F("tour_agent", (-7.9190, 112.9500), **NO_DOCS), ("MENUNGGU_KURASI", None, DOKM)),
 ("P10", "accommodation dalam 500 m, admin menyatakan berbeda, tanpa dokumen",
   (-7.9400, 112.9520), F("accommodation", (-7.9400, 112.9520), antrean="bukan_duplikat", **NO_DOCS), ("MENUNGGU_KURASI", POT, DOKM)),
 ("P11", "transport sangat dekat, admin mengonfirmasi duplikat, tanpa dokumen",
   (-7.9435, 112.9535), F("transport", (-7.9435, 112.9535), antrean="duplikat_terkonfirmasi", **NO_DOCS), ("TOLAK", POT, SAJA)),
 ("T1", "Batas tepat 500,0 m, belum ditinjau",
   (LAT500, EXIST[1]), F("attraction", (LAT500, EXIST[1]), antrean="belum_ditinjau", **NO_NIB, **NO_SK), ("MENUNGGU_KURASI", POT, SAJA)),
 ("T2", "Batas 500,1 m",
   (LAT5001, EXIST[1]), F("attraction", (LAT5001, EXIST[1]), **NO_NIB, **NO_SK), ("SETUJUI", None, SAJA)),
 ("T3", "Dalam 500 m, admin meminta bukti lokasi",
   (-7.9450, 112.9545), F("attraction", (-7.9450, 112.9545), antrean="perlu_bukti", **NO_NIB, **NO_SK), ("REVISI", POT, SAJA)),
 ("T4", "Dalam 500 m, admin menyatakan berbeda, tetapi KTP tidak lolos pemeriksaan",
   (-7.9400, 112.9520), F("attraction", (-7.9400, 112.9520), antrean="bukan_duplikat", ktp_lolos_periksa=False, **NO_NIB, **NO_SK), ("REVISI", POT, DOKM)),
 ("A1", "Mitra yang sama, pengajuan destinasi pertama dikonfirmasi duplikat",
   (-7.9435, 112.9535), F("attraction", (-7.9435, 112.9535), antrean="duplikat_terkonfirmasi", **NO_NIB, **NO_SK), ("TOLAK", POT, SAJA)),
 ("A2", "Mitra yang sama dengan dokumen yang sama, pengajuan destinasi kedua di lokasi jauh",
   (-7.9190, 112.9500), F("attraction", (-7.9190, 112.9500), **NO_NIB, **NO_SK), ("SETUJUI", None, SAJA)),
]


def execute_cases():
    rows, seen, ok = [], set(), True
    for code, desc, coord, facts, (rek, st, cak) in CASES:
        res = run(facts)
        wm = res["wm"]
        good = wm["rekomendasi"] == rek and wm.get("status_lokasi") == st and wm["cakupan"] == cak
        if rek == "TOLAK":
            good = good and wm.get("akun_mitra_terdampak") is False
        seen |= {r["id"] for r in res["fired"]}
        ok &= good
        rows.append(dict(code=code, desc=desc, coord=coord, facts=facts, res=res, good=good,
                         expected=(rek, st, cak)))
    return rows, seen, ok


# ---------- uji menyeluruh dengan pembanding independen ----------
def oracle(pt, ktp, nib, izin, sk, nibp, skp, jarak, antr):
    if jarak <= 500:
        a = antr or "belum_ditinjau"
        if a == "belum_ditinjau": return ("MENUNGGU_KURASI", SAJA)
        if a == "duplikat_terkonfirmasi": return ("TOLAK", SAJA)
        if a == "perlu_bukti": return ("REVISI", SAJA)
    if pt == "attraction":
        lengkap = ktp and izin and (not nibp or nib) and (not skp or sk)
        return ("SETUJUI", SAJA) if lengkap else ("REVISI", DOKM)
    return ("MENUNGGU_KURASI", DOKM)


def exhaustive():
    n = 0
    states = [(2000, None), (500.1, None), (500.0, None), (500.0, "belum_ditinjau"),
              (500.0, "duplikat_terkonfirmasi"), (500.0, "perlu_bukti"), (500.0, "bukan_duplikat")]
    for pt in KB["sprint1_reference"]["partner_type"]:
        for ktp, nib, izin, sk in itertools.product([False, True], repeat=4):
            for nibp, skp in itertools.product([False, True], repeat=2):
                for jarak, antr in states:
                    f = dict(partner_type=pt, nib_diperlukan=nibp, sk_pokdarwis_diperlukan=skp,
                             jarak_terdekat_m=jarak,
                             ktp_diunggah=ktp, ktp_lolos_periksa=ktp, nib_diunggah=nib, nib_lolos_periksa=nib,
                             izin_pengelolaan_diunggah=izin, izin_pengelolaan_lolos_periksa=izin,
                             sk_pokdarwis_diunggah=sk, sk_pokdarwis_lolos_periksa=sk)
                    if antr: f["status_antrean_kurasi"] = antr
                    wm = run(f)["wm"]
                    got = (wm["rekomendasi"], wm["cakupan"])
                    exp = oracle(pt, ktp, nib, izin, sk, nibp, skp, jarak, antr)
                    assert got == exp, (pt, ktp, nib, izin, sk, nibp, skp, jarak, antr, got, exp)
                    near = jarak <= 500
                    if got[0] == "TOLAK":
                        assert near and antr == "duplikat_terkonfirmasi" and wm["akun_mitra_terdampak"] is False
                    if near and antr in (None, "belum_ditinjau"):
                        assert got[0] == "MENUNGGU_KURASI", "potensi duplikat tidak boleh langsung diputuskan"
                    if pt != "attraction":
                        assert got[0] != "SETUJUI" and got != ("REVISI", DOKM), "syarat dokumen belum ditentukan"
                    n += 1
    return n


# ---------- pemeriksaan struktur KB dan konsistensi file ----------
def check_kb():
    msgs = []
    ids = [r["id"] for r in KB["rules"]]
    assert ids == [f"R{i}" for i in range(1, len(ids) + 1)], "ID aturan tidak berurutan"
    assert 10 <= len(ids) <= 15, "jumlah aturan harus 10 sampai 15"
    for r in KB["rules"]:
        assert r["sources"] and all(s in KB["sources"] for s in r["sources"]), (r["id"], "sumber tidak dikenal")
        assert r["type"] in ("antara", "akhir")
        assert r["cf"] == 1.0
    used = {s for r in KB["rules"] for s in r["sources"]}
    assert used == set(KB["sources"]), f"sumber tidak dipakai: {set(KB['sources']) - used}"
    assert KB["sprint1_reference"]["partner_type"] == ["attraction", "tour_agent", "accommodation", "transport"]
    msgs.append(f"{len(ids)} aturan, ID berurutan, semua sumber dipakai, partner_type sesuai Sprint 1")
    return msgs


def check_files():
    msgs = []
    p1 = os.path.join(HERE, "01-tabel-aturan.md")
    if not os.path.exists(p1):
        return ["01-tabel-aturan.md tidak ada di folder ini, pemeriksaan konsistensi file dilewati"]
    t1 = open(p1, encoding="utf-8").read()
    rows = {}
    for line in t1.splitlines():
        m = re.match(r"^\| (R\d+) \| .* \| (Antara|Akhir) \| (S\d(?:, S\d)*) \|$", line)
        if m: rows[m.group(1)] = m.groups()[1:]
    assert list(rows) == [r["id"] for r in KB["rules"]], "ID di 01-tabel-aturan.md tidak sama dengan JSON"
    for r in KB["rules"]:
        jenis, src = rows[r["id"]]
        assert jenis.lower() == r["type"] and src.split(", ") == r["sources"], r["id"]
    msgs.append("01-tabel-aturan.md: ID, jenis, dan sumber sama dengan 03-rules.json")
    for name in ("02-rantai-aturan.md", "04-skenario-pengujian.md"):
        p = os.path.join(HERE, name)
        if os.path.exists(p):
            t = open(p, encoding="utf-8").read()
            miss = [r["id"] for r in KB["rules"] if not re.search(rf"\b{r['id']}\b", t)]
            assert not miss, f"{name} tidak menyebut {miss}"
            msgs.append(f"{name}: menyebut semua ID aturan")
    return msgs


def main():
    out = []
    out.append(f"HASIL UJI KB SQUAD 2 SPRINT 2 ISSUE #7")
    out.append("Dibuat oleh engine_test.py berdasarkan 03-rules.json")
    out.append("")
    out.append("1. STRUKTUR KB")
    for m in check_kb(): out.append("   " + m)
    out.append("   03-rules.json dapat dibaca sebagai JSON valid")
    out.append("")
    rows, seen, ok = execute_cases()
    out.append(f"2. KASUS UJI ({len(rows)} kasus)")
    for r in rows:
        wm = r["res"]["wm"]
        out.append(f"   {'LULUS' if r['good'] else 'GAGAL'} | {r['code']} | {r['facts']['partner_type']} | "
                   f"jarak={r['facts']['jarak_terdekat_m']} m | status_lokasi={wm.get('status_lokasi')} | "
                   f"aturan={','.join(x['id'] for x in r['res']['fired'])} | hasil={wm['rekomendasi']} | cakupan={wm['cakupan']}")
    allr = {r["id"] for r in KB["rules"]}
    out.append("   Cakupan aturan: " + ", ".join(sorted(seen, key=lambda x: int(x[1:]))) +
               ("  (semua aturan teruji)" if seen == allr else f"  TIDAK TERUJI: {sorted(allr - seen)}"))
    out.append("")
    n = exhaustive()
    out.append("3. UJI MENYELURUH")
    out.append(f"   {n} kombinasi (4 partner_type, 16 kombinasi dokumen, 4 kombinasi NIB dan SK berlaku, 7 keadaan lokasi dan antrean) cocok dengan pembanding independen")
    out.append("   Properti terjaga: potensi duplikat tidak pernah langsung ditolak, TOLAK hanya setelah duplikat_terkonfirmasi dan akun mitra tidak terdampak, tipe mitra tanpa syarat dokumen tidak pernah disetujui atau direvisi otomatis")
    out.append("")
    out.append("4. KONSISTENSI FILE")
    for m in check_files(): out.append("   " + m)
    out.append("")
    out.append("5. PENJELASAN PER KASUS")
    for r in rows:
        out.append("")
        out.append(f"--- {r['code']}: {r['desc']} ---")
        out.extend(explain(r["res"]))
    final = ok and seen == allr
    out.append("")
    out.append("SEMUA LULUS" if final else "ADA MASALAH")
    text = "\n".join(out) + "\n"
    print(text)
    with open(os.path.join(HERE, "hasil-uji.txt"), "w", encoding="utf-8") as f:
        f.write(text)
    sys.exit(0 if final else 1)


if __name__ == "__main__":
    main()
