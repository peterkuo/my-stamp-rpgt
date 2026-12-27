'use strict';

// Malaysia MOT Stamp Duty (Stamp Act 1949, Schedule 1 Item 32(a), Budget 2025/2026)
// & Real Property Gains Tax / CKHT (RPGT Act 1976, Self-Assessment System from 1 Jan 2025).
// All monetary calculations run in integer sen (1 RM = 100 sen) for zero rounding drift.
// All date calculations use Date.UTC() to avoid local timezone and DST off-by-one errors.

const LAW_META = Object.freeze({
  region: 'MY',
  taxYear: '2025-2026',
  effectiveFrom: '2026-01-01',
  reviewDue: '2027-01-01',
  authority: 'LHDN (HASiL) & Ministry of Finance Malaysia — Stamp Act 1949 / RPGT Act 1976',
  officialUrl: 'https://www.hasil.gov.my/'
});

const MAX_RM = 100_000_000;
const MAX_SEN = MAX_RM * 100;
const FIRST_HOME_CAP_SEN = 500_000 * 100;
const SCH4_MIN_EXEMPTION_SEN = 10_000 * 100;

const MOT_TIERS = Object.freeze([
  Object.freeze({ id: 't1', limitSen: 10_000_000, ratePct: 1 }), // First RM100k
  Object.freeze({ id: 't2', limitSen: 40_000_000, ratePct: 2 }), // Next RM400k (100k-500k)
  Object.freeze({ id: 't3', limitSen: 50_000_000, ratePct: 3 }), // Next RM500k (500k-1M)
  Object.freeze({ id: 't4', limitSen: Infinity, ratePct: 4 })    // Above RM1M
]);

const RPGT_RATES = Object.freeze({
  citizen_pr: Object.freeze({ y1_3: 30, y4: 20, y5: 15, y6_plus: 0 }),
  company_my: Object.freeze({ y1_3: 30, y4: 20, y5: 15, y6_plus: 10 }),
  foreigner: Object.freeze({ y1_3: 30, y4: 30, y5: 30, y6_plus: 10 })
});

function toSen(rm, fallbackRm = 0) {
  const n = Number(rm);
  if (!Number.isFinite(n)) return Math.round(fallbackRm * 100);
  const sen = Math.round(n * 100);
  return Math.min(MAX_SEN, Math.max(0, sen));
}

function fromSen(sen) {
  return Math.round(Number(sen) || 0) / 100;
}

function clampRm(rm, fallbackRm = 0) {
  return fromSen(toSen(rm, fallbackRm));
}

function parseIsoDateUtc(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  return { year, month, day, ms };
}

function addYearsUtcMs(parsed, years) {
  const targetYear = parsed.year + years;
  const lastDayOfMonth = new Date(Date.UTC(targetYear, parsed.month, 0)).getUTCDate();
  const clampedDay = Math.min(parsed.day, lastDayOfMonth);
  return Date.UTC(targetYear, parsed.month - 1, clampedDay);
}

function isLawReviewDue(nowInput = new Date()) {
  const due = parseIsoDateUtc(LAW_META.reviewDue);
  if (!due) return false;
  const dt = nowInput instanceof Date ? nowInput : new Date(nowInput);
  if (Number.isNaN(dt.getTime())) return false;
  const todayUtc = Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate());
  return todayUtc >= due.ms;
}

function computeHoldingFromDates(acqDateStr, dispDateStr) {
  const acq = parseIsoDateUtc(acqDateStr);
  const disp = parseIsoDateUtc(dispDateStr);
  if (!acq || !disp) {
    return { valid: false, invalidOrder: false, tier: 'y4', fullYears: 3, totalDays: 0 };
  }
  if (disp.ms < acq.ms) {
    return { valid: false, invalidOrder: true, tier: 'y1_3', fullYears: 0, totalDays: 0 };
  }
  const totalDays = Math.round((disp.ms - acq.ms) / 86_400_000);
  const y3 = addYearsUtcMs(acq, 3);
  const y4 = addYearsUtcMs(acq, 4);
  const y5 = addYearsUtcMs(acq, 5);
  let tier = 'y6_plus';
  if (disp.ms <= y3) tier = 'y1_3';
  else if (disp.ms <= y4) tier = 'y4';
  else if (disp.ms <= y5) tier = 'y5';

  let fullYears = disp.year - acq.year;
  const annivMs = addYearsUtcMs(acq, fullYears);
  if (disp.ms < annivMs) fullYears = Math.max(0, fullYears - 1);

  return { valid: true, invalidOrder: false, tier, fullYears, totalDays };
}

