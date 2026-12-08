(function () {
  "use strict";

  const { TIER_META } = window.NusantaraBundleData;
  const { PROFILES, rankOptions } = window.SpkEngine;
  const {
    esc,
    runViewTransition,
    setCollapsibleState,
    loadPackagesState,
    savePackagesState,
    resetPackagesState,
    loadBundlesState,
  } = window.NusantaraShared;

  const state = {
    packages: [],
    packageId: "",
    showAddForm: false,
    bundlesCount: 0,
  };
  let toastTimer = null;

  function renderNavHistoryBadge() {
    const badge = document.getElementById("nav-history-badge");
    if (!badge) return;
    badge.textContent = String(state.bundlesCount);
    badge.classList.toggle("empty", state.bundlesCount === 0);
  }

  function showToast(text) {
    const el = document.getElementById("floating-toast");
    if (!el) return;
    el.innerHTML = `<div class="floating-toast-content">${text}</div>`;
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
  }

  function currentPackage() {
    return state.packages.find((p) => p.package_id === state.packageId) || state.packages[0];
  }

  function renderKpis(pkg, ranked) {
    const activeOpts = (pkg.options || []).filter((o) => o.is_active !== false);
    const totalStock = activeOpts.reduce((sum, o) => sum + (Number(o.available_stock) || 0), 0);
    const avgRating = activeOpts.length
      ? activeOpts.reduce((sum, o) => sum + (Number(o.rating_avg) || 0), 0) / activeOpts.length
      : 0;
    const topPick = ranked[0];

    document.getElementById("agency-kpi-strip").innerHTML = `
      <div class="kpi-tile">
        <span class="kpi-label">Opsi Penginapan Aktif</span>
        <strong class="kpi-val mono-data">${activeOpts.length} / ${(pkg.options || []).length}</strong>
        <span class="kpi-sub">Tersedia di katalog</span>
      </div>
      <div class="kpi-tile">
        <span class="kpi-label">Total Stok Kamar Aktif</span>
        <strong class="kpi-val mono-data">${totalStock} kamar</strong>
        <span class="kpi-sub">Siap dibundling langsung</span>
      </div>
      <div class="kpi-tile highlight">
        <span class="kpi-label">Juara SPK #1 (Profil Seimbang)</span>
        <strong class="kpi-val">${topPick ? esc(topPick.accommodation_name) : "-"}</strong>
        <span class="kpi-sub">${topPick ? `Skor SAW ${topPick.saw_score.toFixed(4)}` : "Belum ada opsi aktif"}</span>
      </div>
      <div class="kpi-tile">
        <span class="kpi-label">Rata-rata Rating Tamu</span>
        <strong class="kpi-val mono-data">${avgRating.toFixed(2)} / 5.0</strong>
        <span class="kpi-sub">${esc(pkg.region)}</span>
      </div>`;
  }

  function render() {
    const pkg = currentPackage();
    const sel = document.getElementById("agency-pkg-select");
    sel.innerHTML = state.packages
      .map((p) => `<option value="${esc(p.package_id)}" ${p.package_id === pkg.package_id ? "selected" : ""}>${esc(p.title)}</option>`)
      .join("");

    document.getElementById("btn-view-tourist").href = `paket.html?id=${encodeURIComponent(pkg.package_id)}`;
    setCollapsibleState(
      document.getElementById("add-option-card"),
      state.showAddForm,
      document.getElementById("btn-toggle-add")
    );

    const ranked = rankOptions(pkg.options, PROFILES.seimbang.weights);
    renderKpis(pkg, ranked);
    const sawMap = new Map(ranked.map((r) => [r.option_id, r]));

    document.getElementById("agency-tbody").innerHTML = pkg.options
      .map((o) => {
        const scoreObj = sawMap.get(o.option_id);
        let scoreHtml = `<span class="field-hint">Nonaktif</span>`;
        if (o.is_active !== false && scoreObj) {
          scoreHtml =
            scoreObj.saw_rank === 1
              ? `<span class="mini-tag teal mono-data">${scoreObj.saw_score.toFixed(4)} (#1)</span>`
              : `<span class="mono-data">${scoreObj.saw_score.toFixed(4)} (#${scoreObj.saw_rank})</span>`;
        }
        return `
      <tr>
        <th scope="row">
          <strong>${esc(o.accommodation_name)}</strong>
          <div class="field-hint">${esc(o.room_name)}${o.is_default ? " (Bawaan paket)" : ""}</div>
        </th>
        <td>${esc((TIER_META[o.tier] || {}).label || o.tier)}</td>
        <td class="mono-data">${o.capacity_pax} pax</td>
        <td>
          <div class="num-prefix-wrap">
            <span>Rp</span>
            <input type="number" class="inline-num mono-data" min="0" step="10000" value="${o.upgrade_surcharge_per_night}" data-edit-field="surcharge" data-opt-id="${esc(o.option_id)}" aria-label="Surcharge ${esc(o.accommodation_name)}" />
          </div>
        </td>
        <td>
          <div class="stock-stepper">
            <button type="button" class="step-btn" data-stock-delta="-1" data-opt-id="${esc(o.option_id)}" ${o.available_stock <= 0 ? "disabled" : ""} aria-label="Kurangi stok ${esc(o.accommodation_name)}">-</button>
            <span class="stock-val">${o.available_stock} kmr</span>
            <button type="button" class="step-btn" data-stock-delta="1" data-opt-id="${esc(o.option_id)}" ${o.available_stock >= 50 ? "disabled" : ""} aria-label="Tambah stok ${esc(o.accommodation_name)}">+</button>
          </div>
        </td>
        <td>${scoreHtml}</td>
        <td><span class="status-dot ${o.is_active === false ? "off" : ""}"></span>${o.is_active !== false ? "Aktif" : "Nonaktif"}</td>
        <td>
          <button type="button" class="btn-outline" style="height:32px;padding:0 12px;font-size:12.5px;" data-toggle-active="${esc(o.option_id)}">
            ${o.is_active !== false ? "Nonaktifkan" : "Aktifkan"}
          </button>
        </td>
      </tr>`;
      })
      .join("");
  }

  document.getElementById("agency-pkg-select").addEventListener("change", (e) => {
    state.packageId = e.target.value;
    runViewTransition(() => render());
  });

  document.getElementById("btn-toggle-add").addEventListener("click", () => {
    state.showAddForm = !state.showAddForm;
    setCollapsibleState(
      document.getElementById("add-option-card"),
      state.showAddForm,
      document.getElementById("btn-toggle-add")
    );
  });

  document.getElementById("btn-close-add").addEventListener("click", () => {
    state.showAddForm = false;
    setCollapsibleState(
      document.getElementById("add-option-card"),
      false,
      document.getElementById("btn-toggle-add")
    );
  });

  document.getElementById("agency-tbody").addEventListener("change", async (e) => {
    const field = e.target.dataset.editField;
    const optId = e.target.dataset.optId;
    if (!field || !optId) return;
    const pkg = currentPackage();
    const opt = pkg.options.find((o) => o.option_id === optId);
    if (!opt) return;

    const val = Math.max(0, Number(e.target.value) || 0);
    if (field === "surcharge") {
      const diff = val - opt.upgrade_surcharge_per_night;
      opt.upgrade_surcharge_per_night = val;
      opt.base_price_per_night = Math.max(100000, opt.base_price_per_night + diff);
    } else if (field === "stock") {
      opt.available_stock = val;
      opt.availability_score = Math.min(10, Math.max(2, Number((val + 2).toFixed(1))));
    }
    await savePackagesState(state.packages);
    render();
    showToast(`Tarif <strong>${esc(opt.accommodation_name)}</strong> diperbarui.`);
  });

  document.getElementById("agency-tbody").addEventListener("click", async (e) => {
    const stockBtn = e.target.closest("[data-stock-delta]");
    if (stockBtn) {
      const delta = Number(stockBtn.dataset.stockDelta) || 0;
      const optId = stockBtn.dataset.optId;
      const pkg = currentPackage();
      const opt = pkg.options.find((o) => o.option_id === optId);
      if (!opt) return;
      const nextStock = Math.max(0, Math.min(50, opt.available_stock + delta));
      opt.available_stock = nextStock;
      opt.availability_score = Math.min(10, Math.max(2, Number((nextStock + 2).toFixed(1))));
      await savePackagesState(state.packages);
      render();
      showToast(`Stok <strong>${esc(opt.accommodation_name)}</strong> menjadi <strong>${nextStock} kamar</strong>.`);
      return;
    }

    const optId = e.target.dataset.toggleActive;
    if (!optId) return;
    const pkg = currentPackage();
    const opt = pkg.options.find((o) => o.option_id === optId);
    if (!opt) return;
    opt.is_active = opt.is_active === false;
    await savePackagesState(state.packages);
    render();
    showToast(`<strong>${esc(opt.accommodation_name)}</strong> ${opt.is_active ? "diaktifkan" : "dinonaktifkan"}.`);
  });

  document.getElementById("add-option-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pkg = currentPackage();
    const stdOpt = pkg.options.find((o) => o.is_default) || pkg.options[0];
    const baseStdPrice = stdOpt ? stdOpt.base_price_per_night : 350000;
    const surcharge = Math.max(0, Number(document.getElementById("new-surcharge").value) || 0);
    const stock = Math.max(1, Number(document.getElementById("new-stock").value) || 2);
    const tier = document.getElementById("new-tier").value;

    pkg.options.push({
      option_id: "opt-custom-" + Date.now().toString(36),
      package_id: pkg.package_id,
      accommodation_name: document.getElementById("new-acc-name").value.trim(),
      room_name: document.getElementById("new-room-name").value.trim(),
      property_type: tier === "glamping_dome" ? "glamping" : tier === "eco_villa" ? "villa" : "homestay",
      tier,
      is_default: false,
      is_active: true,
      capacity_pax: Math.max(1, Number(document.getElementById("new-capacity").value) || 2),
      available_stock: stock,
      base_price_per_night: baseStdPrice + surcharge,
      upgrade_surcharge_per_night: surcharge,
      comfort_score: Math.min(10, Math.max(1, Number(document.getElementById("new-comfort").value) || 8.0)),
      rating_avg: Math.min(5, Math.max(1, Number(document.getElementById("new-rating").value) || 4.7)),
      distance_km: Math.max(0.1, Number(document.getElementById("new-distance").value) || 1.0),
      availability_score: Math.min(10, Math.max(2, stock + 2)),
      facilities: document
        .getElementById("new-facilities")
        .value.split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });

    state.showAddForm = false;
    await savePackagesState(state.packages);
    e.target.reset();
    document.getElementById("new-surcharge").value = "350000";
    document.getElementById("new-capacity").value = "2";
    document.getElementById("new-stock").value = "4";
    document.getElementById("new-comfort").value = "8.8";
    document.getElementById("new-rating").value = "4.75";
    document.getElementById("new-distance").value = "0.8";
    document.getElementById("new-facilities").value = "WiFi, Sarapan Lokal, Dek Panorama, Air Hangat";
    render();
    showToast("Opsi penginapan baru ditambahkan ke paket.");
  });

  document.getElementById("btn-reset-agency").addEventListener("click", async () => {
    state.packages = await resetPackagesState();
    render();
    showToast("Data opsi penginapan dikembalikan ke awal.");
  });

  async function init() {
    const [packages, bundles] = await Promise.all([loadPackagesState(), loadBundlesState()]);
    state.packages = packages;
    state.bundlesCount = bundles.length;
    state.packageId = state.packages[0].package_id;
    renderNavHistoryBadge();
    render();
  }

  init();
})();
