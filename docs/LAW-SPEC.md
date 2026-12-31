# LAW-SPEC: Malaysia Property MOT Stamp Duty & RPGT (`my-stamp-rpgt`)

## 1. Metadata & Effective Window
- **App Slug**: `my-stamp-rpgt`
- **Jurisdiction**: Malaysia (MY — Inland Revenue Board / LHDN)
- **Statute / Scheme**: Stamp Act 1949 First Schedule Item 32(a) (incl. Budget 2026 8% Foreign Flat Rate effective 2026-01-01) & Real Property Gains Tax Act 1976 (RPGT Schedule 5 Rates & Schedule 4 Exemption)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: MYR (RM); rounded to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Inland Revenue Board of Malaysia (LHDN / HASiL) | Stamp Duty on Property Transfer (MOT) & Budget 2026 8% Foreign Residential Flat Rate | https://www.hasil.gov.my/en/stamp-duty/ |
| S2 | Inland Revenue Board of Malaysia (LHDN / HASiL) | Real Property Gains Tax (RPGT) Rates Schedule 5 & Schedule 4 Exemption | https://www.hasil.gov.my/en/rpgt/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `propertyPriceMyr` | number | `> 0` | `600000` | Purchase price or market value (whichever is higher) for MOT stamp duty. |
| `buyerStatus` | enum | `citizen_pr` \| `foreigner` | `citizen_pr` | Buyer residency status (foreign non-PR / foreign company pays 8% flat from 2026-01-01). |
| `firstTimeHomeBuyer` | boolean | `true` \| `false` | `false` | 100% MOT exemption for Malaysian citizen first residential home `<= RM500,000` (through 2027-12-31). |
| `chargeableGainMyr` | number | `>= 0` | `200000` | Net disposal gain before Schedule 4 individual exemption for RPGT. |
| `sellerStatus` | enum | `citizen_pr` \| `company` \| `foreigner` | `citizen_pr` | Disposer category for RPGT Schedule 5 table. |
| `holdingYear` | integer | `>= 1` | `4` | Disposal year (`1..3`, `4`, `5`, `>= 6`). |

### 3.2 Core Statutory Constants (2026)
1. **MOT Stamp Duty — Citizen / PR (S1)**: `1%` first RM100k; `2%` next RM400k (`RM100k–500k`); `3%` next RM500k (`RM500k–1M`); `4%` above RM1M. First-time citizen residential `<= RM500k`: 100% exempt.
2. **MOT Stamp Duty — Foreigner Non-PR / Foreign Company (Budget 2026, effective `2026-01-01`, S1)**: **Flat `8%`** on residential property transfers (raised from 4% in 2024–2025).
3. **RPGT Schedule 5 Rates (2026, S2)**:
   - Citizen/PR: Yr 1–3 `30%`, Yr 4 `20%`, Yr 5 `15%`, Yr 6+ **`0%`**.
   - Malaysian Company: Yr 1–3 `30%`, Yr 4 `20%`, Yr 5 `15%`, Yr 6+ **`10%`**.
   - Foreigner / Foreign Co: Yr 1–5 `30%`, Yr 6+ **`10%`**.
4. **RPGT Schedule 4 Individual Exemption (S2)**: `exemption = max(10000, 0.10 * chargeableGainMyr)` (individuals only; companies get `0`).

### 3.3 Exact Calculation Algorithm
```text
if buyerStatus == 'foreigner':
  motStampDuty = round2(propertyPriceMyr * 0.08)
elif firstTimeHomeBuyer and propertyPriceMyr <= 500000:
  motStampDuty = 0
else:
  motStampDuty = progressiveMot(propertyPriceMyr) # 1% / 2% / 3% / 4%

exemption = (sellerStatus == 'company') ? 0 : max(10000, 0.10 * chargeableGainMyr)
taxableGain = max(0, chargeableGainMyr - exemption)
rpgtPayable = round2(taxableGain * rpgtRate(sellerStatus, holdingYear))
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Citizen MOT RM600,000 non-first-time -> RM12,000)**: `buyerStatus=citizen_pr, propertyPriceMyr=600000, firstTimeHomeBuyer=false, motStampDuty=12000` (S1).
2. **Case 2 (Citizen MOT RM1,200,000 -> RM32,000)**: `buyerStatus=citizen_pr, propertyPriceMyr=1200000, firstTimeHomeBuyer=false, motStampDuty=32000` (S1).
3. **Case 3 (Foreigner Non-PR MOT RM1,000,000 in 2026 @ 8% -> RM80,000)**: `buyerStatus=foreigner, propertyPriceMyr=1000000, motStampDuty=80000` (S1).
4. **Case 4 (Citizen RPGT Year 4, Gain RM200,000 -> exempt RM20k, taxable RM180k @ 20% -> RM36,000)**: `sellerStatus=citizen_pr, holdingYear=4, chargeableGainMyr=200000, exemption=20000, rpgtPayable=36000` (S2).
5. **Case 5 (Citizen RPGT Year 6+, Gain RM300,000 -> 0% = RM0)**: `sellerStatus=citizen_pr, holdingYear=6, chargeableGainMyr=300000, rpgtPayable=0` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified 2026 Malaysia MOT stamp duty (including Budget 2026 8% foreign flat rate) and RPGT rates/exemption across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B8 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched 1%-4% MOT tiers, Budget 2026 8% foreign MOT default, RPGT Schedule 4/5, and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