function computeTieredMotSen(priceSen) {
  let remaining = Math.max(0, Math.round(priceSen));
  const tiers = [];
  let totalMotSen = 0;

  for (const tier of MOT_TIERS) {
    const portionSen = tier.limitSen === Infinity ? remaining : Math.min(remaining, tier.limitSen);
    const dutySen = Math.round((portionSen * tier.ratePct) / 100);
    tiers.push({
      id: tier.id,
      ratePct: tier.ratePct,
      portionSen,
      dutySen
    });
    totalMotSen += dutySen;
    remaining -= portionSen;
  }

  return { tiers, totalMotSen };
}

function calculateStampDuty(input = {}) {
  const priceSen = toSen(input.priceRm, 650_000);
  const buyerType = ['citizen', 'pr', 'foreigner'].includes(input.buyerType) ? input.buyerType : 'citizen';
  const regime = input.regime === '2025' ? '2025' : '2026';
  const firstHome = Boolean(input.firstHome);
  const includeLoan = input.includeLoan !== false;
  const rawLoanSen = toSen(input.loanAmountRm, Math.round(fromSen(priceSen) * 0.9));
  const loanSen = Math.min(priceSen, rawLoanSen);

  const tiered = computeTieredMotSen(priceSen);
  const foreignRatePct = regime === '2026' ? 8 : 4;
  const foreignMotSen = Math.round((priceSen * foreignRatePct) / 100);
  const baseLoanDutySen = includeLoan ? Math.round((loanSen * 5) / 1000) : 0;

  const isFirstHomeEligible = buyerType === 'citizen' && firstHome && priceSen > 0 && priceSen <= FIRST_HOME_CAP_SEN;
  const firstHomeOverCap = buyerType === 'citizen' && firstHome && priceSen > FIRST_HOME_CAP_SEN;

  let motDutySen = 0;
  let loanDutySen = 0;
  let exemptionSavedSen = 0;
  let effectiveRule = 'standard';

  if (buyerType === 'foreigner') {
    motDutySen = foreignMotSen;
    loanDutySen = baseLoanDutySen;
    effectiveRule = regime === '2026' ? 'foreign_8' : 'foreign_4';
  } else if (isFirstHomeEligible) {
    motDutySen = 0;
    loanDutySen = 0;
    exemptionSavedSen = tiered.totalMotSen + baseLoanDutySen;
    effectiveRule = 'first_home_exempt';
  } else {
    motDutySen = tiered.totalMotSen;
    loanDutySen = baseLoanDutySen;
    effectiveRule = firstHomeOverCap ? 'over_500k_cap' : 'standard';
  }

  const totalDutySen = motDutySen + loanDutySen;
  const effectiveRatePct = priceSen > 0 ? (totalDutySen / priceSen) * 100 : 0;

  return {
    priceSen,
    loanSen,
    buyerType,
    regime,
    firstHome,
    includeLoan,
    tiers: tiered.tiers,
    standardMotSen: tiered.totalMotSen,
    foreignMotSen,
    foreignRatePct,
    baseLoanDutySen,
    motDutySen,
    loanDutySen,
    totalDutySen,
    exemptionSavedSen,
    isFirstHomeEligible,
    firstHomeOverCap,
    effectiveRule,
    effectiveRatePct,
    comparison: {
      citizenStandardSen: tiered.totalMotSen + baseLoanDutySen,
      citizenFirstHomeSen: priceSen > 0 && priceSen <= FIRST_HOME_CAP_SEN ? 0 : tiered.totalMotSen + baseLoanDutySen,
      prSen: tiered.totalMotSen + baseLoanDutySen,
      foreignerSen: foreignMotSen + baseLoanDutySen
    }
  };
}

