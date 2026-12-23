/* ==========================================================================
   js/sync-theme.js - Syncs hot-swapped wallpaper, auto-extracted accent
   colors, and live blur into Settings, Friends, Context Menus & Toasts
   ========================================================================== */
(() => {
    if (window.__betterSteamSyncLoaded) return;
    window.__betterSteamSyncLoaded = true;

    const DB_NAME = "BetterSteamDB";
    const STORE_NAME = "assets";
    const BG_KEY = "wallpaper";
    const PALETTE_KEY = "bs_auto_palette";
    const BLUR_KEY = "bs_live_blur";
    const DEFAULT_BG_URL = "https://millennium.host/v1/themes/Better%20Steam/assets/bg-default.jpg";

    function applyPalette(palette) {
        const root = document.documentElement;
        const enabled = getComputedStyle(root).getPropertyValue("--bs-auto-accent-enabled").trim();
        if (enabled === "0" || !palette) return;
        root.style.setProperty("--bs-auto-accent", palette.accent);
        root.style.setProperty("--bs-auto-accent-bright", palette.bright);
        root.style.setProperty("--bs-auto-accent-alt", palette.alt);
    }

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

    async function loadWallpaper() {
        try {
            const db = await openDB();
            const dataUrl = await new Promise((resolve, reject) => {
                const tx = db.transaction(STORE_NAME, "readonly");
                const req = tx.objectStore(STORE_NAME).get(BG_KEY);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
            const target = dataUrl || DEFAULT_BG_URL;
            document.documentElement.style.setProperty("--bs-bg-url", `url("${target}")`);
        } catch {}
    }

    async function syncAll() {
        try {
            const cached = JSON.parse(localStorage.getItem(PALETTE_KEY) || "null");
            if (cached) applyPalette(cached);
            const blur = localStorage.getItem(BLUR_KEY);
            if (blur) document.documentElement.style.setProperty("--bs-bg-blur", `${blur}px`);
        } catch {}
        await loadWallpaper();
    }

    if (typeof BroadcastChannel === "function") {
        const ch = new BroadcastChannel("better-steam-sync");
        ch.onmessage = ({ data }) => {
            if (!data) return;
            if (data.type === "wallpaper-update") {
                loadWallpaper();
                if (data.palette) applyPalette(data.palette);
            } else if (data.type === "blur-update" && data.blur) {
                document.documentElement.style.setProperty("--bs-bg-blur", data.blur);
            }
        };
    }

    syncAll();
})();
