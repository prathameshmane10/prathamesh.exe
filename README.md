# DevOps portfolio

A React, Vite, and TypeScript portfolio based on the approved design in `portfolio-reference/index.html`. A Cloudflare Worker serves the Vite build and handles contact submissions. The site uses local content files and requires no database.

## Run locally

Use Node.js 22.17 or later in the 22.x line, or Node.js 24 or later. On Windows, use `npm.cmd` and `npx.cmd` in PowerShell if execution policy blocks the PowerShell shims.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Vite reloads edits to your content and styles. To preview the production build, run the following commands.

```sh
npm run build
npm run preview
```

Open http://localhost:4173 for the static preview. Use the Wrangler preview below to exercise `/api/contact`.

| Path | Purpose |
| --- | --- |
| `src/content/` | Profile, public links, projects, diagram layers, and learning tracks |
| `src/components/` | React sections, navigation, dialogs, and contact form |
| `src/styles.css` | Layout, responsive rules, and visual styles |
| `public/` | Optional photo and résumé assets copied into the build |
| `worker/index.ts` | Contact endpoint, Turnstile verification, and Resend delivery |
| `shared/contact.ts` | Contact field limits and validation shared by the browser and Worker |
| `wrangler.jsonc` | Cloudflare Worker and static asset configuration |

## Update your content

**Profile and skills.** In `src/content/profile.ts`, review `nameLines`, `initials`, `role`, `location`, `introduction`, `about`, and `contact.location` before publishing. The sidebar and résumé preview use the same profile file. Edit `skills` to update the résumé preview, for example `{ label: 'Delivery', items: ['GitLab CI', 'Cloudflare Workers', 'Wrangler'] }`.

**Photo.** Run the following with your own image. The tool auto-orients and center-crops it to a 384 × 384 WebP at `public/profile.webp`. Run the same command with a new image to replace it. To remove the photo, delete that file and remove `photoPath` from the profile. The avatar displays initials when the photo is absent or fails to load. Use `photoPath: '/profile.webp'` to restore it after an explicit removal.

```sh
npm run photo -- "C:/Users/you/Pictures/headshot.jpg"
```

**Résumé.** Put your PDF at `public/resume.pdf` and add `resumePath: '/resume.pdf'` in `src/content/profile.ts`. The existing Résumé dialog then offers a download. Remove the property and the public file to take it down.

**Projects and infrastructure diagram.** Add an entry in `src/content/projects.ts` with a unique `id`, `category`, `title`, `summary`, `icon`, `iconTone` (`orange` or `violet`), `tags`, and `paragraphs`. Set `cardTitle` when the card and dialog have different titles. Add confirmed links with `links: [{ label: 'Repository', href: 'https://example.com/your-repository' }]` or omit the field. Change `src/content/diagram.ts` to edit the diagram labels, details, or associated project. Its `projectId` references an ID in `projects.ts`.

**AWS learning progress.** In `src/content/learning.ts`, update `completedDays` whenever you finish a day. For example, set it to `19` to show 19 of 100 days. Add an optional highlight such as `{ id: 'day-19-lab', day: 19, title: 'Your lab title', note: 'Record what you tried and checked.' }`. Use a unique ID within the track and a whole day number between 1 and `completedDays`. The app derives the percentage, sorts highlights newest first, and shows `visibleHighlights` entries before the expansion button. The build checks the day ranges.

**Public contact information.** In `src/content/profile.ts`, add a `contact.publicEmail` to show a clickable email address and provide a fallback when the form is unavailable. Put confirmed public links in `contact.links` as `{ label, href }` entries. The Worker’s private recipient comes from `CONTACT_TO_EMAIL`. The owner controls these settings independently.

Rebuild after changes, then deploy the new assets when you are ready to publish them.

## Contact form setup

