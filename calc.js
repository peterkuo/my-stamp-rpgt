'use strict';

// Malaysia MOT Stamp Duty (Stamp Act 1949, Schedule 1 Item 32(a), Budget 2025/2026)
// & Real Property Gains Tax / CKHT (RPGT Act 1976, Self-Assessment System from 1 Jan 2025).
// Thin adapter delegating all deterministic statutory calculations to the single-repo
// calculator-kit runtime (calc-kit.js + calc-descriptor.js). Zero duplicate tax formulas.

const _kitRuntime = typeof require === 'function'
  ? { kit: require('./calc-kit.js'), descriptor: require('./calc-descriptor.js') }
  : { kit: globalThis.CalculatorKit, descriptor: globalThis.CalculatorDescriptor };

const _CK = _kitRuntime.kit;
const _DESC = _kitRuntime.descriptor;
const _ENGINE = _CK.createCalculatorEngine(_DESC);
const _MY2026 = _DESC.params.my2026;
const _INPUT_SPECS = Object.freeze(Object.fromEntries(_DESC.inputs.map(spec => [spec.id, spec])));

const KIT_ENGINE_VERSION = _CK.ENGINE_VERSION;

const LAW_META = Object.freeze({
  region: _DESC.LAW_META.region,
  taxYear: _DESC.LAW_META.taxYear,
  effectiveFrom: _DESC.LAW_META.effectiveFrom,
  reviewDue: _DESC.LAW_META.reviewDue,
  authority: _DESC.LAW_META.authority,
  officialUrl: 'https://www.hasil.gov.my/'
});

const MAX_RM = 100_000_000;
const MAX_SEN = MAX_RM * 100;
const FIRST_HOME_CAP_SEN = Number(_MY2026.firstHomeCapSen);

