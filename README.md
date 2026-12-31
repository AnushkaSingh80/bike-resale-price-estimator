# Used Bike Price Estimator

An explainable, rule-based used two-wheeler price estimator built with Next.js, TypeScript, and Tailwind CSS. No database or ML model is used.

- **Live URL:** https://bike-resale-price-estimator.vercel.app/login
- **Demo Email:** `demo@bikeestimator.app`
- **Demo Password:** `DemoPass123!`

## Setup & Run

```bash
npm install
cp .env.example .env.local   # optional locally; demo defaults work out of the box
npm run dev                  # http://localhost:3000
```

Scripts:

- `npm test` — Vitest unit tests (`pricing-engine` and `validation`)
- `npm run lint` — ESLint
- `npm run typecheck` — `tsc --noEmit`
- `npm run build` — Production Next.js build

### Demo Test Credentials

- **Email:** `demo@bikeestimator.app`
- **Password:** `DemoPass123!`

Override locally or in Vercel with `DEMO_EMAIL` and `DEMO_PASSWORD`.

### Deploying to Vercel

1. Push the repository to GitHub/GitLab and import it in Vercel.
2. **Set `SESSION_SECRET` in Vercel** (Project Settings → Environment Variables) to a strong random string so session cookies are properly signed in production. Optionally set `DEMO_EMAIL` and `DEMO_PASSWORD`.
3. Deploy — no database or extra build config is needed.

---

## API Documentation

