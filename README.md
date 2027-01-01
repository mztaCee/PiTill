# Tillora

**Pi Next Hackathon MVP** — Merchant loyalty (till + stamps) + light escrow.

Pay local shops with Pi, earn simple rewards, and use escrow when you need trust.

> Product name: **Tillora** (not “Pi*”). Compliant with Pi naming rules for listing.

## Live Application

- **Frontend:** https://tillora-taupe.vercel.app
- **Backend API:** https://tillora-api.fly.dev
- **Hosting:** Vercel (frontend) + Fly.io (backend)
- **Source code:** https://github.com/mztaCee/Tillora

The frontend and backend are deployed. The Tillora Mainnet app is configured in the Pi Developer Portal, and Pi Browser sign-in has been confirmed. End-to-end Pi payment testing is still pending.
## Product (MVP scope)

| Feature | What it does |
|--------|----------------|
| **Sign-in with Pi** | Pi authentication with server-side token verification |
| **Till** | Merchants create payment requests; customers pay with Pi through the Pi U2A payment flow |
| **Loyalty** | Merchants set “N payments → reward”; customers earn stamps on qualifying paid purchases |
| **Escrow** | Application-level buyer/seller transaction coordination, including delivery confirmation, release requests and dispute status |
| **History** | Recent till activity and transaction history |
| **Privacy** | In-app privacy policy page |

The production app is configured for Pi Mainnet. Pi Browser sign-in has been confirmed. End-to-end Mainnet payment testing remains pending.

Escrow is an application-level coordination feature and must not be represented as an on-chain escrow contract or guaranteed fund custody.

## Stack

- **Frontend:** React 19 + Vite + Tailwind 4 + TypeScript (`frontend/`)
- **Backend:** Express 5 + TypeScript (`backend/`) — Pi routes in `src/pi-routes.ts`
- **Pi:** Client SDK (`sdk.minepi.com`) + Platform API + `pi-backend` for A2U payouts
- **Store:** JSON file `backend/tillora-payments.json` (demo persistence)

Legacy Fiber / email OTP code from an earlier experiment remains in the tree but is not used by the Tillora UI.

## Run locally

Install the project dependencies:

```bash
npm install
cp backend/.env.example backend/.env.local
```

Configure the required backend environment variables in `backend/.env.local` according to the feature you are developing.

- `PI_NETWORK_API_KEY` — server-side Pi Platform API key.
- `PI_WALLET_SEED` — only configure if server-side A2U payout functionality is required.

Never commit `.env.local` or expose credentials in frontend code.

Start the application:

```bash
npm run dev
```

The application will be available at:

- **API:** http://localhost:3000
- **Frontend:** http://localhost:5173

The Vite development server proxies `/api` requests to the backend.

For production, use the configured Pi Mainnet app in Pi Browser. For local development, use the network and Pi app configuration appropriate to your test environment.

## Checks

```bash
npm run typecheck
npm run build
```

## Pi Next submission notes

- Register every team member at https://developers.minepi.com/hackathon/register
- Tillora Mainnet app is configured in the Pi Developer Portal.
- Production URL: https://tillora-taupe.vercel.app
- Pi Browser sign-in has been confirmed.
- Complete and verify the Pi payment lifecycle before claiming live payments are functional.
- Test Till, loyalty, transaction history and light escrow workflows.
- Demo video: maximum 3 minutes, demonstrating Pi Sign-in, Pi payments, Till and escrow.
- Deadline: **5 January 2027, 23:59 PST**
- App name for listing: **Tillora** (do not use a name starting with “Pi”).
