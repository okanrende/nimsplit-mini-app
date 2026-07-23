# NimSplit

Group expense splitter Mini App for **Nimiq Pay**. Split bills in NIM or USDC, then settle with one tap using the official `@nimiq/mini-app-sdk`.

## Stack

- Vite + React + TypeScript
- Tailwind CSS v4
- shadcn-style Radix UI primitives
- `@nimiq/mini-app-sdk`
- LocalStorage persistence (no backend)

## Quick start

```bash
cd nimsplit
npm install
npm run dev -- --host
```

Note the **Network** URL Vite prints (example: `http://192.168.1.42:5173`).

## Test inside Nimiq Pay

1. Phone and computer on the same Wi‑Fi.
2. Open **Nimiq Pay** → **Mini Apps**.
3. Enter your Network URL (`http://<your-lan-ip>:5173`).
4. Wait for the wallet loading screen to finish.
5. Explore seeded demo splits, create a new split, then tap **Pay share** on Settle.

### Demo mode (browser)

If you open the app outside Nimiq Pay, init times out. Tap **Continue in demo mode** to explore the full UI with simulated payments and confetti.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev -- --host` | Dev server reachable on LAN |
| `npm run build` | Production build |
| `npm run preview -- --host` | Preview production build |

## Features

- Wallet connect via `init()` + `listAccounts` / consensus / block height
- Disconnect + reconnect
- Active splits dashboard + history
- New split: participants, expenses, receipt upload + placeholder AI text
- Equal / custom split math and settle-up graph
- One-tap settle: `sendBasicTransaction` (NIM) or `window.ethereum` (USDC)
- Recurring mode (UI reminders)
- Shareable deep link (copy)
- Confetti + toasts

## Project structure

```
src/
  components/   UI + layout
  contexts/     Nimiq wallet + splits state
  lib/          split math, storage, confetti
  pages/        Home, New, Detail, Settle, History, Wallet
  types/        shared types
```
