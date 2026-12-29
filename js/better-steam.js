/* ==========================================================================
   js/better-steam.js - Better Steam interactive engine:
   1. Hot-Swap Wallpaper (IndexedDB persistence + BroadcastChannel sync)
   2. Canvas Auto-Accent Color Extractor (Rose Ash fallback)
   3. Floating Capsule Sliding Nav Pill
   4. Top Bar Quick Hot-Swap Button
   5. Interactive Morphing Dynamic Island (Downloads, Running Game, Friends,
      Add Game, Wallpaper Swap, Live Blur Control)
   ========================================================================== */
(() => {
    if (window.__betterSteamLoaded) return;
    window.__betterSteamLoaded = true;

    const DB_NAME = "BetterSteamDB";
    const STORE_NAME = "assets";
    const BG_KEY = "wallpaper";
    const PALETTE_KEY = "bs_auto_palette";
    const BLUR_KEY = "bs_live_blur";
    const DEFAULT_BG_URL = "https://millennium.host/v1/themes/Better%20Steam/assets/bg-default.jpg";

    const channel = typeof BroadcastChannel === "function"
        ? new BroadcastChannel("better-steam-sync")
        : null;

    // ----------------------------------------------------------------------
    // IndexedDB helpers for storing full-resolution hot-swapped wallpapers
    // ----------------------------------------------------------------------
    function openDB() {
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = () => {
                if (!req.result.objectStoreNames.contains(STORE_NAME)) {
                    req.result.createObjectStore(STORE_NAME);
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    async function dbGet(key) {
        try {
            const db = await openDB();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, "readonly");
                const req = tx.objectStore(STORE_NAME).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        } catch {
            return null;
        }
    }

    async function dbSet(key, value) {
        try {
            const db = await openDB();
            return await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, "readwrite");
                const req = value === null
                    ? tx.objectStore(STORE_NAME).delete(key)
                    : tx.objectStore(STORE_NAME).put(value, key);
                req.onsuccess = () => resolve(true);
                req.onerror = () => reject(req.error);
            });
        } catch {
            return false;
        }
    }

    // ----------------------------------------------------------------------
    // Color math & Canvas Auto-Accent Extractor
    // ----------------------------------------------------------------------
    function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h = 0, s = 0;
        const l = (max + min) / 2;
        if (max !== min) {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return [h * 360, s, l];
    }

    function hslToHex(h, s, l) {
        h = ((h % 360) + 360) % 360;
        const c = (1 - Math.abs(2 * l - 1)) * s;
        const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
        const m = l - c / 2;
        let r = 0, g = 0, b = 0;
        if (h < 60) [r, g, b] = [c, x, 0];
        else if (h < 120) [r, g, b] = [x, c, 0];
        else if (h < 180) [r, g, b] = [0, c, x];
        else if (h < 240) [r, g, b] = [0, x, c];
        else if (h < 300) [r, g, b] = [x, 0, c];
        else [r, g, b] = [c, 0, x];
        const toHex = v => Math.round((v + m) * 255).toString(16).padStart(2, "0");
        return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    }

    function extractPaletteFromImage(src) {
        return new Promise(resolve => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.onload = () => {
                try {
                    const w = 64, h = 36;
                    const canvas = document.createElement("canvas");
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext("2d", { willReadFrequently: true });
                    ctx.drawImage(img, 0, 0, w, h);
                    const data = ctx.getImageData(0, 0, w, h).data;

                    const bins = Array.from({ length: 24 }, () => ({ weight: 0, hSum: 0, sSum: 0, lSum: 0 }));
                    for (let i = 0; i < data.length; i += 4) {
                        const r = data[i], g = data[i + 1], b = data[i + 2];
                        const [hue, sat, lig] = rgbToHsl(r, g, b);
                        if (sat < 0.22 || lig < 0.14 || lig > 0.88) continue;
                        const idx = Math.floor(hue / 15) % 24;
                        const weight = sat * sat * (1 - Math.abs(lig - 0.52));
                        bins[idx].weight += weight;
                        bins[idx].hSum += hue * weight;
                        bins[idx].sSum += sat * weight;
                        bins[idx].lSum += lig * weight;
                    }

                    bins.sort((a, b) => b.weight - a.weight);
                    if (!bins[0] || bins[0].weight <= 0.01) {
                        resolve(null);
                        return;
                    }

                    const top = bins[0];
                    const mainHue = top.hSum / top.weight;
                    const mainSat = Math.min(0.86, Math.max(0.55, top.sSum / top.weight));
                    const accent = hslToHex(mainHue, mainSat, 0.70);
                    const bright = hslToHex(mainHue, Math.min(0.92, mainSat + 0.06), 0.80);

                    // Pick a secondary hue for the second asymmetric cover spark
                    let altHue = (mainHue + 28) % 360;
                    if (bins[1] && bins[1].weight > top.weight * 0.22) {
                        altHue = bins[1].hSum / bins[1].weight;
                    }
                    const alt = hslToHex(altHue, Math.min(0.90, mainSat), 0.84);
                    resolve({ accent, bright, alt });
                } catch {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    function applyPalette(palette) {
        const root = document.documentElement;
        const enabled = getComputedStyle(root).getPropertyValue("--bs-auto-accent-enabled").trim();
        if (enabled === "0") return;
        if (!palette) {
            root.style.removeProperty("--bs-auto-accent");
            root.style.removeProperty("--bs-auto-accent-bright");
            root.style.removeProperty("--bs-auto-accent-alt");
            return;
        }
        root.style.setProperty("--bs-auto-accent", palette.accent);
        root.style.setProperty("--bs-auto-accent-bright", palette.bright);
        root.style.setProperty("--bs-auto-accent-alt", palette.alt);
    }

    async function applyWallpaper(dataUrl, shouldExtract = true) {
        const root = document.documentElement;
        const target = dataUrl || DEFAULT_BG_URL;
        root.style.setProperty("--bs-bg-url", `url("${target}")`);

        let palette = null;
        if (shouldExtract) {
            palette = await extractPaletteFromImage(target);
            if (palette) {
                try { localStorage.setItem(PALETTE_KEY, JSON.stringify(palette)); } catch {}
            }
            applyPalette(palette);
        }

        channel?.postMessage({
            type: "wallpaper-update",
            hasCustom: Boolean(dataUrl),
            palette
        });
    }

    let isPickingWallpaper = false;

    function openWallpaperPicker() {
        isPickingWallpaper = true;
        const clearGuard = () => {
            setTimeout(() => { isPickingWallpaper = false; }, 600);
        };
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/png,image/jpeg,image/webp,image/gif,image/avif";
        input.addEventListener("cancel", clearGuard, { once: true });
        window.addEventListener("focus", clearGuard, { once: true });
        input.onchange = () => {
            clearGuard();
            const file = input.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async () => {
                const dataUrl = String(reader.result || "");
                if (!dataUrl) return;
                await dbSet(BG_KEY, dataUrl);
                await applyWallpaper(dataUrl, true);
            };
            reader.readAsDataURL(file);
        };
        input.click();
    }

    async function resetWallpaper() {
        await dbSet(BG_KEY, null);
        try { localStorage.removeItem(PALETTE_KEY); } catch {}
        await applyWallpaper(null, true);
    }

    // ----------------------------------------------------------------------
    // Sliding active pill inside the floating capsule nav
    // ----------------------------------------------------------------------
    function setupNavPill() {
        const wrapper = document.querySelector(".SuperNavBar .SuperNav > .MenuWrapper");
        if (!wrapper) return false;

        let pill = document.getElementById("bs-nav-pill");
        if (!pill) {
            pill = document.createElement("div");
            pill.id = "bs-nav-pill";
            wrapper.prepend(pill);
        }

        const updatePill = () => {
            const active = wrapper.querySelector(".SuperNavMenu.Selected > .MenuButton");
            if (!active) {
                pill.classList.remove("is-ready");
                return;
            }
            const wrapRect = wrapper.getBoundingClientRect();
            const btnRect = active.getBoundingClientRect();
            const x = btnRect.left - wrapRect.left;
            pill.style.width = `${btnRect.width}px`;
            pill.style.transform = `translateX(${x}px)`;
            pill.classList.add("is-ready");
        };

        updatePill();
        const mo = new MutationObserver(updatePill);
        mo.observe(wrapper, { subtree: true, attributes: true, attributeFilter: ["class"] });
        const ro = new ResizeObserver(updatePill);
        ro.observe(wrapper);
        window.addEventListener("resize", updatePill);
        return true;
    }

    // ----------------------------------------------------------------------
    // Top Bar Quick Hot-Swap Button
    // ----------------------------------------------------------------------
    function setupTopBarSwapButton() {
        const controls = document.querySelector(".TitleBarControls, .lTKivHuJlDM-");
        if (!controls || document.getElementById("bs-bg-swap-btn")) return Boolean(controls);

        const btn = document.createElement("button");
        btn.id = "bs-bg-swap-btn";
        btn.type = "button";
        btn.title = "Сменить фон (Hot-Swap) + авто-подбор цвета";
        btn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="3"></rect>
                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                <path d="M21 15l-5-5L5 21"></path>
            </svg>
            <span>Фон</span>
        `;
        btn.addEventListener("click", e => {
            e.stopPropagation();
            openWallpaperPicker();
        });
        controls.prepend(btn);
        return true;
    }

    // ----------------------------------------------------------------------
    // Interactive Morphing Dynamic Island
    // ----------------------------------------------------------------------
    function setupDynamicIsland() {
        if (document.getElementById("bs-dynamic-island")) return;
        document.documentElement.classList.add("bs-island-active");

        const island = document.createElement("div");
        island.id = "bs-dynamic-island";
        island.dataset.mode = "idle";
        island.innerHTML = `
            <div class="bs-island-pill" role="button" tabindex="0" aria-expanded="false">
                <div class="bs-island-left">
                    <span class="bs-island-dot"></span>
                    <span class="bs-island-title">Better Steam</span>
                </div>
                <span class="bs-island-meta">Готов</span>
                <svg class="bs-island-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="18 15 12 9 6 15"></polyline>
                </svg>
            </div>
            <div class="bs-island-mini-bar"><div class="bs-island-mini-fill"></div></div>
            <div class="bs-island-body">
                <div class="bs-island-status-card">
                    <div class="bs-island-status-row">
                        <span class="bs-island-status-heading">Better Steam</span>
                        <span class="bs-island-meta bs-island-detail-pct">Нет загрузок</span>
                    </div>
                    <div class="bs-island-status-sub">Нажмите кнопку ниже для быстрого действия</div>
                    <div class="bs-island-progress-track" style="display:none">
                        <div class="bs-island-progress-fill"></div>
                    </div>
                </div>
                <div class="bs-island-actions">
                    <button type="button" class="bs-island-btn" data-act="downloads">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                        <span>Загрузки</span>
                    </button>
                    <button type="button" class="bs-island-btn" data-act="friends">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                        <span>Друзья</span>
                    </button>
                    <button type="button" class="bs-island-btn" data-act="addgame">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        <span>Добавить</span>
                    </button>
                    <button type="button" class="bs-island-btn" data-act="swapbg">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>
                        <span>Фон</span>
                    </button>
                </div>
                <div class="bs-island-footer">
                    <div class="bs-island-slider-wrap">
                        <span>Блюр</span>
                        <input id="bs-island-blur" type="range" min="0" max="24" step="1" value="6" />
                        <span id="bs-island-blur-val">6px</span>
                    </div>
                    <button type="button" class="bs-island-reset-btn" data-act="resetbg">Сброс фона</button>
                </div>
            </div>
        `;
        document.body.appendChild(island);

        const pill = island.querySelector(".bs-island-pill");
        const titleEl = island.querySelector(".bs-island-title");
        const metaEl = island.querySelector(".bs-island-pill .bs-island-meta");
        const miniFill = island.querySelector(".bs-island-mini-fill");
        const headingEl = island.querySelector(".bs-island-status-heading");
        const subEl = island.querySelector(".bs-island-status-sub");
        const detailPctEl = island.querySelector(".bs-island-detail-pct");
        const progTrack = island.querySelector(".bs-island-progress-track");
        const progFill = island.querySelector(".bs-island-progress-fill");
        const blurInput = island.querySelector("#bs-island-blur");
        const blurVal = island.querySelector("#bs-island-blur-val");

        const toggleExpand = force => {
            const next = typeof force === "boolean" ? force : !island.classList.contains("is-expanded");
            island.classList.toggle("is-expanded", next);
            document.documentElement.classList.toggle("bs-island-expanded", next);
            pill.setAttribute("aria-expanded", String(next));
        };

        pill.addEventListener("click", e => {
            e.stopPropagation();
            toggleExpand();
        });

        pill.addEventListener("keydown", e => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                toggleExpand();
            } else if (e.key === "Escape") {
                toggleExpand(false);
            }
        });

        document.addEventListener("click", e => {
            if (!island.contains(e.target) && island.classList.contains("is-expanded")) {
                toggleExpand(false);
            }
        });

        // Collapse expanded island cleanly if user clicks inside the native Store/Community BrowserView
        window.addEventListener("blur", () => {
            if (!isPickingWallpaper && island.classList.contains("is-expanded")) {
                toggleExpand(false);
            }
        });

        // Quick blur slider synced with CSS + other windows
        const savedBlur = localStorage.getItem(BLUR_KEY);
        if (savedBlur) {
            blurInput.value = savedBlur;
            blurVal.textContent = `${savedBlur}px`;
            document.documentElement.style.setProperty("--bs-bg-blur", `${savedBlur}px`);
        }

        blurInput.addEventListener("input", () => {
            const v = blurInput.value;
            blurVal.textContent = `${v}px`;
            document.documentElement.style.setProperty("--bs-bg-blur", `${v}px`);
            try { localStorage.setItem(BLUR_KEY, v); } catch {}
            channel?.postMessage({ type: "blur-update", blur: `${v}px` });
        });

        // Action handlers delegating cleanly to Steam's native controls (readable + Dec 2026 hashes + steam:// fallback)
        island.addEventListener("click", e => {
            const btn = e.target.closest("[data-act]");
            if (!btn) return;
            const act = btn.dataset.act;
            if (act === "downloads") {
                const target = document.querySelector(".BottomBar .DownloadStatus .DownloadStatusContent, ._--1xTZwIX4E- .kQa4r1iuV-g-, .BottomBar .DownloadStatus, ._--1xTZwIX4E- .sefPSwJDinI-");
                if (target) target.click();
                else window.location.href = "steam://open/downloads";
                toggleExpand(false);
            } else if (act === "friends") {
                const target = document.querySelector(".BottomBar .FriendsButton, ._--1xTZwIX4E- .h6ztqgqtW-M-");
                if (target) target.click();
                else window.location.href = "steam://open/friends";
                toggleExpand(false);
            } else if (act === "addgame") {
                const target = document.querySelector(".BottomBar .AddGameButton, ._--1xTZwIX4E- .HlivdmRReCw-");
                if (target) target.click();
                else window.location.href = "steam://open/addnonsteamgame";
                toggleExpand(false);
            } else if (act === "swapbg") {
                openWallpaperPicker();
            } else if (act === "resetbg") {
                resetWallpaper();
            }
        });

        // Live Steam state monitor (Downloads -> Running Game -> Idle; readable + Dec 2026 hashes)
        const pollState = () => {
            const dlDetailed = document.querySelector(".BottomBar .DownloadStatus .DetailedDownloadProgress, ._--1xTZwIX4E- .sefPSwJDinI- .QrVkgXNtTlA-");
            if (dlDetailed) {
                const statusText = dlDetailed.querySelector(".StatusLine .Status:not(.Percentage), .YSD4b7y6ZCc-:not(.FlX-tslhafk-)")?.textContent?.trim() || "Загрузка...";
                const pctText = dlDetailed.querySelector(".StatusLine .Status.Percentage, .FlX-tslhafk-")?.textContent?.trim() || "";
                const pctNum = parseFloat(pctText.replace(",", ".").replace("%", "")) || 0;

                island.dataset.mode = "downloading";
                titleEl.textContent = statusText;
                metaEl.textContent = pctText || "Загрузка";
                miniFill.style.width = `${Math.min(100, Math.max(0, pctNum))}%`;

                headingEl.textContent = "Активная загрузка";
                subEl.textContent = statusText;
                detailPctEl.textContent = pctText || "В процессе";
                progTrack.style.display = "block";
                progFill.style.width = `${Math.min(100, Math.max(0, pctNum))}%`;
                return;
            }

            const runningRow = document.querySelector(".ReactVirtualized__List .Container.Running .GameListEntryContainer");
            if (runningRow) {
                const gameName = runningRow.textContent?.trim() || "Игра запущена";
                island.dataset.mode = "playing";
                titleEl.textContent = gameName;
                metaEl.textContent = "В игре";
                headingEl.textContent = "Запущена игра";
                subEl.textContent = gameName;
                detailPctEl.textContent = "LIVE";
                progTrack.style.display = "none";
                return;
            }

            const queueText = document.querySelector(".BottomBar .DownloadStatus .Queue, ._--1xTZwIX4E- .sefPSwJDinI- .KzxmdBLQwa0-")?.textContent?.trim();
            island.dataset.mode = "idle";
            titleEl.textContent = "Better Steam";
            metaEl.textContent = queueText || "Остров";
            headingEl.textContent = "Better Steam";
            subEl.textContent = queueText ? `Статус загрузок: ${queueText}` : "Быстрый доступ к загрузкам, друзьям и фону";
            detailPctEl.textContent = "Активен";
            progTrack.style.display = "none";
        };

        pollState();
        setInterval(pollState, 1500);
    }

    // ----------------------------------------------------------------------
    // Boot sequence (NEVER block UI mount on IndexedDB or image decoding!)
    // ----------------------------------------------------------------------
    function init() {
        // 1. Mount Dynamic Island & Top Bar Hot-Swap button IMMEDIATELY
        setupDynamicIsland();
        let retries = 0;
        const mountUI = () => {
            const okBtn = setupTopBarSwapButton();
            if (!okBtn && retries++ < 30) {
                setTimeout(mountUI, 350);
            }
        };
        mountUI();

        // 2. Apply cached palette immediately to avoid any flash
        try {
            const cached = JSON.parse(localStorage.getItem(PALETTE_KEY) || "null");
            if (cached) applyPalette(cached);
        } catch {}

        // 3. Load custom wallpaper from IndexedDB & extract accent asynchronously
        (async () => {
            try {
                const savedBg = await dbGet(BG_KEY);
                await applyWallpaper(savedBg, true);
            } catch (err) {
                console.warn("[Better Steam] Wallpaper init:", err);
            }
        })();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
