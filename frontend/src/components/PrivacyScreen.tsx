import { Link } from 'react-router-dom';

export default function PrivacyScreen() {
  return (
    <div className="min-h-screen bg-gray-900 text-white p-6">
      <div className="max-w-md mx-auto">
        <h1 className="text-2xl font-bold mb-4">Privacy Policy</h1>
        <p className="text-sm text-gray-300 mb-4">Last updated: 30 December 2026</p>

        <div className="space-y-4 text-sm text-gray-200">
          <p>PiTill is a demo app for the Pi Next Hackathon. It uses Test Pi only.</p>

          <p>
            <strong>What we collect:</strong> Your Pi username and payment data needed to process till sales, loyalty stamps, and escrow. We do not collect personal information beyond what Pi provides.
          </p>

          <p>
            <strong>How we use it:</strong> To show your till history, loyalty progress, and escrow status inside the app.
          </p>

          <p>
            <strong>Data storage:</strong> Data is stored only for the duration of this hackathon demo. No real money is involved.
          </p>

          <p>
            <strong>Third parties:</strong> We use the official Pi Network SDK and APIs. We do not sell or share your data.
          </p>

          <p>This is a Staging (Testnet) app and cannot be listed in the Pi Ecosystem.</p>
        </div>

        <div className="mt-8">
          <Link to="/" className="text-blue-400 underline">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}