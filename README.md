# PiTill

**Pi Next Hackathon MVP** — Merchant loyalty (till + stamps) + light escrow.

Pay local shops with Pi, earn simple rewards, and use escrow when you need trust.

## Product (MVP scope)

| Feature | What it does |
|--------|----------------|
| **Pi Sign-in** | Only Pi authentication (SDK + server `/me` verify) |
| **Till** | Merchant charges a sale in Test Pi; payment goes through Pi U2A |
| **Loyalty** | Merchant sets “N payments → reward”; customer stamps on paid tills |
| **Escrow** | Buyer locks Test Pi; release to seller or refund to buyer; dispute flag while held |
| **History** | Recent till activity on Profile |
| **Privacy** | In-app privacy policy page |

Staging / Testnet only for development. Real Mainnet listing still requires Developer Console setup, credentials, and listing review.

## Stack

- **Frontend:** React 19 + Vite + Tailwind 4 + TypeScript (`frontend/`)
- **Backend:** Express 5 + TypeScript (`backend/`) — Pi routes in `src/pi-routes.ts`
- **Pi:** Client SDK (`sdk.minepi.com`) + Platform API + `pi-backend` for A2U payouts
- **Store:** JSON file `backend/pitill-payments.json` (demo persistence)

Legacy Fiber / email OTP code from the earlier Zitere experiment remains in the tree but is not used by the PiTill UI.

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

Pi payments require the **Pi Sandbox** / Pi Browser environment. Sign-in and payment sheets will not fully work in a normal desktop browser without Sandbox.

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

See the MVP plan PDF in the project workspace for the full feature list, screen map, and day-by-day build order.
