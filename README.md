# Tillora

**Pi Next Hackathon MVP** — Merchant loyalty (till + stamps) + light escrow.

Pay local shops with Pi, earn simple rewards, and use escrow when you need trust.

> Product name: **Tillora** (not “Pi*”). Compliant with Pi naming rules for listing.

## Live Application

- **Frontend:** https://tillora-mztacee.vercel.app
- **Hosting:** Vercel
- **Source code:** https://github.com/mztaCee/Tillora

The frontend is deployed. Backend hosting and Pi Mainnet integration are still being configured. Live Pi payments are not yet confirmed.

## Product (MVP scope)

| Feature | What it does |
|--------|----------------|
| **Sign-in with Pi** | Official Pi authentication only (SDK + server `/me` verify) |
| **Till** | Merchant charges a sale in Test Pi; payment goes through Pi U2A |
| **Loyalty** | Merchant sets “N payments → reward”; customer stamps on paid tills |
| **Escrow** | Buyer locks Test Pi; release to seller or refund to buyer; dispute flag while held |
| **History** | Recent till activity on Profile |
| **Privacy** | In-app privacy policy page |

Staging / Testnet only for development. Mainnet listing still requires Developer Console setup, credentials, and listing review.

## Stack

- **Frontend:** React 19 + Vite + Tailwind 4 + TypeScript (`frontend/`)
- **Backend:** Express 5 + TypeScript (`backend/`) — Pi routes in `src/pi-routes.ts`
- **Pi:** Client SDK (`sdk.minepi.com`) + Platform API + `pi-backend` for A2U payouts
- **Store:** JSON file `backend/tillora-payments.json` (demo persistence)

Legacy Fiber / email OTP code from an earlier experiment remains in the tree but is not used by the Tillora UI.

## Run locally

```bash
npm install
cp backend/.env.example backend/.env.local
# Set at least:
#   PI_NETWORK_API_KEY=...
#   PI_WALLET_SEED=...
# (from Pi Developer Portal — server-side only)
npm run dev
```

- API: `http://localhost:3000`
- App: `http://localhost:5173` (Vite proxies `/api`)

Pi payments require the **Pi Sandbox** / Pi Browser environment.

## Checks

```bash
npm run typecheck
npm run build
```

## Pi Next submission notes

- Register every team member at https://developers.minepi.com/hackathon/register
- Configure the app in the Developer Web Console (Testnet first)
- Demo video ≤ 3 minutes must show Pi Sign-in + Pi payments + till + escrow
- Deadline: **5 January 2027, 23:59 PST**
- App name for listing: **Tillora** (do not use a name starting with “Pi”)
