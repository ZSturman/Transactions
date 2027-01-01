# Transactions



A real-time Next.js app for tracking shared balances. Firebase Authentication and Firestore remain the source of truth; Vercel hosts the app and its small server-side email route.

## What it supports

- Email/password, Google and Apple sign-in.
- Expiring, single-use invitations. The sender and recipient must verify their email addresses. An invitation link takes the recipient through sign-in or account creation and verification before they accept.
- Pending transaction approval, disputes, settlements, forgiveness, archives, and live balances.
- Shared auto-approve requires agreement from both contacts. While a request is pending, new transactions still require review. Either person can turn it off immediately. Existing settings without both consents are off.
- Resend notifications for invitations, new transaction requests, and resolutions. Users can opt out of nonessential transaction and resolution emails in Settings.
- CSV import with auto-detection, column mapping, previews, validation, duplicate detection, chunked progress, and an import result summary.
- CSV exports for spreadsheet use and complete JSON exports that preserve pair, transaction, relationship, and status identifiers.

## Email and invitation design

The browser sends a Firebase ID token and resource ID to the email endpoint. Firebase Admin verifies the token. The server derives the message from the stored invitation or transaction and uses the Firebase Authentication account address for transaction notifications.

Each email event is reserved in the server-only `notificationDeliveries` collection before it is sent. Repeated browser requests return the prior result rather than sending again. If Resend reports an error, the transaction or invitation remains saved, the delivery is recorded as failed, and it is not automatically retried—this deliberately favors avoiding duplicate mail when a provider request has an uncertain outcome.

New invitations expire after seven days. The random Firestore invitation ID is the unguessable link token; it is never exposed in list views. Firestore rules bind the recipient email, expiration, accepted user, and pair activation together.

## Local setup

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

Enable Email/Password and Google under Firebase Authentication, create a production Firestore database, then deploy the included rules:

```bash
firebase login
firebase use --add
npm run deploy:rules
```

Create the following composite Firestore indexes if prompted:

| Collection | Fields |
|---|---|
| `pairs` | `users` (array contains), `updatedAt` (descending) |
| `invites` | `toEmail` (ascending), `status` (ascending) |
| `invites` | `fromUid` (ascending), `status` (ascending) |

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `NEXT_PUBLIC_FIREBASE_*` | Yes | Firebase Web SDK configuration. |
| `NEXT_PUBLIC_APP_URL` | Production | Canonical application URL in email links, e.g. `https://transactions-lmct.vercel.app`. |
| `RESEND_API_KEY` | For email | Server-only Resend API key. |
| `RESEND_FROM_ADDRESS` | For email | A verified Resend sender, such as `Transactions <notifications@example.com>`. |
| `FIREBASE_ADMIN_PROJECT_ID` | For email | Firebase project ID for the Vercel server route. |
| `FIREBASE_ADMIN_CLIENT_EMAIL` | For email | Service-account client email. |
| `FIREBASE_ADMIN_PRIVATE_KEY` | For email | Service-account private key; store escaped newlines as `\n`. |

Without the Resend and Firebase Admin variables, the app continues to save invitations and transactions but safely marks email as unavailable. No email secret has a `NEXT_PUBLIC_` prefix.

For a quick local test without owning a domain, use `Transactions <onboarding@resend.dev>` as `RESEND_FROM_ADDRESS`. Resend restricts that testing sender to the email address on your Resend account (and its documented test recipients), so it cannot deliver invitations to arbitrary users. For real invitations, add a domain or subdomain you control to Resend and publish its SPF/DKIM DNS records. The default `transactions-lmct.vercel.app` hostname is useful for links, but it is not a domain you can verify as your sender unless you control its DNS.

## Vercel deployment

