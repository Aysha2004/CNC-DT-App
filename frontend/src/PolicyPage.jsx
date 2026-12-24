import { useEffect } from 'react'

const CONTACT = import.meta.env.VITE_PUBLIC_SUPPORT_EMAIL?.trim()

function Contact() {
  return CONTACT ? <a href={'mailto:' + CONTACT}>{CONTACT}</a> : <span>the project support contact shown during Google Sign-In</span>
}

function Privacy() {
  return (
    <>
      <p>CNC Digital Twin is an academic demonstration of AI-assisted predictive maintenance and remaining useful life estimation for a simulated CNC machine.</p>
      <h2>Information we process</h2>
      <ul>
        <li>Account information: if you register or sign in, Supabase Auth processes your email address, account identifier and authentication session. Email verification and password reset use email codes. Password handling is performed by Supabase Auth.</li>
        <li>Google Sign-In: if you choose Google, the authentication provider may supply basic profile information (such as your name, email address, profile image and Google account identifier). We use this information for authentication and account identification, not to access Gmail messages, Drive files or other Google services.</li>
        <li>Simulation logs: when signed in, your simulated machine readings, run identifier, step, prediction results, account identifier and timestamps are stored in Supabase so you can retrieve your saved logs. You can use the simulation without signing in; guest runs are not saved to this account-based database.</li>
        <li>Technical information: Vercel, Supabase, Google and the email delivery provider may process request metadata such as IP addresses, browser information and timestamps as part of operating their services. Browser storage is used for authentication sessions and temporary sign-in or verification state.</li>
      </ul>
      <h2>How information is used and shared</h2>
      <p>We use account information to authenticate users and associate saved logs with their accounts. Simulated readings and parameters are sent to the prediction API hosted on Vercel to calculate risk, RUL and explanations. Vercel hosts the application and API; Supabase handles authentication and database storage; Google provides optional sign-in and web fonts, and the configured email service delivers account codes. These providers process information to supply their respective services. The application does not include an advertising or personal-data sales feature.</p>
      <h2>Storage, access and retention</h2>
      <p>Saved logs are associated with your account. The database schema uses row-level access policies designed to restrict account-based logs to their owner. The project maintainer can access the database to run and maintain the service and respond to privacy requests. Account data and saved logs are retained while your account exists, subject to the services' retention and operational limits. The schema removes associated saved logs when the account is deleted; there is no self-service account deletion feature in the current app. Technical logs and backups may have separate provider retention periods.</p>
      <h2>Your choices and requests</h2>
      <p>You can use the guest mode, sign out, or revoke Google authorization from your Google Account settings. Revoking authorization does not automatically delete previously saved data. To request access, correction or deletion of your account information and saved logs, contact <Contact />. We may need to confirm your identity before acting on a request.</p>
      <h2>Contact and changes</h2>
      <p>For privacy questions or concerns, contact <Contact />. This notice may be updated as the university project develops.</p>
    </>
  )
}

function Terms() {
  return (
    <>
      <p>By using CNC Digital Twin, you agree to these terms for this non-commercial, educational project.</p>
      <h2>Purpose and limitations</h2>
      <p>This application demonstrates predictive maintenance for a simulated CNC machine using machine learning, a physics-based RUL estimate and model explanations. It does not receive actual machine sensor readings or control industrial equipment. Predictions, alerts, simulation results and maintenance suggestions are illustrative estimates, not guarantees or professional maintenance or safety decisions. Do not use them as the sole basis for operating, servicing or deciding the safety of real machinery.</p>
      <h2>Accounts and responsible use</h2>
      <p>Sign-in is optional and enables account-based saving of logs. Keep your credentials secure. Use the application lawfully; do not attempt to access another user's data, circumvent authentication, interfere with the service or submit sensitive information belonging to others.</p>
      <h2>Availability and changes</h2>
      <p>The application is provided as an academic prototype, without a guarantee of accuracy, uninterrupted access or permanent storage. Hosting and authentication providers may impose technical limits, and project features may change or be discontinued. Export any logs that you wish to keep. These terms do not limit rights that cannot be excluded under applicable law.</p>
      <h2>Privacy and contact</h2>
      <p>Read our <a href="/privacy">Privacy Policy</a> for information about authentication and saved logs. Questions about the application or these terms can be sent to <Contact />.</p>
    </>
  )
}

export default function PolicyPage({ kind }) {
  const title = kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service'
  useEffect(() => { document.title = title + ' | CNC Twin' }, [title])

  return (
    <main className="auth policy-page">
      <article className="policy-document">
        <div className="brand">CNC <span>Twin</span></div>
        <a className="policy-back" href="/">← Back to CNC Twin</a>
        <h1>{title}</h1>
        <p className="policy-date">Last updated: 24 December 2026</p>
        {kind === 'privacy' ? <Privacy /> : <Terms />}
        <footer className="policy-links">
          <a href="/">Home</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Service</a>
        </footer>
      </article>
    </main>
  )
}
