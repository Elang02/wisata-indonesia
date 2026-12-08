(function () {
  "use strict";

  const { TIER_META, TIER_IMAGES } = window.NusantaraBundleData;
  const { calculateBundlePricing } = window.SpkEngine;
  const {
    rp,
    esc,
    runViewTransition,
    closeTopLayer,
    attachDialogLightDismiss,
    loadPackagesState,
    loadBundlesState,
    deleteBundleRecord,
  } = window.NusantaraShared;

  const STAR_SVG = `<svg class="star-icon" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  const PIN_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>`;
  const ARROW_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;

  const state = {
    packages: [],
    bundles: [],
    region: "Semua",
    query: "",
    showHistory: false,
    previewTier: "standard_homestay",
    cardTierMap: {},
    spotlightId: "",
  };

  function safeVtKey(id) {
    return String(id || "").replace(/[^a-zA-Z0-9_-]/g, "").slice(-12);
  }

  function pickOptionForTier(pkg, tier) {
    const activeOpts = (pkg.options || []).filter((o) => o.is_active !== false);
    return (
      activeOpts.find((o) => o.tier === tier) ||
      activeOpts.find((o) => o.is_default) ||
      activeOpts[0]
    );
  }

  function renderSpotlight() {
    if (!state.packages.length) return;
    const pkg =
      state.packages.find((p) => p.package_id === state.spotlightId) ||
      state.packages[0];
    state.spotlightId = pkg.package_id;

    document.getElementById("spotlight-tabs").innerHTML = state.packages
      .map((p) => {
        const active = p.package_id === pkg.package_id;
        const shortName = p.title.split(" ").slice(0, 2).join(" ");
        return `<button type="button" role="tab" aria-selected="${active}" class="spotlight-tab ${active ? "active" : ""}" data-spot-id="${esc(p.package_id)}">${esc(shortName)}</button>`;
      })
      .join("");

    document.querySelectorAll("[data-hero-tier]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.heroTier === state.previewTier);
    });

    const nights = Math.max(1, pkg.duration_days - 1);
    const activeOpts = (pkg.options || []).filter((o) => o.is_active !== false);
    const chosenOpt = pickOptionForTier(pkg, state.previewTier);
    const topRating = activeOpts.reduce(
      (mx, o) => Math.max(mx, Number(o.rating_avg) || 0),
      0
    );

    const img = document.getElementById("spotlight-img");
    img.src = pkg.image || "assets/img/photo-f42026461-960.jpg";
    img.alt = pkg.image_alt || pkg.title;
    document.getElementById("spotlight-stamp").textContent =
      `${pkg.duration_days}H${nights}M · ${pkg.region}`;
    document.getElementById("spotlight-title").textContent = pkg.title;
    document.getElementById("spotlight-subtitle").textContent = pkg.destination_name || pkg.region;
    document.getElementById("spotlight-rating").innerHTML = `${STAR_SVG} ${topRating.toFixed(2)}`;

    const stayBox = document.getElementById("spotlight-stay-preview");
    if (chosenOpt) {
      const tierInfo = TIER_META[chosenOpt.tier] || { label: chosenOpt.tier };
      const imgInfo = TIER_IMAGES[chosenOpt.tier] || TIER_IMAGES.standard_homestay;
      const pricing = calculateBundlePricing(
        pkg,
        chosenOpt,
        Math.max(2, pkg.min_pax || 2),
        pkg.package_type
      );
      const surchargeTxt =
        chosenOpt.upgrade_surcharge_per_night === 0
          ? "Termasuk paket"
          : `+${rp(chosenOpt.upgrade_surcharge_per_night)}/mlm`;

      stayBox.innerHTML = `
        <img src="${esc(imgInfo.src500 || imgInfo.src)}" width="108" height="84" alt="${esc(imgInfo.alt)}" />
        <div class="spotlight-stay-meta">
          <strong>${esc(chosenOpt.accommodation_name)}</strong>
          <span>${esc(tierInfo.label)} · ${esc(chosenOpt.room_name)} · ${surchargeTxt}</span>
        </div>
        <span class="mini-tag ${chosenOpt.upgrade_surcharge_per_night > 0 ? "green" : "teal"}">
          ${chosenOpt.upgrade_surcharge_per_night > 0 ? "Potongan 5%" : "Dasar"}
        </span>`;

      document.getElementById("spotlight-total").textContent = rp(pricing.grand_total);
      const tripLabel = pkg.package_type === "private_trip" ? "Private trip" : "Open trip";
      document.getElementById("spotlight-savings").textContent =
        `Total ${pricing.pax} pax (${tripLabel})${pricing.upgrade_bundle_discount > 0 ? ` · hemat ${rp(pricing.upgrade_bundle_discount)}` : ""}`;
      document.getElementById("spotlight-cta").href =
        `paket.html?id=${encodeURIComponent(pkg.package_id)}&tier=${encodeURIComponent(chosenOpt.tier)}`;
    }
  }

  function renderFilters() {
    const regions = ["Semua", ...new Set(state.packages.map((p) => p.province_group || p.region))];
    document.getElementById("region-filters").innerHTML = regions
      .map(
        (r) => `
      <button type="button" class="filter-pill ${state.region === r ? "active" : ""}" data-region="${esc(r)}">
        ${r === "Semua" ? "Semua Wilayah" : esc(r)}
      </button>`
      )
      .join("");
  }

  function renderCatalog() {
    const q = state.query.trim().toLowerCase();
    const filtered = state.packages.filter((p) => {
      const regionMatch = state.region === "Semua" || (p.province_group || p.region) === state.region;
      if (!regionMatch) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        (p.options || []).some(
          (o) =>
            o.accommodation_name.toLowerCase().includes(q) ||
            o.room_name.toLowerCase().includes(q)
        )
      );
    });

    const grid = document.getElementById("catalog-grid");
    if (!filtered.length) {
      grid.innerHTML = `
        <div class="drawer-box" style="grid-column:1 / -1;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <strong>Tidak ada paket yang cocok dengan kata kunci atau wilayah ini.</strong>
            <div class="field-hint">Atur ulang filter wilayah dan pencarian untuk melihat semua destinasi.</div>
          </div>
          <button type="button" id="btn-reset-empty-catalog" class="btn-outline">Tampilkan Semua</button>
        </div>`;
      return;
    }

    grid.innerHTML = filtered
      .map((p, idx) => {
        const nights = Math.max(1, p.duration_days - 1);
        const activeOpts = (p.options || []).filter((o) => o.is_active !== false);
        const topRating = activeOpts.reduce((mx, o) => Math.max(mx, Number(o.rating_avg) || 0), 0);
        const selectedTier = state.cardTierMap[p.package_id] || state.previewTier;
        const previewOpt = pickOptionForTier(p, selectedTier);
        const pricing = previewOpt
          ? calculateBundlePricing(p, previewOpt, Math.max(2, p.min_pax || 2), p.package_type)
          : null;
        const tripLabel = p.package_type === "private_trip" ? "Private" : "Open Trip";
        const imgSrc = p.image || "assets/img/photo-f42026461-960.jpg";
        const img500 = p.image_500 || imgSrc;
        const priorityAttr = idx === 0 ? ' fetchpriority="high"' : idx >= 3 ? ' loading="lazy"' : "";
        const ctaHref = `paket.html?id=${encodeURIComponent(p.package_id)}${previewOpt ? `&tier=${encodeURIComponent(previewOpt.tier)}` : ""}`;

        const tierButtons = activeOpts
          .slice(0, 4)
          .map((opt) => {
            const meta = TIER_META[opt.tier] || { short: opt.tier };
            const active = previewOpt && opt.option_id === previewOpt.option_id;
            return `<button type="button" class="card-tier-btn ${active ? "active" : ""}" data-card-pkg="${esc(p.package_id)}" data-card-tier="${esc(opt.tier)}">${esc(meta.short)}</button>`;
          })
          .join("");

        return `
      <article class="pkg-card" style="view-transition-name: pkg-${safeVtKey(p.package_id)};">
        <a href="${ctaHref}" class="pkg-thumb" aria-label="Buka ${esc(p.title)}">
          <img
            src="${esc(imgSrc)}"
            srcset="${esc(img500)} 500w, ${esc(imgSrc)} 960w"
            sizes="(max-width: 960px) 100vw, 33vw"
            width="960"
            height="640"
            alt="${esc(p.image_alt || p.title)}"${priorityAttr}
            decoding="async"
          />
          <div class="pkg-badges-overlay">
            <span class="badge-dark">${p.duration_days}H${nights}M · ${tripLabel}</span>
            <span class="badge-rating num-tabular">${STAR_SVG} ${topRating.toFixed(2)}</span>
          </div>
        </a>
        <div class="pkg-body">
          <div class="pkg-region">${PIN_SVG} ${esc(p.region)}</div>
          <h3 class="pkg-title"><a href="${ctaHref}">${esc(p.title)}</a></h3>
          <p class="pkg-tagline">${esc(p.tagline || "")}</p>
          <div class="card-tier-strip" role="group" aria-label="Pratinjau kelas penginapan ${esc(p.title)}">
            ${tierButtons}
          </div>
          <div class="field-hint num-tabular">
            ${previewOpt ? `${esc(previewOpt.accommodation_name)} · Stok ${previewOpt.available_stock} kmr` : ""}
          </div>
          <div class="pkg-foot">
            <div class="price-block num-tabular">
              <strong>${pricing ? rp(pricing.grand_total) : rp(p.base_price)}<span> / ${pricing ? pricing.pax : 2} pax</span></strong>
              <span>Mulai ${rp(p.base_price)}/pax${pricing && pricing.upgrade_bundle_discount > 0 ? ` · hemat ${rp(pricing.upgrade_bundle_discount)}` : ""}</span>
            </div>
            <a href="${ctaHref}" class="pkg-cta-link">Rangkai ${ARROW_SVG}</a>
          </div>
        </div>
      </article>`;
      })
      .join("");
  }

  function renderHistory() {
    const badge = document.getElementById("history-badge");
    badge.textContent = String(state.bundles.length);
    badge.classList.toggle("empty", state.bundles.length === 0);
    document.getElementById("drawer-history-count").textContent = `${state.bundles.length} transaksi`;
    const drawer = document.getElementById("history-drawer");
    if (state.showHistory) {
      if (!drawer.open) drawer.showModal();
    } else if (drawer.open) {
      closeTopLayer(drawer);
    }

    const host = document.getElementById("home-history-list");
    if (!state.bundles.length) {
      host.innerHTML = `<div class="drawer-box"><p class="field-hint" style="margin:0;">Belum ada bundling tersimpan. Pilih salah satu paket untuk mengatur penginapan.</p></div>`;
      return;
    }

    host.innerHTML = state.bundles
      .slice(0, 12)
      .map(
        (b) => `
      <div class="history-row">
        <div>
          <span class="mini-tag green mono-data">${esc(b.booking_code)}</span>
          <div style="font-weight:700;margin-top:4px;">${esc(b.package_title)}</div>
          <div class="field-hint num-tabular">
            ${esc(b.accommodation_name)} (${esc(b.room_name)}) · ${esc(b.departure_date)} · ${b.pax} pax · ${b.rooms_needed} kamar
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div class="mono-data" style="font-weight:700;color:var(--pine);">${rp(b.grand_total)}</div>
          <div style="margin-top:4px;">
            <a href="paket.html?id=${encodeURIComponent(b.package_id)}" class="btn-text">Buka</a>
            <button type="button" class="btn-text" data-del-code="${esc(b.booking_code)}" style="color:var(--danger);">Hapus</button>
          </div>
        </div>
      </div>`
      )
      .join("");
  }

  document.getElementById("spotlight-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-spot-id]");
    if (!btn) return;
    state.spotlightId = btn.dataset.spotId;
    renderSpotlight();
  });

  document.getElementById("hero-tier-pills").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-hero-tier]");
    if (!btn) return;
    state.previewTier = btn.dataset.heroTier;
    state.cardTierMap = {};
    runViewTransition(() => {
      renderSpotlight();
      renderCatalog();
    });
  });

  document.getElementById("catalog-grid").addEventListener("click", (e) => {
    const tierBtn = e.target.closest("[data-card-tier]");
    if (tierBtn) {
      const pkgId = tierBtn.dataset.cardPkg;
      state.cardTierMap[pkgId] = tierBtn.dataset.cardTier;
      renderCatalog();
      return;
    }
    if (e.target.id === "btn-reset-empty-catalog") {
      state.region = "Semua";
      state.query = "";
      document.getElementById("search-input").value = "";
      document.getElementById("btn-clear-search").classList.add("hidden");
      runViewTransition(() => {
        renderFilters();
        renderCatalog();
      });
    }
  });

  document.getElementById("region-filters").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-region]");
    if (!btn) return;
    state.region = btn.dataset.region;
    runViewTransition(() => {
      renderFilters();
      renderCatalog();
    });
  });

  const searchInput = document.getElementById("search-input");
  const clearBtn = document.getElementById("btn-clear-search");
  searchInput.addEventListener("input", (e) => {
    state.query = e.target.value;
    clearBtn.classList.toggle("hidden", state.query.length === 0);
    renderCatalog();
  });
  clearBtn.addEventListener("click", () => {
    searchInput.value = "";
    state.query = "";
    clearBtn.classList.add("hidden");
    renderCatalog();
  });

  const historyDrawer = document.getElementById("history-drawer");
  attachDialogLightDismiss(historyDrawer);
  historyDrawer.addEventListener("close", () => {
    state.showHistory = false;
  });

  document.getElementById("btn-open-history").addEventListener("click", () => {
    state.showHistory = true;
    renderHistory();
  });
  document.getElementById("btn-close-history").addEventListener("click", () => {
    state.showHistory = false;
    closeTopLayer(historyDrawer);
  });
  document.getElementById("home-history-list").addEventListener("click", async (e) => {
    const code = e.target.dataset.delCode;
    if (!code) return;
    state.bundles = await deleteBundleRecord(code);
    renderHistory();
  });

  async function init() {
    state.packages = await loadPackagesState();
    state.bundles = await loadBundlesState();
    state.spotlightId = state.packages[0]?.package_id || "";
    if (location.hash === "#riwayat") {
      state.showHistory = true;
    }
    renderSpotlight();
    renderFilters();
    renderCatalog();
    renderHistory();
  }

  init();
})();