Production is deployed at [Transactions](https://transactions-lmct.vercel.app/). The existing Firebase Admin/Resend variables are preserved. Support email, canonical URL, Apple native revocation credentials and daily cleanup secret are configured server-side; Apple web login is enabled with the configured Firebase Services ID. For a new deployment, use `.env.local.example`, configure private values in Vercel, and set `NEXT_PUBLIC_APP_URL` to the canonical HTTPS origin. Never replace live secrets with masked values returned by an environment pull.

After the variables are saved, deploy normally through the connected repository or Vercel CLI, then deploy Firestore rules separately with `npm run deploy:rules`.

## Import and export behavior

CSV imports accept familiar alternatives such as `Amount`, `Total`, `Memo`, `Paid by`, `Transaction date`, and `Type`. Amount plus either Direction or a payment/request Type is required. The importer accepts common currency formats, ISO dates, and US-style slash dates. It previews the first 30 rows, reports all invalid-row counts, and skips both duplicate rows already in the pair and repeated rows in the same file.

Imported rows are deterministic and contain an import fingerprint, so retrying an interrupted import cannot create another copy. Imports intentionally do not email a partner for every historical row. The default limits are 10 MB and 20,000 rows; split larger files before importing.

CSV exports are flat and spreadsheet-friendly. JSON exports include pair and transaction IDs, user relationships, statuses, archived flags, and timestamps.

## Verification

```bash
npm run build
npm run test:e2e
```

The Playwright suite runs against Firebase Auth and Firestore emulators. It covers authentication, transaction approval and disputes, secure-link invitation acceptance, CSV import/export, and email-route request behavior. Before release, manually verify a Resend delivery from the deployed Vercel environment using two real accounts, including the recipient preference opt-outs and an expired invitation.

## Native companions and account deletion

The iOS/Android app now implements the web dashboard, charts, invitations, transaction actions, settings and file workflows. Both clients share Firebase records; native email requests call this app's HTTPS `/api/send-email` with Firebase bearer tokens.

`POST /api/account/delete` requires a freshly authenticated Firebase bearer token and `{ "confirmation": "DELETE" }`. Apple-linked accounts additionally supply a fresh native `appleAuthorizationCode` or web `appleAccessToken` for revocation before cleanup. The service deletes the login/profile, cancels invitations, anonymizes shared identity, and preserves counterparties' obligation amounts. Server-only `accountDeletionJobs` receipts lock writes during cleanup and prevent stale tokens from recreating deleted profiles. Configure Apple's server-only key variables for native revocation and the web Services ID for Apple popup reauthentication.

`GET /api/account/deletion-cleanup` requires the server-only `CRON_SECRET` bearer value. The daily schedule in `vercel.json` deletes only completed receipts after their two-hour safety window. This avoids requiring Firestore TTL billing. Deploy the updated Firestore rules with the API.

Public pages: `/privacy`, `/support`, `/delete-account`. The public support fallback is `zasturman@gmail.com`; override it with `TRANSACTIONS_SUPPORT_EMAIL` if needed. App-link routes under `/.well-known/` use `APPLE_TEAM_ID` and comma-separated `ANDROID_APP_LINK_SHA256`; include the Play App Signing certificate for Android store installs. Enable `NEXT_PUBLIC_APPLE_SIGN_IN_ENABLED` only after configuring the Firebase Apple provider.

See [current release blockers](../docs/NEXT_STEPS.md) and the [store guide](../mobile/store/README.md). The updated Firestore rules were deployed successfully on October 22, 2026. The web API/pages were deployed on October 23, 2026. Public pages and app associations return 200, unauthenticated deletion returns 401, and deletion of a newly created disposable production account succeeded. Apple web login is visible. Real Apple revocation and Resend delivery remain acceptance checks.

Google Search Console verified ownership of the production homepage on October 23, 2026 using `public/googleaf184ce01892ae5c.html`. Keep this official verification file deployed. The newer custom-domain branding verification and publication are complete; do not retry the old Vercel ownership check.

The public product introduction is available at `/about` and at `/` for signed-out visitors, including before auth restoration completes. Authenticated visitors continue to the existing dashboard at `/`; other protected routes redirect signed-out users to login. Login, registration and Settings link to the privacy policy and support. This supplies the informative public homepage required for Google branding review while preserving private dashboard access.

The existing deployment also serves [Transactions on its custom domain](https://transactions.zacharysturman.com/). Cloudflare has a DNS-only `transactions` CNAME to `30bee02b50a40602.vercel-dns-017.com`; the portfolio apex/www and mail records remain separate. The old Vercel alias and native API/link origins remain available. Firebase Auth includes the custom hostname in its authorized domains. Google Search Console verified the `zacharysturman.com` Domain property via an additional DNS TXT record, which must remain. OAuth branding now uses the custom homepage and `/privacy`; Google Console confirms the Transactions branding is verified and being shown to users. See `../docs/NEXT_STEPS.md` for evidence and optional future device checks.
