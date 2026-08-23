<div align="center">
  <img src="public/favicon.svg" alt="Weather-Cast Logo" width="100" />
  <h1>Weather-Cast</h1>
  <p><strong>A modern, futuristic weather platform with real-time data, 3D globe visualization, and advanced analytics.</strong></p>

  <p>
    <a href="https://weathercast.aflah.xyz">
      <img src="https://img.shields.io/badge/Live%20Demo-weathercast.aflah.xyz-8B5CF6?style=flat&logo=google-chrome&logoColor=white" alt="Live Demo" />
    </a>
    <a href="https://github.com/Mohd-Aflah/Weather-Cast/actions/workflows/ci.yml">
      <img src="https://github.com/Mohd-Aflah/Weather-Cast/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
    </a>
    <img src="https://img.shields.io/badge/version-1.0.0-8B5CF6?style=flat" alt="Version 1.0.0" />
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
| 🌍 **Interactive 3D Globe** | Click any country on a WebGL-rendered Earth to get instant weather data |
| ☁️ **Real-time Weather** | Live conditions, 7-day forecast, and hourly breakdowns via OpenWeatherMap |
| 📊 **Analytics** | Temperature trends, precipitation charts, and multi-metric comparisons |
| 🗺️ **Weather Maps** | Live tile overlays (precipitation, temperature, wind, clouds) on an interactive map |
| ✈️ **Travel Planner** | Compare weather across multiple destinations at a glance |
| 🔭 **Astronomy** | Sunrise/sunset, golden hour, moon phase, and UV index |
| 💡 **Insights** | Air Quality Index (AQI), visibility, pressure, and comfort level breakdowns |
| 🌙 **Dark / Light Mode** | System-aware with one-click toggle and persistent preference |
| 📱 **Fully Responsive** | Optimized for mobile, tablet, and desktop |
| ⚡ **Performance** | Code-split lazy pages, manual Rollup chunks, Vite production build |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | [React 19](https://react.dev) + [TypeScript 5](https://www.typescriptlang.org) |
| **Build Tool** | [Vite 6](https://vitejs.dev) |
| **Routing** | [Wouter 3](https://github.com/molefrog/wouter) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) + [Radix UI](https://www.radix-ui.com) |
| **Animations** | [Framer Motion](https://www.framer.com/motion/) |
| **3D Rendering** | [Three.js](https://threejs.org) + [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) + [react-globe.gl](https://github.com/vasturiano/react-globe.gl) |
| **Maps** | [Leaflet](https://leafletjs.com) + [React Leaflet](https://react-leaflet.js.org) |
| **State Management** | [Zustand 5](https://zustand.docs.pmnd.rs) (with localStorage persistence) |
| **Data Fetching** | [TanStack Query 5](https://tanstack.com/query) |
| **Charts** | [Recharts](https://recharts.org) |
| **Weather API** | [OpenWeatherMap API](https://openweathermap.org/api) |
| **CI/CD** | [GitHub Actions](https://github.com/features/actions) |

---

## 🗂 Project Architecture

```
Weather-Cast/
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions: type-check + build
├── public/
│   ├── favicon.svg             # App icon
│   ├── manifest.json           # PWA manifest
│   └── robots.txt
├── src/
│   ├── components/
│   │   ├── ui/                 # shadcn/ui primitive components (55 files)
│   │   ├── EarthErrorBoundary.tsx  # Error boundary for 3D canvas
│   │   ├── EarthFallback.tsx       # CSS-only Earth fallback (no WebGL)
│   │   ├── EarthScene.tsx          # Three.js / R3F Earth with clouds
│   │   ├── GlassCard.tsx           # Reusable glass-morphism card
│   │   ├── InteractiveGlobe.tsx    # react-globe.gl interactive globe
│   │   ├── Layout.tsx              # Top navigation bar + shell
│   │   ├── LoadingScreen.tsx       # Full-screen loading animation
│   │   └── WeatherIcon.tsx         # Animated Lucide weather icons
│   ├── hooks/
│   │   ├── use-mobile.tsx          # Responsive breakpoint hook
│   │   ├── use-toast.ts            # Toast notification hook
│   │   └── use-weather.ts          # Weather data fetch orchestrator
│   ├── lib/
│   │   ├── store.ts                # Zustand global state store
│   │   ├── theme-provider.tsx      # Dark/light theme context
│   │   ├── utils.ts                # `cn()` Tailwind class merger
│   │   └── weather-api.ts          # OpenWeatherMap API client + helpers
│   ├── pages/
│   │   ├── Home.tsx                # Landing — 3D globe + city search
│   │   ├── Dashboard.tsx           # Current conditions + 7-day forecast
│   │   ├── Analytics.tsx           # Charts and trend analysis
│   │   ├── Maps.tsx                # Live weather tile maps
│   │   ├── Travel.tsx              # Multi-city travel weather planner
│   │   ├── Insights.tsx            # AQI, pressure, humidity deep-dives
│   │   ├── Astronomy.tsx           # Sunrise, moon phase, UV index
│   │   └── not-found.tsx           # 404 page
│   ├── App.tsx                     # Root — providers + lazy routing
│   ├── main.tsx                    # React DOM entry point
│   ├── index.css                   # Global styles + CSS variables
│   └── vite-env.d.ts
├── .env.example                # Environment variable template
├── .gitignore
├── components.json             # shadcn/ui CLI config
├── index.html                  # HTML entry point
├── LICENSE                     # MIT License
├── package.json
├── README.md
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v20 or higher
- **npm** v10 or higher
- A free **OpenWeatherMap API key** — [get one here](https://home.openweathermap.org/users/sign_up)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Mohd-Aflah/Weather-Cast.git
cd Weather-Cast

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
| `npm run build` | Build optimized production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking (no emit) |

---

## 🔑 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_OPENWEATHER_API_KEY` | ✅ Yes | Your OpenWeatherMap API key. Get a free key at [openweathermap.org/api](https://openweathermap.org/api). |

> **Security:** Never commit your `.env` file. It is listed in `.gitignore`. Only `.env.example` (with placeholder values) is committed.

---

## 🚢 Deployment

> **Live:** [weathercast.aflah.xyz](https://weathercast.aflah.xyz)

### GitHub Actions (CI/CD)

The included workflow (`.github/workflows/ci.yml`) runs on every push and pull request to `main`:
1. Type checking (`npm run typecheck`)
2. Production build (`npm run build`)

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

Please make sure `npm run typecheck` and `npm run build` pass before submitting.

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
