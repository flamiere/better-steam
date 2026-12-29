# Better Steam

> Frosted-glass dark gothic theme for **Steam** powered by **Millennium** — featuring hot-swappable 16:9 wallpapers, automatic adaptive accent extraction, a floating glass capsule header, persistent store sidebar, asymmetric dual-spark cover borders, and an interactive **Dynamic Island**.

![Theme Version](https://img.shields.io/badge/version-1.0.0-F07FAE?style=flat-square)
![Framework](https://img.shields.io/badge/Millennium-Steam%20Theme-1D151A?style=flat-square&logo=steam)
![License](https://img.shields.io/badge/license-MIT-7EE2A8?style=flat-square)

---

## Features

- **Frosted-Glass 16:9 Wallpaper Everywhere** — Subtle frosted-glass blur (`6px` default), icy micro-grain veil, and translucent surfaces across Library, Game Pages, Downloads, Settings, Friends & Chat, Popups, Toasts, Login, and Store/Community.
- **1-Click Wallpaper Hot-Swap + Auto-Accent Extraction** — Swap to any image from disk via the top bar **«Фон»** button or the Dynamic Island. Stored in IndexedDB, synced live across all Steam windows via `BroadcastChannel`, with a Canvas HSL vibrancy analyzer that automatically extracts matching accent colors (falling back to **Rose Ash** `#F07FAE`).
- **Floating Capsule Header (Variant A)** — Custom gothic crest + `Better Steam` wordmark, centered frosted glass navigation pill, quick wallpaper hot-swap button, and wallet balance in its standard header spot protected by a **frosted blur + animated snow spoiler** until hovered.
- **Persistent Library Sidebar** — Keep your game list visible while browsing the Store and Community tabs (toggleable in Millennium settings).
- **Asymmetric Dual-Spark Cover Borders** — Two glowing accent sparks race asymmetrically around game cover borders on hover (pure GPU `@property` conic-gradient animation).
- **Interactive Dynamic Island (Visible on Every Tab)** — Compact bottom-center frosted pill visible across Library, Store, Community, Profile, and Workshop, displaying live download progress (with mini progress strip) or your currently running game. Click to expand for detailed download status, quick jumps to Downloads, Friends, Add Game, Wallpaper Hot-Swap, Reset, and a live blur slider.
- **Gothic × Modern Typography** — **Grenze Gotisch** (Latin & logo) seamlessly paired with **Cormorant Unicase** (Cyrillic headings), **Inter** (UI body), and **Geist Mono** (numbers, percentages, dates).
- **High-Contrast Game Pages** — Denser frosted glass cards for crisp readability paired with a sleek glass **Play** button featuring a glowing accent rim.

---

## Installation

### Requirements
- [Millennium](https://steambrew.app/) installed for desktop Steam.

### Install via Millennium
1. Download or clone this repository into your Millennium themes directory:
   ```
   <Steam>\millennium\themes\Better Steam
   ```
   *(Default Windows path: `C:\Program Files (x86)\Steam\millennium\themes\Better Steam`)*
2. Open Steam → **Steam → Millennium → Themes** and select **Better Steam**.
3. Make sure **Allow Styles** and **Allow Scripts** are enabled.
4. Restart Steam.

---

## Theme Settings (Millennium UI)

| Setting | Tab | Description |
| :--- | :--- | :--- |
| **Background blur** | Appearance | Frosted-glass blur strength (`0–24px`, default `6px`) |
| **Background brightness** | Appearance | Wallpaper brightness (`35–100%`, default `70%`) |
| **Panel opacity** | Appearance | Glass panel density (`25–90%`, default `52%`) |
| **Auto accent from wallpaper** | Appearance | Auto-extract accent from active wallpaper vs Rose Ash / manual Colors |
| **Cover spark border** | Appearance | Toggle asymmetric dual-spark hover borders on game covers |
| **Performance mode** | Appearance | `Full` / `Low` (disables heavy backdrop blurs & continuous sparks) |
| **Bottom bar** | Layout | `Dynamic Island` (default) or `Classic glass` bar |
| **Always show library sidebar** | Layout | Keep library game list visible on Store & Community tabs |
| **What's New shelf** | Layout | Show or hide the What's New shelf |
| **Wallet balance** | Layout | `Blur + Snow` spoiler until hovered (default), `Always clear`, or `Hide` |

---

## Project Structure

```text
Better Steam/
├── skin.json                # Millennium manifest, settings & window patches
├── main.css                 # Main desktop window stylesheet entry point
├── root-colors.css          # Customizable Rose Ash fallback colors
├── popup.css                # Context menus & dropdowns
├── toast.css                # Desktop notification toasts
├── overlay.css              # In-game overlay styling
├── login.css                # Sign-in / startup window
├── webkit.css               # Store & Community web styling
├── css/                     # Modular UI stylesheets (tokens, base, background, header, library, dynamic-island, game-page, downloads, settings, friends)
├── options/                 # Toggleable Millennium condition stylesheets
├── js/
│   ├── better-steam.js      # Hot-swap wallpaper, Canvas auto-accent, sliding nav pill, Dynamic Island
│   └── sync-theme.js        # Live cross-window theme & wallpaper sync
└── assets/
    ├── bg-default.jpg       # Default 16:9 wallpaper
    └── fonts/               # Bundled OFL fonts (Grenze Gotisch, Cormorant Unicase, Inter, Geist Mono)
```

---

## Credits & License

- Fonts bundled under the SIL Open Font License (OFL): **Grenze Gotisch**, **Cormorant Unicase**, **Inter**, **Geist Mono**.
- Licensed under the [MIT License](LICENSE).
