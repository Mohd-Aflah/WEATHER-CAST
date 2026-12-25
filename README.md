<div align="center">
  <img src="public/favicon.svg" alt="Weather-Cast Logo" width="100" />
  <h1>Weather-Cast</h1>
  <p><strong>A modern, futuristic weather platform with real-time data, 3D globe visualization, and advanced analytics.</strong></p>

  <p>
    <a href="https://weathercast.aflah.xyz">
      <img src="https://img.shields.io/badge/Live%20Demo-weathercast.aflah.xyz-8B5CF6?style=flat&logo=google-chrome&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/Mohd-Aflah/WEATHER-CAST/actions/workflows/ci.yml">
      <img src="https://github.com/Mohd-Aflah/WEATHER-CAST/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
    </a>
    <img src="https://img.shields.io/badge/version-1.2.0-8B5CF6?style=flat" alt="Version 1.2.0" />
    <img src="https://img.shields.io/badge/license-MIT-22c55e?style=flat" alt="MIT License" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat&logo=typescript" alt="TypeScript" />
  </p>

  <p>
    🌐 <a href="https://weathercast.aflah.xyz"><strong>weathercast.aflah.xyz</strong></a> &nbsp;·&nbsp;
    Developed by <a href="https://aflah.xyz"><strong>Mohd-Aflah</strong></a> &nbsp;·&nbsp;
    <a href="mailto:support@aflah.xyz">support@aflah.xyz</a>
  </p>
