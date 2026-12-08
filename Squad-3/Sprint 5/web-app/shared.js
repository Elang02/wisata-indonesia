(function (root) {
  "use strict";

  const { PACKAGES } = root.NusantaraBundleData;

  const LS_PACKAGES_KEY = "ng_s5_packages_v2";
  const LS_BUNDLES_KEY = "ng_s5_bundles_v1";

  function rp(num) {
    return "Rp " + Math.round(Number(num) || 0).toLocaleString("id-ID");
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function clone(obj) {
    return structuredClone(obj);
  }

  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
      return false;
    }
    const probe = document.createElement("div");
    probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = "none";
    supportsDisplayTransition = getComputedStyle(probe).display === "block";
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
  }

  async function closeTopLayer(element) {
    if (!element) return;
    if (typeof element.close === "function" && !element.open) return;

    if (!supportsTopLayerExit()) {
      element.setAttribute("data-closing", "");
      const animations = element.getAnimations ? element.getAnimations({ subtree: true }) : [];
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 450)),
        ]);
      }
      if (!element.hasAttribute("data-closing")) return;
      element.removeAttribute("data-closing");
    }

    if (typeof element.close === "function" && element.open) {
      element.close();
    } else if (typeof element.hidePopover === "function") {
      element.hidePopover();
    }
  }

  function runViewTransition(updateFn) {
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (!document.startViewTransition || reduceMotion) {
      updateFn();
      return;
    }
    document.documentElement.classList.add("vt-list-only");
    const vt = document.startViewTransition(() => {
      updateFn();
    });
    vt.finished.finally(() => {
      document.documentElement.classList.remove("vt-list-only");
    });
  }

  function setCollapsibleState(el, isOpen, triggerBtn) {
    if (!el) return;
    if (triggerBtn) {
      triggerBtn.setAttribute("aria-expanded", String(isOpen));
    }
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (isOpen) {
      el.classList.remove("hidden");
      el.setAttribute("aria-hidden", "false");
      if (!reduceMotion) void el.offsetHeight;
      el.classList.add("is-open");
    } else {
      el.classList.remove("is-open");
      el.setAttribute("aria-hidden", "true");
      if (reduceMotion) {
        el.classList.add("hidden");
        return;
      }
      const transitions = el.getAnimations
        ? el.getAnimations().filter((anim) => anim instanceof CSSTransition)
        : [];
      if (!transitions.length) {
        el.classList.add("hidden");
        return;
      }
      Promise.allSettled(transitions.map((t) => t.finished)).then(() => {
        if (!el.classList.contains("is-open")) {
          el.classList.add("hidden");
        }
      });
    }
  }

  function attachDialogLightDismiss(dialog) {
    if (!dialog) return;

    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeTopLayer(dialog);
    });

    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (e) => {
      pressedOutside = outside(e);
    });
    dialog.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e)) {
        closeTopLayer(dialog);
      }
    });
  }

  function positionPopoverNearTrigger(popover, trigger) {
    if (!popover || !trigger) return;
    const rect = trigger.getBoundingClientRect();
    const popWidth = Math.min(300, window.innerWidth - 24);
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - popWidth - 12));
    const top = Math.min(rect.bottom + 8, window.innerHeight - 160);
    popover.style.position = "fixed";
    popover.style.top = `${Math.round(top)}px`;
    popover.style.left = `${Math.round(left)}px`;
    popover.style.margin = "0";
  }

  function initAnchoredPopovers() {
    const supportsPopover = Object.hasOwn(HTMLElement.prototype, "popover");
    const supportsAnchorArea = Boolean(window.CSS?.supports?.("position-area: bottom"));

    document.querySelectorAll("[popover]").forEach((popover) => {
      const id = popover.id;
      const trigger = id ? document.querySelector(`[popovertarget="${CSS.escape(id)}"]`) : null;

      if (supportsPopover) {
        if (!supportsAnchorArea && trigger) {
          popover.addEventListener("beforetoggle", (e) => {
            if (e.newState === "open") {
              requestAnimationFrame(() => positionPopoverNearTrigger(popover, trigger));
            }
          });
        }
      } else if (trigger) {
        trigger.addEventListener("click", () => {
          const isOpen = popover.classList.toggle(":popover-open");
          if (isOpen) positionPopoverNearTrigger(popover, trigger);
        });
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape") popover.classList.remove(":popover-open");
        });
      }
    });
  }

  function mergePackageDefaults(serverPackages) {
    const baseById = new Map(PACKAGES.map((p) => [p.package_id, p]));
    return serverPackages.map((p) => {
      const base = baseById.get(p.package_id);
      if (!base) return p;
      return {
        ...base,
        ...p,
        tagline: p.tagline || base.tagline,
        image: p.image || base.image,
        image_500: p.image_500 || base.image_500,
        image_alt: p.image_alt || base.image_alt,
        highlights: p.highlights || base.highlights,
        itinerary: p.itinerary || base.itinerary,
        province_group: p.province_group || base.province_group,
      };
    });
  }

  async function loadPackagesState() {
    let packages;
    try {
      const cached = localStorage.getItem(LS_PACKAGES_KEY);
      packages = cached ? mergePackageDefaults(JSON.parse(cached)) : clone(PACKAGES);
    } catch {
      packages = clone(PACKAGES);
    }

    if (location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/packages");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.packages) && data.packages.length) {
            packages = mergePackageDefaults(data.packages);
            localStorage.setItem(LS_PACKAGES_KEY, JSON.stringify(packages));
          }
        }
      } catch {
        // Fallback ke localStorage
      }
    }
    return packages;
  }

  async function savePackagesState(packages) {
    localStorage.setItem(LS_PACKAGES_KEY, JSON.stringify(packages));
    if (location.protocol.startsWith("http")) {
      try {
        await fetch("/api/packages", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packages }),
        });
      } catch {
        // Tersimpan di localStorage
      }
    }
  }

  async function resetPackagesState() {
    const fresh = clone(PACKAGES);
    localStorage.setItem(LS_PACKAGES_KEY, JSON.stringify(fresh));
    if (location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/packages/reset", { method: "POST" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.packages)) {
            const merged = mergePackageDefaults(data.packages);
            localStorage.setItem(LS_PACKAGES_KEY, JSON.stringify(merged));
            return merged;
          }
        }
      } catch {
        // Offline fallback
      }
    }
    return fresh;
  }

  async function loadBundlesState() {
    let bundles = [];
    try {
      const cached = localStorage.getItem(LS_BUNDLES_KEY);
      bundles = cached ? JSON.parse(cached) : [];
    } catch {
      bundles = [];
    }

    if (location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/bundles");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.bundles)) {
            bundles = data.bundles;
            localStorage.setItem(LS_BUNDLES_KEY, JSON.stringify(bundles));
          }
        }
      } catch {
        // Fallback ke localStorage
      }
    }
    return bundles;
  }

  async function saveBundleRecord(payload, fallbackRecord) {
    let record = fallbackRecord;
    if (location.protocol.startsWith("http")) {
      try {
        const res = await fetch("/api/bundles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.bundle) record = data.bundle;
        }
      } catch {
        // Fallback lokal
      }
    }
    const prev = await loadBundlesState();
    const next = [record, ...prev.filter((b) => b.booking_code !== record.booking_code)].slice(0, 30);
    localStorage.setItem(LS_BUNDLES_KEY, JSON.stringify(next));
    return { record, list: next };
  }

  async function deleteBundleRecord(code) {
    let current = [];
    try {
      const cached = localStorage.getItem(LS_BUNDLES_KEY);
      current = cached ? JSON.parse(cached) : [];
    } catch {
      current = [];
    }
    const next = current.filter((b) => b.booking_code !== code);
    localStorage.setItem(LS_BUNDLES_KEY, JSON.stringify(next));

    if (location.protocol.startsWith("http")) {
      try {
        await fetch(`/api/bundles/${encodeURIComponent(code)}`, { method: "DELETE" });
      } catch {
        // Sudah terhapus di localStorage
      }
    }
    return next;
  }

  root.NusantaraShared = {
    rp,
    esc,
    clone,
    closeTopLayer,
    runViewTransition,
    setCollapsibleState,
    attachDialogLightDismiss,
    initAnchoredPopovers,
    loadPackagesState,
    savePackagesState,
    resetPackagesState,
    loadBundlesState,
    saveBundleRecord,
    deleteBundleRecord,
  };
})(window);