All error responses share one shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR | UNKNOWN_VARIANT | UNAUTHORIZED | INVALID_CREDENTIALS | INVALID_JSON",
    "message": "Human-readable message",
    "fieldErrors": { "kmDriven": "KM driven cannot be negative." }
  }
}
```

### `POST /api/auth/login`
Verifies demo credentials and sets an `HttpOnly`, `SameSite=Lax` HMAC-SHA256 signed cookie (`Secure` on HTTPS).
- Request: `{ "email": "demo@bikeestimator.app", "password": "DemoPass123!" }`
- `200`: `{ "user": { "email": "...", "name": "Demo Reviewer" } }`
- `400`: `INVALID_JSON` / `VALIDATION_ERROR`
- `401`: `INVALID_CREDENTIALS`

### `POST /api/auth/logout`
Clears the session cookie.
- `200`: `{ "ok": true }`

### `GET /api/catalog` *(auth required)*
Returns the editable catalog (`src/lib/pricing/catalog.ts`) grouped by Make → Model → Variant, along with the approximate-base-price notice.
- `200`: `{ "assumptionNote": "...", "bikes": [...] }`
- `401`: `UNAUTHORIZED`

### `POST /api/estimate` *(auth required)*
Computes `referenceYear` in `Asia/Kolkata` at request time, validates input with Zod (`registrationYear`, `kmDriven`, and `owners` must be integers), resolves the MMV from `catalog.ts`, and runs the pure pricing engine.
- Request:
```json
{
  "make": "Royal Enfield",
  "model": "Classic 350",
  "variant": "Halcyon",
  "registrationYear": 2022,
  "kmDriven": 24000,
  "owners": 1,
  "condition": "good",
  "serviceHistory": "authorized",
  "insuranceStatus": "comprehensive",
  "accidentHistory": "none"
}
```
- `200`: `{ input, pricing, derivedMetrics, adjustments, warnings, meta }` where every entry in `adjustments` includes `id`, `name`, `category`, `percent`, `rupeeImpact`, and `reason`.
- `400`: `INVALID_JSON` / `VALIDATION_ERROR` (future year, year `< 1985`, negative/fractional/unrealistic KM `> 300,000`, invalid owner count, invalid enum)
- `401`: `UNAUTHORIZED`
- `404`: `UNKNOWN_VARIANT`

---

## Pricing Factors & Logic

All pricing math lives as pure functions in `src/lib/pricing/engine.ts`, decoupled from UI and API. Base prices live in one editable file (`src/lib/pricing/catalog.ts`) and are approximate assumed INR values, not live market data. All adjustment rates live in `src/lib/pricing/factors.ts`.

### Model: Sequential Multiplicative

Each adjustment multiplies the **running value** from the previous step and rounds `rupeeImpact` to the nearest rupee:

```text
rupeeImpact = Math.round(runningValue × (percent / 100))
runningValue = runningValue + rupeeImpact
```

Invariant: `basePrice + sum(adjustments.rupeeImpact) === fairMarketValue`.

### Starter Factors (from assignment)

1. **Bike Age** (`referenceYear - registrationYear`, using `Asia/Kolkata` year at request time):
   - `0`: `-10%`, `1`: `-18%`, `2`: `-26%`, `3`: `-33%`, `4`: `-39%`, `5`: `-45%`
   - `6`: `-50%`, `7`: `-55%`, `8`: `-59%`, `9`: `-63%`, `10`: `-67%`
   - `11–15`: `-2.5%` per extra year past 10 (`12`: `-72%`, `15`: `-79.5%`)
   - `> 15`: capped at `-82%` (with warning)
2. **KM Driven vs. Expected Usage** (`expectedKm = age === 0 ? 3000 : age × 8000`):
   - `< 50%`: `+4%` | `50%` to `< 80%`: `+2%` *(both low-usage bonuses are disabled at `age === 0`, giving `0%`)*
   - `80%–120%`: `0%`
   - `> 120%–160%`: `-5%` | `> 160%–220%`: `-10%` | `> 220%`: `-15%` (cap)
3. **Number of Owners** (`1–10`):
   - `1`: `0%` | `2`: `-6%` | `3`: `-12%` | `4+`: `-18%`

### Additional Factors (4 justified additions)

4. **Overall Condition:** `excellent` `+5%`, `good` `0%`, `fair` `-10%`, `poor` `-22%` — captures wear on tyres, battery, body panels, and engine feel.
5. **Service History:** `authorized` `+3%`, `local` `0%`, `none` `-5%` — documented servicing reduces hidden repair risk.
6. **Insurance Status:** `comprehensive` `+2%`, `third_party` `0%`, `expired` `-4%` — active comprehensive cover lowers immediate renewal cost and signals upkeep.
7. **Accident / Flood History:** `none` `0%`, `minor` `-7%`, `major` `-20%` — chassis, engine, or flood damage sharply reduces resale demand.

### Floor & Dealer Spread

- **Minimum Resale Floor:** `max(₹8,000, Math.round(basePrice × 0.12))`. If value drops below it, a final `Minimum Resale Floor` adjustment lifts FMV to the floor.
- **Dealer Buying Price:** `roundTo100(fairMarketValue × 0.88)` (`-12%` below FMV).
- **Dealer Selling Price:** `roundTo100(fairMarketValue × 1.08)` (`+8%` above FMV).

### Worked Example (`referenceYear = 2026`, passed explicitly)

Royal Enfield Classic 350 Halcyon (assumed base price `₹2,05,000`), `2022`, `24,000 km`, `1` owner, `good`, `authorized`, `comprehensive`, `none`:

| Step | Factor | % | Impact | Running Value |
|---|---|---:|---:|---:|
| 0 | Assumed Base Price | — | — | ₹2,05,000 |
| 1 | Bike Age (4 yrs) | -39% | -₹79,950 | ₹1,25,050 |
| 2 | KM Driven (24k vs 32k, 75%) | +2% | +₹2,501 | ₹1,27,551 |
| 3 | Ownership (1st owner) | 0% | ₹0 | ₹1,27,551 |
| 4 | Overall Condition (good) | 0% | ₹0 | ₹1,27,551 |
| 5 | Service History (authorized) | +3% | +₹3,827 | ₹1,31,378 |
| 6 | Insurance Status (comprehensive) | +2% | +₹2,628 | ₹1,34,006 |
| 7 | Accident / Flood History (none) | 0% | ₹0 | ₹1,34,006 |

- **FMV:** `₹1,34,006`
- **Dealer Buying Price (`-12%`, nearest ₹100):** `₹1,17,900`
- **Dealer Selling Price (`+8%`, nearest ₹100):** `₹1,44,700`
- **Dealer Spread:** `₹26,800`

*(Both the unit tests and this example pass `referenceYear = 2026` explicitly so results remain deterministic. The live app uses the current `Asia/Kolkata` calendar year at request time, so starting **1 January 2027** the same input produces a lower valuation because `bike_age` becomes `5` years (`-45%`) and `expectedKm` becomes `40,000 km` (`60%` ratio, still `+2%`)):*

- **2027 result (computed with `referenceYear = 2027`):** `₹2,05,000 - ₹92,250 + ₹2,255 + ₹3,450 + ₹2,369 =` **FMV `₹1,20,824`**, **Dealer Buying `₹1,06,300`** (`-12%`, nearest ₹100), **Dealer Selling `₹1,30,500`** (`+8%`, nearest ₹100), spread `₹24,200`.

---

## Assumptions & Trade-offs

- **Assumed base prices:** Catalog prices are approximate ex-showroom assumptions for demo use, not live market data.
- **Judgement-based percentages:** All adjustment percentages and thresholds are my judgement calls and are not calibrated on real market transaction data.
- **Year only, not month:** Age uses registration year only (in `Asia/Kolkata`), not registration month, so a Dec 2024 and Jan 2024 bike receive the same age depreciation.
- **Present-day base price for old bikes:** Older bikes are depreciated from an assumed present-day variant base price rather than their historical launch price.
- **No variant launch-year validation:** The engine does not check whether a specific variant was actually sold in the entered registration year.
- **Potential factor overlap:** Condition, service history, and accident history may partly double-count the same underlying wear or damage.
- **Flat dealer margin:** The `-12%` buying discount and `+8%` selling markup are flat across all bikes, regardless of segment, liquidity, or ticket size.
- **Sequential multiplicative vs. additive:** Chosen so stacked penalties cannot produce negative values and later factors scale the bike's remaining value (trade-off: fixed-cost items like insurance scale proportionally rather than as a flat rupee amount).
- **Demo auth is not production security:** Environment-configured demo credentials with an HMAC-signed cookie satisfy the deliverable requirement without a database, but are not suitable for real user accounts, password resets, or multi-tenant security.
- **Omitted factors:** City/RTO demand, colour, aftermarket accessories, and seasonality are omitted in v1 to keep the model small and transparent.
- **Remaining `zod` audit advisory:** `npm audit --omit=dev` flags `zod <4.6.6` (high, memory exhaustion on oversized constrained collections); it was not upgraded because the fix requires a breaking major jump from v3 to v4 and our flat scalar schemas do not use constrained collections.