</div>

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🌍 **Interactive 3D Globe** | Click any country on a WebGL Earth (with a live cloud layer) for instant conditions |
| 🔎 **Smart Search** | Debounced city autocomplete with keyboard navigation, `/` shortcut, favorites & recent chips |
| ☁️ **Real-time Weather** | Current conditions, 48-hour and 5-day forecasts — all shown in the city's **local time** |
| ⚠️ **Next-24h Alerts** | Plain-language heads-ups for rain, storms, snow, strong wind, heat and cold |
| ⭐ **Favorites & Auto-refresh** | Star cities, one-tap switching, last location restored on reload, data refreshed every 10 minutes on every page |
| 🌡️ **°C / °F Toggle** | One click switches temperature, wind (m/s ↔ mph) and visibility units everywhere |
| 📊 **Analytics** | Theme-aware charts: temperature, feels-like, rain chance, humidity, pressure, dew point, wind |
| 🗺️ **Weather Maps** | Rain, wind, temperature, cloud and pressure overlays with opacity control and legends |
| 📍 **Weather Anywhere** | Tap any point on the map for the conditions there |
| ✈️ **Travel Planner** | Compare cities side by side; your list is saved and opens straight into the dashboard |
| 🔭 **Astronomy** | Twilight & golden hours, moon phase, moonrise/moonset, planets visible tonight, UV estimate — computed locally |
| 💡 **Insights** | Best time to be outside in the next 24 hours, activity scores, what to wear, daily summary, AQI and pollutant breakdown |
| 🔗 **Share Links** | Copy a link that opens the exact place you're looking at |
| 📱 **Installable & Offline** | Add it to your phone or desktop; it opens without internet and shows the last saved weather (up to 24 hours old) |
| 🌙 **Dark / Light Mode** | Persistent preference with no flash on load |
| ⚡ **Performance** | Route-level code splitting — the 3D globe, charts and maps load only on the pages that use them |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | [React 19](https://react.dev) + [TypeScript 5](https://www.typescriptlang.org) |
| **Build Tool** | [Vite 6](https://vitejs.dev) |
| **Routing** | [Wouter 3](https://github.com/molefrog/wouter) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) |
| **Animations** | [Framer Motion](https://www.framer.com/motion/) |
| **3D Globe** | [Three.js](https://threejs.org) + [react-globe.gl](https://github.com/vasturiano/react-globe.gl) |
| **Maps** | [Leaflet](https://leafletjs.com) + [React Leaflet](https://react-leaflet.js.org) |
| **State Management** | [Zustand 5](https://zustand.docs.pmnd.rs) (with localStorage persistence) |
| **Charts** | [Recharts](https://recharts.org) |
| **Weather API** | [OpenWeatherMap API](https://openweathermap.org/api) |
| **CI/CD** | [GitHub Actions](https://github.com/features/actions) |

---

## 🗂 Project Architecture

```
Weather-Cast/
├── .github/workflows/ci.yml    # GitHub Actions: type-check + tests + build
├── public/                     # icons, PWA manifest, social image, sitemap, security headers
├── tests/app.test.mjs          # Automated tests (`npm test`)
├── tools/                      # Offline service worker, demo data and build plugins
├── src/
│   ├── components/
│   │   ├── EarthErrorBoundary.tsx  # Falls back to a CSS Earth if WebGL fails
│   │   ├── EarthFallback.tsx       # CSS-only Earth
│   │   ├── GlassCard.tsx           # Glass-morphism card
│   │   ├── InteractiveGlobe.tsx    # react-globe.gl globe with clouds & country picking
│   │   ├── Layout.tsx              # Top navigation, unit/theme toggles, startup location
│   │   ├── LoadingScreen.tsx       # Route loading animation
│   │   ├── PageErrorBoundary.tsx   # Recoverable message instead of a blank page
│   │   ├── PageState.tsx           # Shared page title / empty state / section helpers
│   │   └── WeatherIcon.tsx         # Animated weather icons
│   ├── hooks/
│   │   ├── use-now.ts              # Live clock
│   │   ├── use-units.ts            # °C/°F + wind unit formatters
│   │   └── use-weather.ts          # Race-safe weather loading (search, coords, geolocation)
│   ├── lib/
│   │   ├── astro.ts                # Sun, moon & planet calculations (no dependencies)
│   │   ├── insights.ts             # Activity scores & best time outside
│   │   ├── share.ts                # Share links
│   │   ├── store.ts                # Zustand store (persisted favorites, recents, units…)
│   │   ├── theme-provider.tsx      # Dark/light theme + chart colours
│   │   ├── utils.ts                # `cn()` class merger
│   │   └── weather-api.ts          # OpenWeatherMap client + helpers
│   ├── pages/                      # Home, Dashboard, Analytics, Maps, Travel, Insights, Astronomy, 404
│   ├── App.tsx                     # Providers + lazy routes
│   ├── main.tsx                    # Entry point
│   └── index.css                   # Tailwind theme + global styles
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v22 or higher
- **npm** v10 or higher
- A free **OpenWeatherMap API key** — [get one here](https://home.openweathermap.org/users/sign_up)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Mohd-Aflah/WEATHER-CAST.git
cd WEATHER-CAST

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Then edit .env and add your OpenWeatherMap API key:
#   VITE_OPENWEATHER_API_KEY=your_key_here

# 4. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with HMR |
| `npm run demo` | Try the whole app with sample data — no API key needed |
| `npm run build` | Build optimized production bundle |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the automated tests |
| `npm run typecheck` | Run TypeScript type checking (no emit) |

---

## 🔑 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_OPENWEATHER_API_KEY` | ✅ Yes | Your OpenWeatherMap API key. Get a free key at [openweathermap.org/api](https://openweathermap.org/api). |

> **Security:** Never commit your `.env` file. It is listed in `.gitignore`. Note that any `VITE_` variable is embedded in the client bundle, so restrict the key in your OpenWeatherMap account if the site is public.

---

## 🚢 Deployment

> **Live:** [weathercast.aflah.xyz](https://weathercast.aflah.xyz)

### GitHub Actions (CI/CD)

The included workflow (`.github/workflows/ci.yml`) runs on every push to `main`, `Working-branch` and `Prod-branch`, and on pull requests:
1. Type checking (`npm run typecheck`)
2. Tests (`npm test`)
3. Production build (`npm run build`)

To enable the build in CI, add your API key as a **GitHub Actions Secret**:
> Repository → Settings → Secrets and variables → Actions → New repository secret  
> Name: `VITE_OPENWEATHER_API_KEY` | Value: `your_key_here`

### Manual / Static Hosting

```bash
npm run build
# Upload the contents of the `dist/` folder to any static host:
# Vercel, Netlify, Cloudflare Pages, GitHub Pages, etc.
```

---

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m "feat: add my feature"`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

Please make sure `npm run typecheck`, `npm test` and `npm run build` pass before submitting.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 👤 Author

**Mohd-Aflah**

- 🌐 Website: [aflah.xyz](https://aflah.xyz)
- 📧 Email: [support@aflah.xyz](mailto:support@aflah.xyz)
- 🐙 GitHub: [@Mohd-Aflah](https://github.com/Mohd-Aflah)

---

<div align="center">
  <p>Made with ❤️ by <a href="https://aflah.xyz">Mohd-Aflah</a></p>
</div>
