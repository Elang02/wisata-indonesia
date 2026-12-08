(function () {
  "use strict";

  const { TIER_META, TIER_IMAGES } = window.NusantaraBundleData;
  const { CRITERIA, PROFILES, normalizeWeights, rankOptions, calculateBundlePricing } = window.SpkEngine;
  const {
    rp,
    esc,
    closeTopLayer,
    runViewTransition,
    setCollapsibleState,
    attachDialogLightDismiss,
    initAnchoredPopovers,
    loadPackagesState,
    loadBundlesState,
    saveBundleRecord,
  } = window.NusantaraShared;

  const CRITERIA_COLORS = ["#12352b", "#147a4c", "#e59412", "#4338ca", "#0f6e6e"];
  const STAR_SVG = `<svg class="star-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  const CHECK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;

  const state = {
    packages: [],
    packageId: "",
    optionId: "",
    tripType: "open_trip",
    departureDate: "2026-12-15",
    pax: 2,
    sortBy: "default",
    profileId: "seimbang",
    weights: { ...PROFILES.seimbang.weights },
    spkApplied: false,
    showItinerary: false,
    showDrawer: false,
    showWeights: false,
    showMatrix: false,
    showMobileFolio: false,
    bundlesCount: 0,
    compareOptionId: "",
  };
  let floatingToastTimer = null;

  function safeVtKey(id) {
    return String(id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(-12);
  }

  function renderNavHistoryBadge() {
    const badge = document.getElementById("nav-history-badge");
    if (!badge) return;
    badge.textContent = String(state.bundlesCount);
    badge.classList.toggle("empty", state.bundlesCount === 0);
  }

  function showFloatingToast(html) {
    const el = document.getElementById("floating-toast");
    if (!el) return;
    el.innerHTML = `<div class="floating-toast-content">${html}</div><button type="button" class="floating-toast-close" aria-label="Tutup notifikasi">&times;</button>`;
    el.classList.remove("hidden");
    const closeBtn = el.querySelector(".floating-toast-close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => el.classList.add("hidden"));
    }
    if (floatingToastTimer) clearTimeout(floatingToastTimer);
    floatingToastTimer = setTimeout(() => {
      el.classList.add("hidden");
    }, 6500);
  }

  function currentPackage() {
    return state.packages.find((p) => p.package_id === state.packageId) || state.packages[0];
  }

  function computeSpearman(ranked) {
    const n = ranked.length;
    if (n < 2) return 1.0;
    const d2 = ranked.reduce((s, r) => s + Math.pow(r.saw_rank - r.topsis_rank, 2), 0);
    return 1.0 - (6.0 * d2) / (n * (n * n - 1));
  }

  function computeContributions(options, rawWeights) {
    const active = options.filter((o) => o.is_active !== false);
    if (!active.length) return new Map();
    const w = normalizeWeights(rawWeights);
    const minPrice = Math.min(...active.map((o) => o.base_price_per_night));
    const maxComfort = Math.max(...active.map((o) => o.comfort_score));
    const maxRating = Math.max(...active.map((o) => o.rating_avg));
    const minDist = Math.min(...active.map((o) => o.distance_km));
    const maxStock = Math.max(...active.map((o) => o.availability_score));

    const map = new Map();
    for (const o of active) {
      map.set(o.option_id, [
        w.C1 * (o.base_price_per_night > 0 ? minPrice / o.base_price_per_night : 0),
        w.C2 * (maxComfort > 0 ? o.comfort_score / maxComfort : 0),
        w.C3 * (maxRating > 0 ? o.rating_avg / maxRating : 0),
        w.C4 * (o.distance_km > 0 ? minDist / o.distance_km : 0),
        w.C5 * (maxStock > 0 ? o.availability_score / maxStock : 0),
      ]);
    }
    return map;
  }

  function getSortedOptions(pkg) {
    const ranked = rankOptions(pkg.options, state.weights);
    if (state.sortBy === "price_asc") {
      return ranked.toSorted((a, b) => a.upgrade_surcharge_per_night - b.upgrade_surcharge_per_night);
    }
    if (state.sortBy === "rating_desc") {
      return ranked.toSorted((a, b) => b.rating_avg - a.rating_avg);
    }
    if (state.sortBy === "spk") return ranked;
    const order = { standard_homestay: 1, deluxe_homestay: 2, glamping_dome: 3, eco_villa: 4 };
    return ranked.toSorted((a, b) => (order[a.tier] || 9) - (order[b.tier] || 9));
  }

  function currentOption(sorted) {
    const found = sorted.find((o) => o.option_id === state.optionId);
    if (found) return found;
    const def = sorted.find((o) => o.is_default) || sorted[0];
    if (def) state.optionId = def.option_id;
    return def;
  }

  function renderSwitcher(pkg) {
    const sw = document.getElementById("pkg-switcher");
    sw.innerHTML = state.packages
      .map((p) => `<option value="${esc(p.package_id)}" ${p.package_id === pkg.package_id ? "selected" : ""}>${esc(p.title)}</option>`)
      .join("");
  }

  function renderBanner(pkg) {
    const nights = Math.max(1, pkg.duration_days - 1);
    document.getElementById("banner-title").textContent = pkg.title;
    document.getElementById("banner-meta").textContent =
      `${pkg.region} · ${pkg.duration_days}H${nights}M · Mulai ${rp(pkg.base_price)}/pax`;
    document.getElementById("banner-policy").textContent = pkg.cancellation_policy || "";

    const img = document.getElementById("banner-img");
    img.src = pkg.image || "assets/img/photo-f42026461-960.jpg";
    img.alt = pkg.image_alt || pkg.title;

    const itPanel = document.getElementById("itinerary-panel");
    const itBtn = document.getElementById("btn-toggle-itinerary");
    itBtn.textContent = state.showItinerary ? "Tutup Jadwal" : "Lihat Jadwal";
    setCollapsibleState(itPanel, state.showItinerary, itBtn);

    document.getElementById("itinerary-grid").innerHTML = (pkg.itinerary || [])
      .map(
        (item) => `
      <div class="itinerary-item">
        <span class="itinerary-time">H${item.day} · ${esc(item.time)}</span>
        <span>${esc(item.activity)}</span>
      </div>`
      )
      .join("");
  }

  function renderTripConfig(pkg) {
    document.querySelectorAll("[data-trip]").forEach((b) => {
      b.classList.toggle("active", b.dataset.trip === state.tripType);
    });
    document.getElementById("pax-display").textContent = `${state.pax} pax`;
    document.getElementById("pax-minus").disabled = state.pax <= (pkg.min_pax || 1);
    document.getElementById("pax-plus").disabled = state.pax >= (pkg.max_pax || 20);

    const discPill = document.getElementById("pax-disc-pill");
    const meterFill = document.getElementById("pax-meter-fill");
    const meterText = document.getElementById("pax-meter-text");
    const pct = Math.min(100, Math.round((state.pax / 10) * 100));

    if (meterFill) {
      meterFill.style.width = `${pct}%`;
      meterFill.classList.toggle("tier-5", state.pax >= 6 && state.pax < 10);
      meterFill.classList.toggle("tier-10", state.pax >= 10);
    }

    if (state.pax >= 10) {
      discPill.textContent = "Diskon 10%";
      discPill.classList.remove("hidden");
      if (meterText) meterText.textContent = "Diskon rombongan maksimal 10% aktif untuk paket dasar.";
    } else if (state.pax >= 6) {
      discPill.textContent = "Diskon 5%";
      discPill.classList.remove("hidden");
      if (meterText) meterText.textContent = `Diskon 5% aktif! Tambah ${10 - state.pax} pax lagi untuk diskon 10%.`;
    } else {
      discPill.classList.add("hidden");
      if (meterText) meterText.textContent = `Tambah ${6 - state.pax} pax lagi untuk membuka diskon rombongan 5%.`;
    }

    document.querySelectorAll("[data-sort]").forEach((b) => {
      b.classList.toggle("active", b.dataset.sort === state.sortBy);
    });
  }

  function renderStays(pkg, sorted, selected) {
    const nights = Math.max(1, pkg.duration_days - 1);
    const appliedBanner = document.getElementById("spk-applied-banner");
    if (state.spkApplied) {
      const profName = PROFILES[state.profileId] ? PROFILES[state.profileId].name : "Kustom";
      document.getElementById("spk-applied-text").textContent =
        `Rekomendasi SPK aktif (${profName} · SAW & TOPSIS)`;
      appliedBanner.classList.remove("hidden");
    } else {
      appliedBanner.classList.add("hidden");
    }

    const host = document.getElementById("stay-cards");
    if (!sorted.length) {
      host.innerHTML = `<div class="drawer-box"><p class="field-hint" style="margin:0;">Belum ada opsi penginapan aktif pada paket ini.</p></div>`;
      return;
    }

    const contribMap = computeContributions(pkg.options, state.weights);

    host.innerHTML = sorted
      .map((opt, idx) => {
        const tierInfo = TIER_META[opt.tier] || { label: opt.tier };
        const imgInfo = TIER_IMAGES[opt.tier] || TIER_IMAGES.standard_homestay;
        const roomsNeeded = Math.max(1, Math.ceil(state.pax / opt.capacity_pax));
        const enoughStock = opt.available_stock >= roomsNeeded;
        const isSelected = selected && opt.option_id === selected.option_id;
        const lowStock = enoughStock && opt.available_stock <= 3;

        const priceMain =
          opt.upgrade_surcharge_per_night === 0
            ? "Termasuk paket"
            : `+${rp(opt.upgrade_surcharge_per_night)}/mlm`;
        const priceSub = `${roomsNeeded} kmr · ${nights} mlm · maks ${opt.capacity_pax} pax`;

        const stockBadge = !enoughStock
          ? `<span class="mini-tag danger">Stok kurang (${opt.available_stock}/${roomsNeeded})</span>`
          : lowStock
            ? `<span class="mini-tag marigold">Sisa ${opt.available_stock} kamar</span>`
            : `<span class="mini-tag">Stok ${opt.available_stock}</span>`;

        const discountBadge =
          !opt.is_default && opt.upgrade_surcharge_per_night > 0
            ? `<span class="mini-tag green">Potongan upgrade 5%</span>`
            : "";

        const spkTag =
          state.spkApplied && opt.saw_rank === 1
            ? `<span class="mini-tag teal mono-data">SPK #1 · ${opt.saw_score.toFixed(4)}</span>`
            : "";

        const shares = contribMap.get(opt.option_id) || [0, 0, 0, 0, 0];
        const miniSegHtml = shares
          .map((val, i) => `<div style="width:${(val * 100).toFixed(1)}%;background:${CRITERIA_COLORS[i]};"></div>`)
          .join("");

        const lazyAttr = idx >= 2 ? ' loading="lazy"' : "";

        return `
      <article class="stay-card ${isSelected ? "selected" : ""} ${!enoughStock ? "out-of-stock" : ""}" style="view-transition-name: stay-${safeVtKey(opt.option_id)};" data-opt-id="${esc(opt.option_id)}" role="radio" aria-checked="${isSelected}" tabindex="0">
        <div class="stay-thumb">
          <img src="${esc(imgInfo.src500 || imgInfo.src)}" width="240" height="180" alt="${esc(imgInfo.alt)}"${lazyAttr} decoding="async" />
        </div>
        <div class="stay-body">
          <div>
            <div class="stay-top-row">
              <div>
                <div class="stay-badges">
                  <span class="mini-tag">${esc(tierInfo.label)}</span>
                  ${discountBadge}
                  ${spkTag}
                </div>
                <div class="stay-title">${esc(opt.accommodation_name)}</div>
              </div>
              <span class="badge-rating num-tabular" style="border:1px solid var(--border);">${STAR_SVG} ${Number(opt.rating_avg).toFixed(2)}</span>
            </div>
            <div class="stay-specs num-tabular">
              <span>${esc(opt.room_name)}</span>
              <span>·</span>
              <span>${Number(opt.distance_km).toFixed(1)} km</span>
              ${stockBadge}
            </div>
            <div class="stay-facilities">${(opt.facilities || []).join(" · ")}</div>
            <div class="stay-contrib-mini" title="Komposisi nilai 5 kriteria SPK (${opt.saw_score.toFixed(4)})">${miniSegHtml}</div>
          </div>

          <div class="stay-bottom-row">
            <div class="stay-price num-tabular">
              <strong>${priceMain}</strong>
              <span>${esc(priceSub)}</span>
            </div>
            <div class="stay-card-actions">
              ${!isSelected && selected ? `<button type="button" class="btn-outline" style="height:32px;padding:0 10px;font-size:12px;" data-compare-id="${esc(opt.option_id)}">Bandingkan</button>` : ""}
              <span class="radio-pill">${isSelected ? `${CHECK_SVG} Dipilih` : "Pilih"}</span>
            </div>
          </div>
        </div>
      </article>`;
      })
      .join("");
  }

  function renderFolio(pkg, opt) {
    if (!opt) return;
    const pricing = calculateBundlePricing(pkg, opt, state.pax, state.tripType);
    const tierInfo = TIER_META[opt.tier] || { label: opt.tier };

    document.getElementById("summary-tier").textContent = tierInfo.label;
    document.getElementById("sum-pkg").textContent = pkg.title;
    document.getElementById("sum-acc").textContent = `${opt.accommodation_name} (${opt.room_name})`;
    document.getElementById("sum-rooms").textContent = `${pricing.rooms_needed} kamar · ${pricing.nights} mlm`;

    document.getElementById("sum-base-label").textContent =
      `Paket (${pricing.pax} pax x ${rp(pricing.unit_package_price)})`;
    document.getElementById("sum-base-val").textContent = rp(pricing.base_package_subtotal);

    document.getElementById("row-pax-disc").classList.toggle("hidden", pricing.pax_discount === 0);
    document.getElementById("sum-pax-disc-label").textContent =
      `Diskon Rombongan (${Math.round(pricing.pax_discount_rate * 100)}%)`;
    document.getElementById("sum-pax-disc-val").textContent = `-${rp(pricing.pax_discount)}`;

    document.getElementById("sum-upg-label").textContent =
      `Upgrade (${pricing.rooms_needed} kmr x ${pricing.nights} mlm)`;
    document.getElementById("sum-upg-val").textContent = rp(pricing.upgrade_subtotal);

    document.getElementById("row-bundle-disc").classList.toggle("hidden", pricing.upgrade_bundle_discount === 0);
    document.getElementById("sum-bundle-disc-val").textContent = `-${rp(pricing.upgrade_bundle_discount)}`;

    document.getElementById("sum-total").textContent = rp(pricing.grand_total);
    document.getElementById("sum-per-pax").textContent = `${rp(pricing.per_pax_estimate)} / pax`;
    document.getElementById("mobile-total").textContent = rp(pricing.grand_total);

    const stockAlert = document.getElementById("stock-alert");
    const saveBtn = document.getElementById("btn-save-bundle");
    const mobBtn = document.getElementById("btn-mobile-save");
    if (!pricing.has_stock) {
      stockAlert.textContent = `Stok (${pricing.available_stock}) kurang dari kebutuhan (${pricing.rooms_needed} kamar).`;
      stockAlert.classList.remove("hidden");
      saveBtn.disabled = true;
      mobBtn.disabled = true;
    } else {
      stockAlert.classList.add("hidden");
      saveBtn.disabled = false;
      mobBtn.disabled = false;
    }

    const mobileFolioModal = document.getElementById("mobile-folio-modal");
    const mobileFolioBody = document.getElementById("mobile-folio-body");
    if (mobileFolioModal && mobileFolioBody) {
      if (state.showMobileFolio) {
        mobileFolioBody.innerHTML = `
          <dl class="folio-facts">
            <div><dt>Paket</dt><dd>${esc(pkg.title)}</dd></div>
            <div><dt>Penginapan</dt><dd>${esc(opt.accommodation_name)} (${esc(opt.room_name)})</dd></div>
            <div><dt>Kamar &amp; Malam</dt><dd class="mono-data">${pricing.rooms_needed} kamar · ${pricing.nights} mlm</dd></div>
          </dl>
          ${!pricing.has_stock ? `<div class="inline-alert">Stok (${pricing.available_stock}) kurang dari kebutuhan (${pricing.rooms_needed} kamar).</div>` : ""}
          <div class="folio-ledger">
            <div class="ledger-row">
              <span>Paket (${pricing.pax} pax x ${rp(pricing.unit_package_price)})</span>
              <span class="num-tabular">${rp(pricing.base_package_subtotal)}</span>
            </div>
            ${pricing.pax_discount > 0 ? `<div class="ledger-row savings"><span>Diskon Rombongan (${Math.round(pricing.pax_discount_rate * 100)}%)</span><span class="num-tabular">-${rp(pricing.pax_discount)}</span></div>` : ""}
            <div class="ledger-row">
              <span>Upgrade (${pricing.rooms_needed} kmr x ${pricing.nights} mlm)</span>
              <span class="num-tabular">${rp(pricing.upgrade_subtotal)}</span>
            </div>
            ${pricing.upgrade_bundle_discount > 0 ? `<div class="ledger-row savings"><span>Potongan 5% biaya upgrade kamar</span><span class="num-tabular">-${rp(pricing.upgrade_bundle_discount)}</span></div>` : ""}
          </div>
          <div class="folio-total">
            <div>
              <span class="field-label">Total Estimasi</span>
              <div class="field-hint mono-data">${rp(pricing.per_pax_estimate)} / pax</div>
            </div>
            <strong class="num-tabular">${rp(pricing.grand_total)}</strong>
          </div>`;
        if (!mobileFolioModal.open) mobileFolioModal.showModal();
      } else if (mobileFolioModal.open) {
        closeTopLayer(mobileFolioModal);
      }
    }
  }

  function ensureDrawerSlidersBuilt() {
    const slidersEl = document.getElementById("drawer-sliders");
    if (slidersEl.dataset.built === "1") return;
    slidersEl.innerHTML = CRITERIA.map((c) => {
      return `
      <div class="slider-item">
        <label for="dsl-${c.key}"><span>${c.key} ${esc(c.label)}</span><strong data-weight-pct="${c.key}">20%</strong></label>
        <input id="dsl-${c.key}" type="range" min="5" max="60" step="5" value="${Math.round(state.weights[c.key] * 100)}" data-dweight="${c.key}" />
      </div>`;
    }).join("");
    slidersEl.dataset.built = "1";
  }

  function syncSliderDisplay(syncRangeInputs) {
    const normW = normalizeWeights(state.weights);
    for (const c of CRITERIA) {
      const pct = Math.round(normW[c.key] * 100);
      const pctEl = document.querySelector(`[data-weight-pct="${c.key}"]`);
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (syncRangeInputs) {
        const inp = document.getElementById(`dsl-${c.key}`);
        if (inp) inp.value = String(Math.round(state.weights[c.key] * 100));
      }
    }
  }

  function renderDrawer(pkg, { syncInputs = true } = {}) {
    const drawer = document.getElementById("spk-drawer");
    if (!state.showDrawer) {
      if (drawer.open) closeTopLayer(drawer);
      return;
    }

    document.getElementById("drawer-profiles").innerHTML = Object.values(PROFILES)
      .map(
        (pr) => `
      <button type="button" class="filter-pill ${state.profileId === pr.id ? "active" : ""}" data-drawer-profile="${esc(pr.id)}">
        ${esc(pr.name)}
      </button>`
      )
      .join("");

    const weightsWrap = document.getElementById("drawer-weights-wrap");
    const toggleWeightsBtn = document.getElementById("btn-toggle-weights");
    toggleWeightsBtn.textContent = state.showWeights ? "Sembunyikan Bobot" : "Atur Bobot Manual";
    setCollapsibleState(weightsWrap, state.showWeights, toggleWeightsBtn);

    ensureDrawerSlidersBuilt();
    syncSliderDisplay(syncInputs);

    const ranked = rankOptions(pkg.options, state.weights);
    const contribMap = computeContributions(pkg.options, state.weights);
    const spearman = computeSpearman(ranked);
    document.getElementById("drawer-spearman").textContent = `Spearman: ${spearman.toFixed(4)}`;

    document.getElementById("drawer-rank-list").innerHTML = ranked
      .map((o) => {
        const tierInfo = TIER_META[o.tier] || { label: o.tier };
        const priceTxt = o.upgrade_surcharge_per_night === 0 ? "Termasuk paket" : `+${rp(o.upgrade_surcharge_per_night)}/mlm`;
        const shares = contribMap.get(o.option_id) || [0, 0, 0, 0, 0];
        const segHtml = shares
          .map((val, idx) => `<div style="width:${(val * 100).toFixed(1)}%;background:${CRITERIA_COLORS[idx]};"></div>`)
          .join("");
        return `
      <div class="spk-rank-item ${o.saw_rank === 1 ? "top-pick" : ""}">
        <div class="spk-rank-top">
          <div>
            <strong>#${o.saw_rank} ${esc(o.accommodation_name)}</strong>
            <div class="field-hint">${esc(o.room_name)} · ${esc(tierInfo.label)} · ${priceTxt}</div>
          </div>
          <span class="mono-data" style="font-size:12.5px;">SAW <strong>${o.saw_score.toFixed(4)}</strong></span>
        </div>
        <div class="spk-contrib-track">${segHtml}</div>
        <div class="spk-rank-foot">
          <span class="mono-data">TOPSIS ${o.topsis_score.toFixed(4)} (#${o.topsis_rank}) · ${Number(o.rating_avg).toFixed(2)}/5</span>
          <button type="button" class="${o.saw_rank === 1 ? "btn-accent" : "btn-outline"}" style="height:32px;padding:0 12px;font-size:12px;" data-pick-spk="${esc(o.option_id)}">${o.saw_rank === 1 ? "Pakai #1" : "Pilih"}</button>
        </div>
      </div>`;
      })
      .join("");

    const matrixWrap = document.getElementById("drawer-matrix-wrap");
    const matrixBtn = document.getElementById("btn-toggle-matrix");
    matrixBtn.textContent = state.showMatrix ? "Sembunyikan Matriks" : "Tampilkan Matriks SAW & TOPSIS";
    setCollapsibleState(matrixWrap, state.showMatrix, matrixBtn);

    document.getElementById("drawer-matrix-body").innerHTML = ranked
      .map(
        (o) => `
      <tr class="mono-data">
        <th scope="row" style="font-family:var(--font-body);"><strong>${esc(o.accommodation_name)}</strong></th>
        <td>${rp(o.base_price_per_night)}</td>
        <td>${o.comfort_score}</td>
        <td>${Number(o.rating_avg).toFixed(2)}</td>
        <td>${Number(o.distance_km).toFixed(1)} km</td>
        <td>${o.availability_score}</td>
        <td><strong>${o.saw_score.toFixed(4)}</strong></td>
        <td>#${o.saw_rank}</td>
        <td><strong>${o.topsis_score.toFixed(4)}</strong></td>
        <td>#${o.topsis_rank}</td>
      </tr>`
      )
      .join("");
    if (!drawer.open) drawer.showModal();
  }

  function compareRowHtml(label, aVal, bVal, aText, bText, lowerIsBetter) {
    const aWins = lowerIsBetter ? aVal < bVal : aVal > bVal;
    const bWins = lowerIsBetter ? bVal < aVal : bVal > aVal;
    return `<tr>
      <td>${label}</td>
      <td class="${aWins ? "win-cell" : ""}"><strong>${aText}</strong></td>
      <td class="${bWins ? "win-cell" : ""}"><strong>${bText}</strong></td>
    </tr>`;
  }

  function renderCompare(pkg, sorted, selected) {
    const modal = document.getElementById("compare-modal");
    const candidate = sorted.find((o) => o.option_id === state.compareOptionId);
    if (!state.compareOptionId || !candidate || !selected) {
      if (modal.open) closeTopLayer(modal);
      return;
    }
    if (!modal.open) modal.showModal();
    const selUpg = selected.upgrade_surcharge_per_night === 0 ? "Termasuk" : "+" + rp(selected.upgrade_surcharge_per_night);
    const canUpg = candidate.upgrade_surcharge_per_night === 0 ? "Termasuk" : "+" + rp(candidate.upgrade_surcharge_per_night);

    document.getElementById("compare-body").innerHTML = `
      <table class="compare-table">
        <thead>
          <tr>
            <th>Kriteria</th>
            <th>${esc(selected.accommodation_name)} (Dipilih)</th>
            <th style="color:var(--pine);">${esc(candidate.accommodation_name)}</th>
          </tr>
        </thead>
        <tbody class="mono-data">
          ${compareRowHtml("Upgrade / malam", selected.upgrade_surcharge_per_night, candidate.upgrade_surcharge_per_night, selUpg, canUpg, true)}
          ${compareRowHtml("Kenyamanan", selected.comfort_score, candidate.comfort_score, `${selected.comfort_score}/10`, `${candidate.comfort_score}/10`, false)}
          ${compareRowHtml("Rating Tamu", Number(selected.rating_avg), Number(candidate.rating_avg), `${Number(selected.rating_avg).toFixed(2)}/5`, `${Number(candidate.rating_avg).toFixed(2)}/5`, false)}
          ${compareRowHtml("Jarak Destinasi", Number(selected.distance_km), Number(candidate.distance_km), `${Number(selected.distance_km).toFixed(1)} km`, `${Number(candidate.distance_km).toFixed(1)} km`, true)}
          ${compareRowHtml("Stok Kamar", selected.available_stock, candidate.available_stock, `${selected.available_stock} kmr`, `${candidate.available_stock} kmr`, false)}
          ${compareRowHtml("Skor SAW", selected.saw_score, candidate.saw_score, selected.saw_score.toFixed(4), candidate.saw_score.toFixed(4), false)}
        </tbody>
      </table>
      <button type="button" class="btn-accent btn-full" data-apply-compare="${esc(candidate.option_id)}">Pilih ${esc(candidate.accommodation_name)}</button>
    `;
  }

  function renderAll() {
    const pkg = currentPackage();
    const sorted = getSortedOptions(pkg);
    const selected = currentOption(sorted);
    renderSwitcher(pkg);
    renderBanner(pkg);
    renderTripConfig(pkg);
    renderStays(pkg, sorted, selected);
    renderFolio(pkg, selected);
    renderDrawer(pkg);
    renderCompare(pkg, sorted, selected);
  }

  async function saveCurrentBundle() {
    const pkg = currentPackage();
    const sorted = getSortedOptions(pkg);
    const opt = currentOption(sorted);
    const pricing = calculateBundlePricing(pkg, opt, state.pax, state.tripType);
    if (!pricing.has_stock) return;

    const fallbackRecord = {
      booking_code: "NG-B5-" + Date.now().toString(36).toUpperCase().slice(-6),
      created_at: new Date().toISOString(),
      package_id: pkg.package_id,
      package_title: pkg.title,
      option_id: opt.option_id,
      accommodation_name: opt.accommodation_name,
      room_name: opt.room_name,
      tier: opt.tier,
      departure_date: state.departureDate,
      profile_used: state.spkApplied ? state.profileId : "manual",
      ...pricing,
    };

    const { record, list } = await saveBundleRecord(
      {
        package_id: pkg.package_id,
        option_id: opt.option_id,
        pax: state.pax,
        trip_type: state.tripType,
        departure_date: state.departureDate,
        profile_used: state.spkApplied ? state.profileId : "manual",
      },
      fallbackRecord
    );

    state.bundlesCount = list.length;
    renderNavHistoryBadge();

    const messageHtml = `Bundling tersimpan (<strong>${esc(record.booking_code)}</strong>): ${esc(opt.accommodation_name)}, Total <strong>${rp(record.grand_total)}</strong>. <a href="index.html#riwayat">Buka Riwayat</a>`;
    const toast = document.getElementById("save-toast");
    toast.innerHTML = messageHtml;
    toast.classList.remove("hidden");
    showFloatingToast(messageHtml);
  }

  document.getElementById("pkg-switcher").addEventListener("change", (e) => {
    state.packageId = e.target.value;
    const pkg = currentPackage();
    state.tripType = pkg.package_type;
    state.pax = Math.max(pkg.min_pax, Math.min(pkg.max_pax, state.pax));
    state.optionId = "";
    state.spkApplied = false;
    state.compareOptionId = "";
    document.getElementById("save-toast").classList.add("hidden");
    history.replaceState(null, "", `paket.html?id=${encodeURIComponent(pkg.package_id)}`);
    runViewTransition(() => renderAll());
  });

  document.getElementById("btn-toggle-itinerary").addEventListener("click", () => {
    state.showItinerary = !state.showItinerary;
    renderBanner(currentPackage());
  });

  document.getElementById("trip-type-group").addEventListener("click", (e) => {
    const b = e.target.closest("[data-trip]");
    if (!b) return;
    state.tripType = b.dataset.trip;
    renderAll();
  });

  document.getElementById("departure-date").addEventListener("change", (e) => {
    state.departureDate = e.target.value || "2026-12-15";
  });

  document.getElementById("pax-minus").addEventListener("click", () => {
    const pkg = currentPackage();
    state.pax = Math.max(pkg.min_pax, state.pax - 1);
    renderAll();
  });

  document.getElementById("pax-plus").addEventListener("click", () => {
    const pkg = currentPackage();
    state.pax = Math.min(pkg.max_pax, state.pax + 1);
    renderAll();
  });

  document.getElementById("sort-pills").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sort]");
    if (!b) return;
    state.sortBy = b.dataset.sort;
    runViewTransition(() => renderAll());
  });

  document.getElementById("stay-cards").addEventListener("click", (e) => {
    const cmpBtn = e.target.closest("[data-compare-id]");
    if (cmpBtn) {
      state.compareOptionId = cmpBtn.dataset.compareId;
      renderAll();
      return;
    }
    const card = e.target.closest("[data-opt-id]");
    if (!card) return;
    state.optionId = card.dataset.optId;
    document.getElementById("save-toast").classList.add("hidden");
    renderAll();
  });

  document.getElementById("stay-cards").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const card = e.target.closest("[data-opt-id]");
    if (!card) return;
    e.preventDefault();
    state.optionId = card.dataset.optId;
    renderAll();
  });

  const compareModal = document.getElementById("compare-modal");
  const spkDrawer = document.getElementById("spk-drawer");
  const mobileFolioModal = document.getElementById("mobile-folio-modal");
  [compareModal, spkDrawer, mobileFolioModal].forEach((d) => attachDialogLightDismiss(d));

  compareModal.addEventListener("close", () => {
    state.compareOptionId = "";
  });
  spkDrawer.addEventListener("close", () => {
    state.showDrawer = false;
  });
  mobileFolioModal.addEventListener("close", () => {
    state.showMobileFolio = false;
  });

  document.getElementById("btn-close-compare").addEventListener("click", () => {
    state.compareOptionId = "";
    closeTopLayer(compareModal);
  });

  compareModal.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-apply-compare]");
    if (!pick) return;
    state.optionId = pick.dataset.applyCompare;
    state.compareOptionId = "";
    renderAll();
  });

  document.getElementById("btn-open-spk").addEventListener("click", () => {
    state.showDrawer = true;
    renderDrawer(currentPackage());
  });
  document.getElementById("btn-reopen-spk").addEventListener("click", () => {
    state.showDrawer = true;
    renderDrawer(currentPackage());
  });
  document.getElementById("btn-close-spk").addEventListener("click", () => {
    state.showDrawer = false;
    closeTopLayer(spkDrawer);
  });

  document.getElementById("btn-mobile-breakdown").addEventListener("click", () => {
    state.showMobileFolio = true;
    renderAll();
  });
  document.getElementById("btn-close-mobile-folio").addEventListener("click", () => {
    state.showMobileFolio = false;
    closeTopLayer(mobileFolioModal);
  });

  document.getElementById("drawer-profiles").addEventListener("click", (e) => {
    const b = e.target.closest("[data-drawer-profile]");
    if (!b) return;
    state.profileId = b.dataset.drawerProfile;
    state.weights = { ...PROFILES[state.profileId].weights };
    renderDrawer(currentPackage(), { syncInputs: true });
  });
  document.getElementById("btn-toggle-weights").addEventListener("click", () => {
    state.showWeights = !state.showWeights;
    renderDrawer(currentPackage(), { syncInputs: false });
  });
  document.getElementById("btn-reset-weights").addEventListener("click", () => {
    state.weights = { ...PROFILES[state.profileId].weights };
    renderDrawer(currentPackage(), { syncInputs: true });
  });
  document.getElementById("drawer-sliders").addEventListener("input", (e) => {
    const k = e.target.dataset.dweight;
    if (!k) return;
    state.weights[k] = Number(e.target.value) / 100;
    renderDrawer(currentPackage(), { syncInputs: false });
  });
  document.getElementById("btn-toggle-matrix").addEventListener("click", () => {
    state.showMatrix = !state.showMatrix;
    renderDrawer(currentPackage(), { syncInputs: false });
  });
  document.getElementById("drawer-rank-list").addEventListener("click", (e) => {
    const pick = e.target.closest("[data-pick-spk]");
    if (!pick) return;
    state.optionId = pick.dataset.pickSpk;
    state.spkApplied = true;
    state.sortBy = "spk";
    state.showDrawer = false;
    document.getElementById("save-toast").classList.add("hidden");
    renderAll();
  });

  document.getElementById("btn-save-bundle").addEventListener("click", saveCurrentBundle);
  document.getElementById("btn-mobile-save").addEventListener("click", saveCurrentBundle);

  async function init() {
    initAnchoredPopovers();
    const [packages, bundles] = await Promise.all([loadPackagesState(), loadBundlesState()]);
    state.packages = packages;
    state.bundlesCount = bundles.length;
    const params = new URLSearchParams(location.search);
    const reqId = params.get("id");
    const reqTier = params.get("tier");
    const matched = state.packages.find((p) => p.package_id === reqId) || state.packages[0];
    state.packageId = matched.package_id;
    state.tripType = matched.package_type;
    state.pax = Math.max(matched.min_pax, 2);
    if (reqTier) {
      const tierOpt = (matched.options || []).find((o) => o.is_active !== false && o.tier === reqTier);
      if (tierOpt) state.optionId = tierOpt.option_id;
    }
    renderNavHistoryBadge();
    renderAll();
  }

  init();
})();
