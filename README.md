# Chaos to Clarity

Website for Brooke Bloker, LPC (chaostoclarityllc.com). Plain HTML, CSS and JavaScript with no build step. Cloudflare Pages publishes whatever is on `main`.

## Contact form

`functions/api/contact.js` sends form messages through Resend. It needs these settings in Cloudflare Pages, under Settings > Variables and Secrets:

| Name | What it is |
| --- | --- |
| `RESEND_API_KEY` | Resend key (secret) |
| `TO_EMAIL` | Where messages go |
| `FROM_EMAIL` | Sending address on the domain verified in Resend |
| `HEALTH_TOKEN` | Lets a test run without emailing Brooke (secret) |
| `HEALTH_TO` | Where those tests go |

The emails it sends use the pictures in `assets/email`.

When `site.css`, `site.js` or `home.js` changes, update the `?v=` date in the pages that load it.
