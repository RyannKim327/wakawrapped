# WakaWrapped

A Spotify-Wrapped-style view of your WakaTime coding stats. Import a stats/summaries JSON file, paste JSON, or fetch from WakaTime.

## WakaTime API notes

The app follows the [WakaTime API v1](https://wakatime.com/developers) rules:

- Base URL: `https://wakatime.com/api/v1`
- Public profiles use `GET /users/{username}/stats`, which returns the user's configured public range. No API key or token is needed.
- Requests go directly to WakaTime. WakaTime does **not** support CORS, so browsers may block these calls. Set `VITE_WAKATIME_API_BASE` (see `.env.example`) to your own server-side proxy if needed, or import a JSON file.
- Shareable profile routes use the hash router: `#/u/<username>`.

## Development

```sh
pnpm install
pnpm dev
```

Build/lint:

```sh
pnpm run build
pnpm run lint
```

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.
You can also try [the experimental native React Compiler support in plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md#rust-react-compiler) by using `compiler: true` in the plugin options instead of using the Babel plugin.

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
