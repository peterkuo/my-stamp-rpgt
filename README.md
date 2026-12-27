# MY Stamp Duty & RPGT

A Malaysia-only `(A)`-class offline property tax calculator (`data-region="MY"`) for **MOT Stamp Duty** (Stamp Act 1949) and **Real Property Gains Tax / CKHT** (RPGT Act 1976).

## Key Features

- **Buy · MOT & Loan Stamp Duty**: Progressive MOT tiers (`1%` first RM100k, `2%` RM100k–500k, `3%` RM500k–1M, `4%` above RM1M), Malaysian Citizen first-time residential buyer 100% exemption (`≤ RM500,000`, SPA up to 31 Dec 2027), Budget 2026 foreign residential flat rate (`8%` from 1 Jan 2026 vs `4%` in 2025), and `0.5%` housing loan agreement stamp duty with `90% LTV` shortcut.
- **Sell · RPGT (CKHT)**: Rate matrix for Malaysian Citizens/PRs (`30%/20%/15%/0%`), Malaysian companies (`30%/20%/15%/10%`), and Non-Citizens/Foreign Companies (`30%/30%/30%/10%`), holding period calculation via `Date.UTC()`, Schedule 4 individual exemption (`max(RM10,000, 10% of chargeable gain)`), and optional once-in-a-lifetime private residence exemption.
- **Integer-sen accuracy & privacy**: All monetary math runs in integer sen (`1 RM = 100 sen`) with zero rounding drift. Everything runs 100% locally in your browser with no external CDNs, no servers, and `#s=` state fragment sharing.
- **Bilingual (`ms` + `en`)**: Supports Bahasa Melayu (`ms`) and English (`en`), falling back to English for other browser primary languages.

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/my-stamp-rpgt/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file HTML copy (`offline.html`) that works without internet access.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