const MOT_TIERS = Object.freeze([
  Object.freeze({ id: 't1', limitSen: 10_000_000, ratePct: 1 }),
  Object.freeze({ id: 't2', limitSen: 40_000_000, ratePct: 2 }),
  Object.freeze({ id: 't3', limitSen: 50_000_000, ratePct: 3 }),
  Object.freeze({ id: 't4', limitSen: Infinity, ratePct: 4 })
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

function senToDecimalStr(sen) {
  return _CK.formatMinorToDecimalString(BigInt(Math.round(sen)), 2, '.');
}

function parseIsoDateUtc(str) {
  const res = _CK.parseStrictIsoDate(str);
  if (res.status !== 'ok') return null;
  const { year, month, day } = res.value;
  return { year, month, day, ms: Date.UTC(year, month - 1, day) };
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
  const acq = _CK.parseStrictIsoDate(acqDateStr);
  const disp = _CK.parseStrictIsoDate(dispDateStr);
  if (acq.status !== 'ok' || disp.status !== 'ok') {
    return { valid: false, invalidOrder: false, tier: 'y4', fullYears: 3, totalDays: 0 };
  }
  const tenure = _CK.computeCompletedTenure(acq.value.iso, disp.value.iso, { feb29Policy: 'feb28' });
  if (tenure.status !== 'ok') {
    return { valid: false, invalidOrder: true, tier: 'y1_3', fullYears: 0, totalDays: 0 };
  }
  const span = _CK.computeDateSpan(acq.value.iso, disp.value.iso, {
    includeStart: true,
    includeEnd: true,
    requirePositiveActive: false
  });
  const totalDays = span.status === 'ok' ? Number(span.value.calendarDays - 1n) : 0;
  const fy = Number(tenure.value.fullYears);
  const exactAnniv = tenure.value.remMonths === 0n && tenure.value.remDays === 0n;
  let tier = 'y6_plus';
  if (fy < 3 || (fy === 3 && exactAnniv)) tier = 'y1_3';
  else if (fy < 4 || (fy === 4 && exactAnniv)) tier = 'y4';
  else if (fy < 5 || (fy === 5 && exactAnniv)) tier = 'y5';
  return { valid: true, invalidOrder: false, tier, fullYears: fy, totalDays };
}

function mapEngineOutputs(config, rawOut, dateInfoOverride) {
  const tiers = (rawOut.motTierBreakdown || []).map((row, idx) => ({
    id: MOT_TIERS[idx] ? MOT_TIERS[idx].id : 't' + (idx + 1),
    ratePct: Number(row.rateNum),
    portionSen: Number(row.taxable),
    dutySen: Number(row.charge)
  }));

  const dateInfo = dateInfoOverride || computeHoldingFromDates(config.acqDate, config.dispDate);

  const stamp = {
    priceSen: Number(rawOut.priceSen),
    loanSen: Number(rawOut.loanSen),
    buyerType: config.buyerType,
    regime: config.regime,
    firstHome: config.firstHome,
    includeLoan: config.includeLoan,
    tiers,
    standardMotSen: Number(rawOut.standardMotSen),
    foreignMotSen: Number(rawOut.foreignMotSen),
    foreignRatePct: Number(rawOut.foreignRatePct),
    baseLoanDutySen: Number(rawOut.baseLoanDutySen),
    motDutySen: Number(rawOut.motDutySen),
    loanDutySen: Number(rawOut.loanDutySen),
    totalDutySen: Number(rawOut.totalStampDutySen),
    exemptionSavedSen: Number(rawOut.exemptionSavedSen),
    isFirstHomeEligible: Boolean(rawOut.isFirstHomeEligible),
    firstHomeOverCap: Boolean(rawOut.firstHomeOverCap),
    effectiveRule: String(rawOut.effectiveStampRule),
    effectiveRatePct: Number(rawOut.effectiveStampRateBps) / 100,
    comparison: {
      citizenStandardSen: Number(rawOut.cmpCitizenStdSen),
      citizenFirstHomeSen: Number(rawOut.cmpCitizen1stSen),
      prSen: Number(rawOut.cmpPrSen),
      foreignerSen: Number(rawOut.cmpForeignerSen)
    }
  };

  const rpgt = {
    disposalSen: Number(rawOut.disposalSen),
    acquisitionSen: Number(rawOut.acquisitionSen),
    expensesSen: Number(rawOut.expensesSen),
    sellerType: config.sellerType,
    holdingMode: config.holdingMode,
    acqDate: config.acqDate,
    dispDate: config.dispDate,
    dateInfo,
    activeTier: String(rawOut.activeTier),
    lifetimeExemption: config.lifetimeExemption,
    isLifetimeApplied: Boolean(rawOut.isLifetimeApplied),
    grossGainSen: Number(rawOut.grossGainSen),
    isGain: Boolean(rawOut.isGain),
    schedule4ExemptionSen: Number(rawOut.schedule4ExemptionSen),
    afterSch4Sen: Number(rawOut.afterSch4Sen),
    netChargeableGainSen: Number(rawOut.netChargeableGainSen),
    ratePct: Number(rawOut.rpgtRatePct),
    rpgtPayableSen: Number(rawOut.rpgtPayableSen),
    netProceedsSen: Number(rawOut.netProceedsSen),
    effectiveOnGainPct: Number(rawOut.effectiveRpgtOnGainBps) / 100,
    comparison: {
      citizenPrSen: Number(rawOut.cmpSellerCitizenPrSen),
      companyMySen: Number(rawOut.cmpSellerCompanyMySen),
      foreignerSen: Number(rawOut.cmpSellerForeignerSen)
    }
  };

  return { stamp, rpgt };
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

function evalDateForRegime(regime) {
  return regime === '2025' ? '2025-01-01' : '2026-06-01';
}

function toRawStr(v) {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  if (typeof v === 'bigint') return v.toString();
  return v === undefined || v === null ? '' : String(v);
}

// Strict evaluation with zero silent clamping (fixes MY-STAMP-RPGT-P2-001).
function evaluateStrict(rawInput = {}) {
  const mode = rawInput.mode === 'rpgt' ? 'rpgt' : 'stamp';
  const buyerType = ['citizen', 'pr', 'foreigner'].includes(rawInput.buyerType) ? rawInput.buyerType : 'citizen';
  const regime = rawInput.regime === '2025' ? '2025' : '2026';
  const sellerType = Object.hasOwn(RPGT_RATES, rawInput.sellerType) ? rawInput.sellerType : 'citizen_pr';
  const holdingMode = rawInput.holdingMode === 'dates' ? 'dates' : 'tier';
  const holdingTier = ['y1_3', 'y4', 'y5', 'y6_plus'].includes(rawInput.holdingTier) ? rawInput.holdingTier : 'y4';
  const firstHome = Boolean(rawInput.firstHome);
  const includeLoan = rawInput.includeLoan !== false;
  const lifetimeExemption = Boolean(rawInput.lifetimeExemption);

  const engineInput = {
    mode,
    priceRm: toRawStr(rawInput.priceRm),
    buyerType,
    firstHome,
    includeLoan,
    loanAmountRm: toRawStr(rawInput.loanAmountRm),
    disposalPriceRm: toRawStr(rawInput.disposalPriceRm),
    acquisitionPriceRm: toRawStr(rawInput.acquisitionPriceRm),
    expensesRm: toRawStr(rawInput.expensesRm),
    sellerType,
    holdingMode,
    acqDate: typeof rawInput.acqDate === 'string' ? rawInput.acqDate : '',
    dispDate: typeof rawInput.dispDate === 'string' ? rawInput.dispDate : '',
    holdingTier,
    lifetimeExemption
  };

  // Validate per-field errors so UI can highlight every offending input simultaneously
  const fieldErrors = {};
  for (const id of ['priceRm', 'loanAmountRm', 'disposalPriceRm', 'acquisitionPriceRm', 'expensesRm']) {
    const parsed = _CK.parseFieldInput(_INPUT_SPECS[id], engineInput[id], _DESC.format);
    if (parsed.status !== 'ok') fieldErrors[id] = parsed.reason || parsed.status;
  }

  const res = _ENGINE.evaluate(engineInput, { evaluationDate: evalDateForRegime(regime) });
  if (!res.actionsAllowed) {
    if (res.errorField && !fieldErrors[res.errorField]) {
      fieldErrors[res.errorField] = res.reason || res.status;
    }
    return {
      ok: false,
      status: res.status,
      errorField: res.errorField,
      reason: res.reason,
      fieldErrors,
      config: null,
      stamp: null,
      rpgt: null,
      snapshot: null
    };
  }

  const o = res.snapshot.outputs;
  const config = {
    schemaVersion: 1,
    mode,
    priceRm: fromSen(Number(o.priceSen)),
    buyerType,
    regime,
    firstHome,
    includeLoan,
    loanAmountRm: fromSen(Number(o.loanSen)),
    disposalPriceRm: fromSen(Number(o.disposalSen)),
    acquisitionPriceRm: fromSen(Number(o.acquisitionSen)),
    expensesRm: fromSen(Number(o.expensesSen)),
    sellerType,
    holdingMode,
    acqDate: engineInput.acqDate,
    dispDate: engineInput.dispDate,
    holdingTier,
    lifetimeExemption
  };

  const mapped = mapEngineOutputs(config, o);
  return {
    ok: true,
    status: 'ok',
    errorField: null,
    reason: null,
    fieldErrors: {},
    config,
    stamp: mapped.stamp,
    rpgt: mapped.rpgt,
    snapshot: res.snapshot
  };
}

function parseStrictState(rawObj) {
  if (!rawObj || typeof rawObj !== 'object' || Array.isArray(rawObj)) return { ok: false, config: null };
  if (rawObj.schemaVersion !== undefined && rawObj.schemaVersion !== 1) return { ok: false, config: null };
  const candidate = {
    mode: rawObj.mode ?? 'stamp',
    priceRm: rawObj.priceRm,
    buyerType: rawObj.buyerType ?? 'citizen',
    regime: rawObj.regime ?? '2026',
    firstHome: Boolean(rawObj.firstHome),
    includeLoan: rawObj.includeLoan !== false,
    loanAmountRm: rawObj.loanAmountRm,
    disposalPriceRm: rawObj.disposalPriceRm,
    acquisitionPriceRm: rawObj.acquisitionPriceRm,
    expensesRm: rawObj.expensesRm,
    sellerType: rawObj.sellerType ?? 'citizen_pr',
    holdingMode: rawObj.holdingMode ?? 'tier',
    acqDate: typeof rawObj.acqDate === 'string' ? rawObj.acqDate : '2022-03-15',
    dispDate: typeof rawObj.dispDate === 'string' ? rawObj.dispDate : '2026-06-20',
    holdingTier: rawObj.holdingTier ?? 'y4',
    lifetimeExemption: Boolean(rawObj.lifetimeExemption)
  };
  const checked = evaluateStrict(candidate);
  if (!checked.ok) return { ok: false, config: null };
  return { ok: true, config: checked.config };
}

function evaluateCalculation(input = {}) {
  const config = normalizeConfig(input);
  const res = _ENGINE.evaluate({
    mode: config.mode,
    priceRm: senToDecimalStr(toSen(config.priceRm, 650_000)),
    buyerType: config.buyerType,
    firstHome: config.firstHome,
    includeLoan: config.includeLoan,
    loanAmountRm: senToDecimalStr(toSen(config.loanAmountRm, Math.round(config.priceRm * 0.9))),
    disposalPriceRm: senToDecimalStr(toSen(config.disposalPriceRm, 850_000)),
    acquisitionPriceRm: senToDecimalStr(toSen(config.acquisitionPriceRm, 600_000)),
    expensesRm: senToDecimalStr(toSen(config.expensesRm, 35_000)),
    sellerType: config.sellerType,
    holdingMode: config.holdingMode,
    acqDate: config.acqDate,
    dispDate: config.dispDate,
    holdingTier: config.holdingTier,
    lifetimeExemption: config.lifetimeExemption
  }, { evaluationDate: evalDateForRegime(config.regime) });

  const rawOut = res.actionsAllowed ? res.snapshot.outputs : Object.fromEntries(
    Object.entries(res.outputs).map(([k, v]) => [k, v.value])
  );
  const mapped = mapEngineOutputs(config, rawOut);
  return { config, stamp: mapped.stamp, rpgt: mapped.rpgt };
}

function calculateStampDuty(input = {}) {
  const priceSen = toSen(input.priceRm, 650_000);
  const loanRm = input.loanAmountRm !== undefined ? input.loanAmountRm : fromSen(Math.round(priceSen * 0.9));
  return evaluateCalculation({ ...input, priceRm: fromSen(priceSen), loanAmountRm: loanRm }).stamp;
}

function calculateRpgt(input = {}) {
  const res = evaluateCalculation({
    ...input,
    holdingMode: input.holdingMode === 'dates' ? 'dates' : 'tier'
  });
  return res.rpgt;
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    KIT_ENGINE_VERSION,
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
    evaluateCalculation,
    evaluateStrict,
    parseStrictState
  };
}