The form is optional. With a blank `VITE_TURNSTILE_SITE_KEY`, the dialog shows your configured public contact links and explains that the form is unavailable. A configured form submits JSON to the same-origin `POST /api/contact`. The Worker checks request size, fields, the honeypot, and Turnstile’s token, action, and hostname before calling Resend. Its success response means Resend accepted the message for delivery.

1. In Cloudflare Turnstile, create a Managed widget and allow your portfolio hostname. Put its public site key in `VITE_TURNSTILE_SITE_KEY` in `.env.production.local` before building. Use `.env.example` as the template. [Configure Turnstile hostnames](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/)
2. In Resend, add a domain or subdomain you control and publish the DNS records Resend supplies for sender verification. Wait for verification, then create a sending-only API key, scoped to the domain when available. Use a plain address on the verified domain for `CONTACT_FROM_EMAIL`, such as `portfolio@send.example.com`. [Verify a sender domain in Resend](https://resend.com/docs/dashboard/domains/introduction)
3. Configure the Worker with the four variables below. Copy `.dev.vars.example` to the ignored `.dev.vars` for local settings. Use Cloudflare Worker secrets for production. The visitor’s validated email is used as Reply-To. [Configure Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/)

| Worker secret | Value |
| --- | --- |
| `TURNSTILE_SECRET_KEY` | Secret key for the Turnstile widget |
| `RESEND_API_KEY` | Resend sending API key |
| `CONTACT_FROM_EMAIL` | Plain email address on the Resend-verified domain |
| `CONTACT_TO_EMAIL` | Fixed mailbox where portfolio messages should arrive |

Keep the Worker values out of `src/`, Vite environment variables, and version control. The Turnstile site key is the public credential.

### Local Worker preview and tests

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:browser
npm run build
npm run preview:worker -- --ip 127.0.0.1 --port 8787
```

Open http://127.0.0.1:8787. With the Worker secrets blank, valid contact POSTs return HTTP 503. The Worker tests mock both providers and check validation, verification, and the delivery request. Browser tests mock the Turnstile widget and the contact endpoint, including a failed delivery and retry. The automated tests send no real email. For an installed Chrome, set `PLAYWRIGHT_CHANNEL=chrome` before running the browser tests. In PowerShell, use `$env:PLAYWRIGHT_CHANNEL = 'chrome'`.

Real Turnstile checks require a widget whose allowed hostnames include the test hostname. Cloudflare dummy Siteverify success responses use `example.com` and omit the action, so they do not satisfy this Worker’s runtime hostname and action checks. The mock tests cover those checks explicitly. [Turnstile testing keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)

## Manual Cloudflare deployment

When ready to publish, verify the profile and links and choose a Worker name in `wrangler.jsonc`. For deployment with contact enabled, set the production Turnstile site key, and store only the four server-side values in an ignored `.env.worker-secrets` file using the variable names from `.dev.vars.example`.

```sh
npx wrangler login
npm run build
npx wrangler deploy --secrets-file .env.worker-secrets
```

To publish with the contact form disabled, leave `VITE_TURNSTILE_SITE_KEY` blank, build, and run `npx wrangler deploy`. Wrangler prints the Worker URL. Add a custom hostname manually in Cloudflare if you want to use one, and add that hostname to the Turnstile widget. Once real credentials and a verified sender are in place, confirm delivery with a controlled submission to your mailbox. [Cloudflare Workers static assets](https://developers.cloudflare.com/workers/static-assets/binding/)

Cloudflare serves matching static assets without a Worker invocation. Its published Free limits include 100,000 Worker requests per day per account, 20,000 static files per version, and 25 MiB per asset. Static asset requests are currently free and unlimited. The contact API uses Worker requests. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) [Static asset billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)

Turnstile Free allows up to 20 widgets and 10 hostnames per widget. Resend Free allows up to 100 transactional emails per day and 3,000 per month. Paid plans, overages on eligible plans, and domain registration may incur charges. Check the provider’s current limits before launch. [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/) [Resend quotas](https://resend.com/docs/knowledge-base/account-quotas-and-limits)