function calculateRpgt(input = {}) {
  const disposalSen = toSen(input.disposalPriceRm, 850_000);
  const acquisitionSen = toSen(input.acquisitionPriceRm, 600_000);
  const expensesSen = toSen(input.expensesRm, 35_000);
  const sellerType = Object.hasOwn(RPGT_RATES, input.sellerType) ? input.sellerType : 'citizen_pr';
  const holdingMode = input.holdingMode === 'dates' ? 'dates' : 'tier';
  const acqDate = typeof input.acqDate === 'string' && parseIsoDateUtc(input.acqDate) ? input.acqDate : '2022-03-15';
  const dispDate = typeof input.dispDate === 'string' && parseIsoDateUtc(input.dispDate) ? input.dispDate : '2026-06-20';
  const validTiers = ['y1_3', 'y4', 'y5', 'y6_plus'];
  const manualTier = validTiers.includes(input.holdingTier) ? input.holdingTier : 'y4';
  const dateInfo = computeHoldingFromDates(acqDate, dispDate);
  const activeTier = holdingMode === 'dates' && dateInfo.valid ? dateInfo.tier : manualTier;
  const lifetimeExemption = Boolean(input.lifetimeExemption);

  const grossGainSen = disposalSen - acquisitionSen - expensesSen;
  const isGain = grossGainSen > 0;
  const hasSch4Eligibility = isGain && sellerType !== 'company_my';
  const sch4RawSen = hasSch4Eligibility
    ? Math.max(SCH4_MIN_EXEMPTION_SEN, Math.round((grossGainSen * 10) / 100))
    : 0;
  const schedule4ExemptionSen = isGain ? Math.min(grossGainSen, sch4RawSen) : 0;
  const afterSch4Sen = isGain ? grossGainSen - schedule4ExemptionSen : 0;
  const isLifetimeApplied = isGain && sellerType === 'citizen_pr' && lifetimeExemption;
  const netChargeableGainSen = isLifetimeApplied ? 0 : afterSch4Sen;

  const ratePct = RPGT_RATES[sellerType][activeTier];
  const rpgtPayableSen = isGain ? Math.round((netChargeableGainSen * ratePct) / 100) : 0;
  const netProceedsSen = disposalSen - expensesSen - rpgtPayableSen;
  const effectiveOnGainPct = grossGainSen > 0 ? (rpgtPayableSen / grossGainSen) * 100 : 0;

  const compareFor = type => {
    if (!isGain) return 0;
    const r = RPGT_RATES[type][activeTier];
    const sch4 = type === 'company_my'
      ? 0
      : Math.min(grossGainSen, Math.max(SCH4_MIN_EXEMPTION_SEN, Math.round((grossGainSen * 10) / 100)));
    const netGain = grossGainSen - sch4;
    return Math.round((netGain * r) / 100);
  };

  return {
    disposalSen,
    acquisitionSen,
    expensesSen,
    sellerType,
    holdingMode,
    acqDate,
    dispDate,
    dateInfo,
    activeTier,
    lifetimeExemption,
    isLifetimeApplied,
    grossGainSen,
    isGain,
    schedule4ExemptionSen,
    afterSch4Sen,
    netChargeableGainSen,
    ratePct,
    rpgtPayableSen,
    netProceedsSen,
    effectiveOnGainPct,
    comparison: {
      citizenPrSen: compareFor('citizen_pr'),
      companyMySen: compareFor('company_my'),
      foreignerSen: compareFor('foreigner')
    }
  };
}

function normalizeConfig(input = {}) {
  const mode = input.mode === 'rpgt' ? 'rpgt' : 'stamp';
  const priceRm = clampRm(input.priceRm, 650_000);
  const buyerType = ['citizen', 'pr', 'foreigner'].includes(input.buyerType) ? input.buyerType : 'citizen';
  const regime = input.regime === '2025' ? '2025' : '2026';
  const firstHome = Boolean(input.firstHome);
  const includeLoan = input.includeLoan !== false;
  const loanAmountRm = Math.min(priceRm, clampRm(input.loanAmountRm, Math.round(priceRm * 0.9)));

  const disposalPriceRm = clampRm(input.disposalPriceRm, 850_000);
  const acquisitionPriceRm = clampRm(input.acquisitionPriceRm, 600_000);
  const expensesRm = clampRm(input.expensesRm, 35_000);
  const sellerType = Object.hasOwn(RPGT_RATES, input.sellerType) ? input.sellerType : 'citizen_pr';
  const holdingMode = input.holdingMode === 'dates' ? 'dates' : 'tier';
  const acqDate = typeof input.acqDate === 'string' && parseIsoDateUtc(input.acqDate) ? input.acqDate : '2022-03-15';
  const dispDate = typeof input.dispDate === 'string' && parseIsoDateUtc(input.dispDate) ? input.dispDate : '2026-06-20';
  const holdingTier = ['y1_3', 'y4', 'y5', 'y6_plus'].includes(input.holdingTier) ? input.holdingTier : 'y4';
  const lifetimeExemption = Boolean(input.lifetimeExemption);

  return {
    schemaVersion: 1,
    mode,
    priceRm,
    buyerType,
    regime,
    firstHome,
    includeLoan,
    loanAmountRm,
    disposalPriceRm,
    acquisitionPriceRm,
    expensesRm,
    sellerType,
    holdingMode,
    acqDate,
    dispDate,
    holdingTier,
    lifetimeExemption
  };
}

function evaluateCalculation(input = {}) {
  const config = normalizeConfig(input);
  const stamp = calculateStampDuty(config);
  const rpgt = calculateRpgt(config);
  return { config, stamp, rpgt };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    MAX_RM,
    MAX_SEN,
    FIRST_HOME_CAP_SEN,
    MOT_TIERS,
    RPGT_RATES,
    toSen,
    fromSen,
    clampRm,
    parseIsoDateUtc,
    addYearsUtcMs,
    isLawReviewDue,
    computeHoldingFromDates,
    calculateStampDuty,
    calculateRpgt,
    normalizeConfig,
    evaluateCalculation
  };
}
