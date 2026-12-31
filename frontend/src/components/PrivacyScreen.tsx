import { BackButton, Card, Screen, ScreenTitle } from './ui'

export default function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <Screen>
      <Card>
        <ScreenTitle>Privacy Policy</ScreenTitle>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Last updated: 30 December 2026</p>

        <div className="mt-5 space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-200">
          <p>
            Tillora is a demo app for the Pi Next Hackathon. It uses Test Pi on Staging and is built for local
            merchant payments, simple loyalty stamps, and light escrow.
          </p>

          <p>
            <strong className="text-slate-900 dark:text-slate-50">What we collect:</strong> Your Pi username and
            payment metadata needed to process till sales, loyalty stamps, and escrow. We do not collect email,
            phone numbers, or other personal data beyond what the Pi Network SDK provides.
          </p>

          <p>
            <strong className="text-slate-900 dark:text-slate-50">How we use it:</strong> To show your till history,
            loyalty progress, and escrow status inside the app, and to approve or complete Pi payments on the
            server.
          </p>

          <p>
            <strong className="text-slate-900 dark:text-slate-50">Data storage:</strong> App records are stored on
            the demo server for the duration of this hackathon. No real money is involved on Staging.
          </p>

          <p>
            <strong className="text-slate-900 dark:text-slate-50">Third parties:</strong> We use the official Pi
            Network SDK and Platform APIs. We do not sell or share your data with advertisers.
          </p>

          <p>
            <strong className="text-slate-900 dark:text-slate-50">Contact:</strong> For questions about this demo,
            open an issue on the Tillora GitHub repository.
          </p>

          <p className="text-slate-500 dark:text-slate-400">
            This is a Staging (Testnet) app. Mainnet listing requires separate review against Pi Mainnet Listing
            Requirements.
          </p>
        </div>

        <BackButton onClick={onBack} />
      </Card>
    </Screen>
  )
}
