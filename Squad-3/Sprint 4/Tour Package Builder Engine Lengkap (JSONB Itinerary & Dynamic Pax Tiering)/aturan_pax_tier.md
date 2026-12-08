# Aturan Dynamic Pax Tiering

| Tier | Rentang Pax | Diskon | Catatan |
|------|-------------|--------|---------|
| 1 | 1 – 2 | 0% | harga normal |
| 2 | 3 – 5 | 5% | grup kecil |
| 3 | 6 – 10 | 10% | 1–2 mobil |
| 4 | 11 – 20 | 15% | grup menengah |
| 5 | 21 – 40 | 20% | rombongan |

## Rumus
```
biaya_per_pax   = Σ biaya per_pax + (Σ biaya per_group × jumlah_unit) / pax
jumlah_unit     = ceil(pax / capacity)          // jika capacity diisi, selain itu 1
harga_per_pax   = ceil( biaya_per_pax × (1 + margin%) × (1 − diskon%) / 1000 ) × 1000
total_harga     = harga_per_pax × pax
```

## Aturan validasi tier
1. Tier pertama harus mulai dari 1 pax.
2. Rentang tidak boleh tumpang tindih dan tidak boleh ada celah.
3. Diskon 0 s/d < 100%.
4. Pax di luar rentang tier tertinggi ditolak.

Data mentah: [`data/pax_tier.json`](../data/pax_tier.json) · Simulasi pax 1–40: [`data/hasil_simulasi_harga.csv`](../data/hasil_simulasi_harga.csv)
