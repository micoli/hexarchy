# Hexarchy

Isometric 3D space RTS on a hex grid, played in the browser. 2 to 6 camps (humans and bots) fight over exotic moons and planets, with peer-to-peer multiplayer and no game server.

**Play:** https://micoli.github.io/hexarchy/

## Features

- Hex-grid maps generated from a seed, 4 celestial bodies with their own biomes and environmental hazards
- Mining economy: ore for units and buildings, rare crystal for signature abilities and elite units
- 6 factions sharing a common base, each defined by a passive and two active signature abilities
- 3 technology tiers, fog of war, ground / air / underground layers
- Bots with 3 difficulty levels
- Match length of 5, 10, 20 or 40 minutes, driving map size and starting resources
- Deterministic simulation running in a Web Worker, which makes replays and lockstep P2P possible
- Touch controls (lasso, select-all, ping, double tap to select a unit kind), English and French UI
- Installable as a PWA; solo play works offline once loaded

## Stack

TypeScript, React 19, Three.js, Zustand, Howler, Vite, Vitest, Playwright, Storybook, Biome.
Networking relies on [`@micoli/p2p-game`](https://github.com/micoli/p2p-game).

## Getting started

Requires Node 26 (see `mise.toml`).

```bash
npm install
npm run dev
```

| Script | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck and production build |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) |
| `npm run lint` / `npm run format` | Biome check / fix |
| `npm run storybook` | Component stories on port 6006 |
| `npm run replays:update` | Regenerate reference replays |

## Project layout

| Path | Content |
| --- | --- |
| `src/sim` | Deterministic simulation |
| `src/content` | Game data: units, buildings, factions, abilities, presets |
| `src/game` | Session, worker driver, HUD state, replays |
| `src/net` | P2P host/guest sessions, protocol |
| `src/render` | Three.js rendering |
| `src/ui` | React UI |
| `src/audio` | Synthesized sounds and playback |
| `src/i18n` | English and French strings |

## Documentation

- [Specification](docs/SPEC.md) (French)
- [Glossary](GLOSSARY.md) (French)
- [ADR 0001: deterministic simulation in a worker](docs/adr/0001-deterministic-simulation-in-worker.md)

## License

MIT
