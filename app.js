'use strict';

const el = id => document.getElementById(id);
const storageKey = 'my-stamp-rpgt.language';
const stateKey = 'my-stamp-rpgt.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  mode: 'stamp',
  priceRm: 650000,
  buyerType: 'citizen',
  regime: '2026',
  firstHome: false,
  includeLoan: true,
  loanAmountRm: 585000,
  disposalPriceRm: 850000,
  acquisitionPriceRm: 600000,
  expensesRm: 35000,
  sellerType: 'citizen_pr',
  holdingMode: 'tier',
  acqDate: '2022-03-15',
  dispDate: '2026-06-20',
  holdingTier: 'y4',
  lifetimeExemption: false
});

let state = loadState();
let rawFields = rawFieldsFromState(state);
let lastEvalOk = true;
let lastUndoSnapshot = null;
let toastTimer = 0;
let activeMobileTab = 'inputs';
let loanAutoLinked = true;

function rawFieldsFromState(cfg) {
  return {
    priceRm: String(cfg.priceRm),
    loanAmountRm: String(cfg.loanAmountRm),
    disposalPriceRm: String(cfg.disposalPriceRm),
    acquisitionPriceRm: String(cfg.acquisitionPriceRm),
    expensesRm: String(cfg.expensesRm),
    acqDate: String(cfg.acqDate),
    dispDate: String(cfg.dispDate)
  };
}

function readInputRaw(inputEl) {
  if (!inputEl) return '';
  if (inputEl.validity && inputEl.validity.badInput) return 'invalid';
  return inputEl.value;
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 2400;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
  } else if (undoBtn) {
    undoBtn.hidden = true;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function encodeFragment(cfg) {
  const payload = {
    m: cfg.mode,
    p: cfg.priceRm,
    b: cfg.buyerType,
    r: cfg.regime,
    fh: cfg.firstHome ? 1 : 0,
    il: cfg.includeLoan ? 1 : 0,
    la: cfg.loanAmountRm,
    dp: cfg.disposalPriceRm,
    ap: cfg.acquisitionPriceRm,
    ex: cfg.expensesRm,
    st: cfg.sellerType,
    hm: cfg.holdingMode,
    ad: cfg.acqDate,
    dd: cfg.dispDate,
    ht: cfg.holdingTier,
    le: cfg.lifetimeExemption ? 1 : 0
  };
  return '#s=' + encodeURIComponent(JSON.stringify(payload));
}

function decodeFragment(hashStr) {
  if (!hashStr || !hashStr.startsWith('#s=')) return null;
  try {
    const raw = decodeURIComponent(hashStr.slice(3));
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return null;
    const strict = parseStrictState({
      schemaVersion: 1,
      mode: d.m,
      priceRm: d.p,
      buyerType: d.b,
      regime: d.r,
      firstHome: Boolean(d.fh),
      includeLoan: Boolean(d.il),
      loanAmountRm: d.la,
      disposalPriceRm: d.dp,
      acquisitionPriceRm: d.ap,
      expensesRm: d.ex,
      sellerType: d.st,
      holdingMode: d.hm,
      acqDate: d.ad,
      dispDate: d.dd,
      holdingTier: d.ht,
      lifetimeExemption: Boolean(d.le)
    });
    return strict.ok ? strict.config : null;
  } catch {
    return null;
  }
}

function loadState() {
  const fromHash = decodeFragment(typeof location !== 'undefined' ? location.hash : '');
  if (fromHash) return fromHash;
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    const strict = parseStrictState(parsed);
    return strict.ok ? strict.config : normalizeConfig(DEFAULT_STATE);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore private mode or storage quota failures cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatRm(sen, signed = false) {
  const val = sen / 100;
  const absFormatted = Math.abs(val).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (val < 0) return '−RM ' + absFormatted;
  if (signed && val > 0) return '+RM ' + absFormatted;
  return 'RM ' + absFormatted;
}

function formatPct(pct) {
  return Number(pct).toFixed(2) + '%';
}

function tierLabel(tier, t) {
  if (tier === 'y1_3') return t.tierY1_3;
  if (tier === 'y4') return t.tierY4;
  if (tier === 'y5') return t.tierY5;
  return t.tierY6_plus;
}

function setMobileTab(tab) {
  activeMobileTab = tab === 'results' ? 'results' : 'inputs';
  const isResults = activeMobileTab === 'results';
  el('tabInputs').setAttribute('aria-selected', String(!isResults));
  el('tabResults').setAttribute('aria-selected', String(isResults));
  el('panelInputs').classList.toggle('is-active', !isResults);
  el('panelResults').classList.toggle('is-active', isResults);
  el('mobileLiveBar').hidden = isResults;
}

function syncInputsFromState() {
  rawFields = rawFieldsFromState(state);
  el('propPrice').value = state.priceRm;
  el('loanAmount').value = state.loanAmountRm;
  el('firstHomeToggle').checked = state.firstHome;
  el('loanToggle').checked = state.includeLoan;
  el('dispPrice').value = state.disposalPriceRm;
  el('acqPrice').value = state.acquisitionPriceRm;
  el('expAmount').value = state.expensesRm;
  el('acqDate').value = state.acqDate;
  el('dispDate').value = state.dispDate;
  el('lifetimeToggle').checked = state.lifetimeExemption;
}

function candidateInputForActiveMode() {
  const isRpgt = state.mode === 'rpgt';
  return {
    mode: state.mode,
    priceRm: isRpgt ? String(state.priceRm) : rawFields.priceRm,
    buyerType: state.buyerType,
    regime: state.regime,
    firstHome: state.firstHome,
    includeLoan: state.includeLoan,
    loanAmountRm: isRpgt ? String(state.loanAmountRm) : (state.includeLoan ? rawFields.loanAmountRm : String(state.loanAmountRm)),
    disposalPriceRm: isRpgt ? rawFields.disposalPriceRm : String(state.disposalPriceRm),
    acquisitionPriceRm: isRpgt ? rawFields.acquisitionPriceRm : String(state.acquisitionPriceRm),
    expensesRm: isRpgt ? rawFields.expensesRm : String(state.expensesRm),
    sellerType: state.sellerType,
    holdingMode: state.holdingMode,
    acqDate: isRpgt && state.holdingMode === 'dates' ? rawFields.acqDate : String(state.acqDate),
    dispDate: isRpgt && state.holdingMode === 'dates' ? rawFields.dispDate : String(state.dispDate),
    holdingTier: state.holdingTier,
    lifetimeExemption: state.lifetimeExemption
  };
}

function setFieldAlert(inputId, errId, isInvalid, message) {
  const inputNode = el(inputId);
  const errNode = el(errId);
  if (inputNode) {
    if (isInvalid) inputNode.setAttribute('aria-invalid', 'true');
    else inputNode.removeAttribute('aria-invalid');
  }
  if (errNode) {
    errNode.hidden = !isInvalid;
    errNode.textContent = isInvalid ? message : '';
  }
}

function syncResultActions(enabled) {
  for (const id of ['shareBtn', 'copySummaryBtn', 'printBtn']) {
    const btn = el(id);
    if (btn) btn.disabled = !enabled;
  }
}

function renderBreakdownRow(label, basis, amountText, cls = '') {
  const tr = document.createElement('tr');
  if (cls) tr.className = cls;
  const td1 = document.createElement('td');
  td1.textContent = label;
  const td2 = document.createElement('td');
  td2.textContent = basis;
  const td3 = document.createElement('td');
  td3.className = 'num';
  td3.dir = 'ltr';
  td3.textContent = amountText;
  tr.append(td1, td2, td3);
  return tr;
}

function renderCompareCell(label, amountSen, active) {
  const div = document.createElement('div');
  div.className = 'cmp-cell' + (active ? ' is-active' : '');
  const span = document.createElement('span');
  span.textContent = label;
  const strong = document.createElement('strong');
  strong.dir = 'ltr';
  strong.textContent = formatRm(amountSen);
  div.append(span, strong);
  return div;
}

function render() {
  const t = messages[currentLang()];
  const isRpgt = state.mode === 'rpgt';
  const byDates = state.holdingMode === 'dates';
  const evalRes = evaluateStrict(candidateInputForActiveMode());
  lastEvalOk = evalRes.ok;
  if (evalRes.ok) {
    state = evalRes.config;
  }

  // Cross-year reviewDue warning check (R130)
  const reviewDueExceeded = isLawReviewDue(new Date());
  const warnBox = el('lawReviewWarn');
  warnBox.hidden = !reviewDueExceeded;
  if (reviewDueExceeded) {
    el('lawReviewWarnText').textContent = t.lawReviewWarn.replaceAll('{due}', LAW_META.reviewDue);
  }

  // Mode toggle
  el('modeStamp').setAttribute('aria-pressed', String(!isRpgt));
  el('modeRpgt').setAttribute('aria-pressed', String(isRpgt));
  el('stampPresets').hidden = isRpgt;
  el('rpgtPresets').hidden = !isRpgt;
  el('stampFields').hidden = isRpgt;
  el('rpgtFields').hidden = !isRpgt;

  // Stamp controls visibility & state
  for (const btn of document.querySelectorAll('[data-buyer]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.buyer === state.buyerType));
  }
  for (const btn of document.querySelectorAll('[data-regime]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.regime === state.regime));
  }
  el('regimeRow').hidden = state.buyerType !== 'foreigner';
  el('firstHomeWrap').hidden = state.buyerType !== 'citizen';
  el('loanRow').hidden = !state.includeLoan;

  // RPGT controls visibility & state
  for (const btn of document.querySelectorAll('[data-seller]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.seller === state.sellerType));
  }
  el('holdModeTier').setAttribute('aria-pressed', String(!byDates));
  el('holdModeDates').setAttribute('aria-pressed', String(byDates));
  el('tierBtns').hidden = byDates;
  el('dateInputs').hidden = !byDates;
  el('lifetimeWrap').hidden = state.sellerType !== 'citizen_pr';

  // Field-level strict validation alerts (calculator-kit retraction, MY-STAMP-RPGT-P2-001)
  const fe = evalRes.fieldErrors || {};
  setFieldAlert('propPrice', 'propPriceErr', !isRpgt && Boolean(fe.priceRm), t.errMoneyRange);
  setFieldAlert('loanAmount', 'loanAmountErr', !isRpgt && state.includeLoan && Boolean(fe.loanAmountRm), t.errMoneyRange);
  setFieldAlert('dispPrice', 'dispPriceErr', isRpgt && Boolean(fe.disposalPriceRm), t.errMoneyRange);
  setFieldAlert('acqPrice', 'acqPriceErr', isRpgt && Boolean(fe.acquisitionPriceRm), t.errMoneyRange);
  setFieldAlert('expAmount', 'expAmountErr', isRpgt && Boolean(fe.expensesRm), t.errMoneyRange);

  const dateInvalid = isRpgt && byDates && Boolean(fe.acqDate || fe.dispDate);
  const acqDateEl = el('acqDate');
  const dispDateEl = el('dispDate');
  if (acqDateEl) acqDateEl.toggleAttribute('aria-invalid', dateInvalid && Boolean(fe.acqDate));
  if (dispDateEl) dispDateEl.toggleAttribute('aria-invalid', dateInvalid && Boolean(fe.dispDate || !fe.acqDate));

  const dateSummaryEl = el('dateSummary');
  if (isRpgt && byDates) {
    const di = computeHoldingFromDates(rawFields.acqDate, rawFields.dispDate);
    dateSummaryEl.hidden = false;
    if (!di.valid) {
      dateSummaryEl.classList.add('is-error');
      dateSummaryEl.setAttribute('role', 'alert');
      dateSummaryEl.textContent = di.invalidOrder ? t.dateOrderError : t.errDateInvalid;
    } else {
      dateSummaryEl.classList.remove('is-error');
      dateSummaryEl.removeAttribute('role');
      dateSummaryEl.textContent = t.dateSummary
        .replaceAll('{years}', String(di.fullYears))
        .replaceAll('{days}', String(di.totalDays))
        .replaceAll('{tier}', tierLabel(di.tier, t));
    }
  } else {
    dateSummaryEl.hidden = true;
    dateSummaryEl.removeAttribute('role');
  }

  const bdBody = el('bdBody');
  const compareGrid = el('compareGrid');
  bdBody.replaceChildren();
  compareGrid.replaceChildren();

  const statusPill = el('statusPill');
  const mobilePill = el('mobileStatusPill');

  if (!evalRes.ok) {
    el('firstHomeHint').hidden = true;
    el('heroLabel').textContent = isRpgt ? t.heroRpgtLabel : t.heroStampLabel;
    el('heroOutput').textContent = '—';
    el('mobileHeroOutput').textContent = '—';
    statusPill.textContent = t.errInvalidInput;
    statusPill.classList.add('is-warn');
    mobilePill.textContent = t.errInvalidInput;
    el('heroSub').textContent = t.errHeroSub;
    el('bdHeading').textContent = isRpgt ? t.bdHeadingRpgt : t.bdHeadingStamp;
    el('compareHeading').textContent = isRpgt ? t.compareTitleRpgt : t.compareTitleStamp;
    syncResultActions(false);
    return false;
  }

  syncResultActions(true);
  for (const btn of document.querySelectorAll('[data-tier]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.tier === evalRes.rpgt.activeTier));
  }

  if (!isRpgt) {
    const s = evalRes.stamp;
    el('firstHomeHint').hidden = !s.firstHomeOverCap;
    el('heroLabel').textContent = t.heroStampLabel;
    el('heroOutput').textContent = formatRm(s.totalDutySen);
    el('mobileHeroOutput').textContent = formatRm(s.totalDutySen);

    let pillText = t.pillStandardMot;
    let isWarn = false;
    if (s.effectiveRule === 'first_home_exempt') pillText = t.pillFirstHome;
    else if (s.effectiveRule === 'over_500k_cap') { pillText = t.pillOver500k; isWarn = true; }
    else if (s.effectiveRule === 'foreign_8') { pillText = t.pillForeign8; isWarn = true; }
    else if (s.effectiveRule === 'foreign_4') { pillText = t.pillForeign4; isWarn = true; }

    statusPill.textContent = pillText;
    statusPill.classList.toggle('is-warn', isWarn);
    mobilePill.textContent = pillText;

    el('heroSub').textContent = s.isFirstHomeEligible
      ? t.heroSubExempt.replaceAll('{saved}', formatRm(s.exemptionSavedSen))
      : t.heroSubStamp
          .replaceAll('{rate}', formatPct(s.effectiveRatePct))
          .replaceAll('{mot}', formatRm(s.motDutySen))
          .replaceAll('{loan}', formatRm(s.loanDutySen));

    el('bdHeading').textContent = t.bdHeadingStamp;
    if (s.buyerType === 'foreigner') {
      bdBody.append(renderBreakdownRow(
        t.bdForeignMot,
        `${s.foreignRatePct}% × ${formatRm(s.priceSen)}`,
        formatRm(s.foreignMotSen)
      ));
    } else {
      const tierNames = [t.bdTier1, t.bdTier2, t.bdTier3, t.bdTier4];
      s.tiers.forEach((tier, idx) => {
        if (tier.portionSen > 0 || idx === 0) {
          bdBody.append(renderBreakdownRow(
            tierNames[idx],
            `${tier.ratePct}% × ${formatRm(tier.portionSen)}`,
            formatRm(tier.dutySen)
          ));
        }
      });
      if (s.isFirstHomeEligible) {
        bdBody.append(renderBreakdownRow(
          t.bdFirstHomeWaiver,
          '≤ RM500k · 100%',
          '−' + formatRm(s.standardMotSen),
          'is-exempt'
        ));
      }
    }

    if (s.includeLoan) {
      bdBody.append(renderBreakdownRow(
        t.bdLoanDuty,
        `0.5% × ${formatRm(s.loanSen)}`,
        formatRm(s.baseLoanDutySen)
      ));
      if (s.isFirstHomeEligible && s.baseLoanDutySen > 0) {
        bdBody.append(renderBreakdownRow(
          t.bdLoanWaiver,
          '≤ RM500k · 100%',
          '−' + formatRm(s.baseLoanDutySen),
          'is-exempt'
        ));
      }
    }

    bdBody.append(renderBreakdownRow(
      t.bdTotalStamp,
      formatPct(s.effectiveRatePct),
      formatRm(s.totalDutySen),
      'is-total'
    ));

    el('compareHeading').textContent = t.compareTitleStamp;
    if (s.priceSen <= FIRST_HOME_CAP_SEN) {
      compareGrid.append(
        renderCompareCell(t.cmpCitizen1st, s.comparison.citizenFirstHomeSen, s.isFirstHomeEligible),
        renderCompareCell(t.cmpCitizen, s.comparison.citizenStandardSen, s.buyerType !== 'foreigner' && !s.isFirstHomeEligible),
        renderCompareCell(t.cmpForeigner, s.comparison.foreignerSen, s.buyerType === 'foreigner')
      );
    } else {
      compareGrid.append(
        renderCompareCell(t.cmpCitizen, s.comparison.citizenStandardSen, s.buyerType === 'citizen'),
        renderCompareCell(t.cmpPr, s.comparison.prSen, s.buyerType === 'pr'),
        renderCompareCell(t.cmpForeigner, s.comparison.foreignerSen, s.buyerType === 'foreigner')
      );
    }
  } else {
    const r = evalRes.rpgt;
    el('heroLabel').textContent = t.heroRpgtLabel;
    el('heroOutput').textContent = formatRm(r.rpgtPayableSen);
    el('mobileHeroOutput').textContent = formatRm(r.rpgtPayableSen);

    const activeTierName = tierLabel(r.activeTier, t);
    let pillText = r.ratePct === 0
      ? t.pillRpgtZero.replaceAll('{tier}', activeTierName)
      : t.pillRpgtRate.replaceAll('{rate}', String(r.ratePct)).replaceAll('{tier}', activeTierName);
    if (r.isLifetimeApplied) pillText = t.pillRpgtLifetime;

    statusPill.textContent = pillText;
    statusPill.classList.toggle('is-warn', r.ratePct >= 20 && !r.isLifetimeApplied && r.isGain);
    mobilePill.textContent = pillText;

    el('heroSub').textContent = r.isGain
      ? t.heroSubRpgt
          .replaceAll('{rate}', formatPct(r.effectiveOnGainPct))
          .replaceAll('{proceeds}', formatRm(r.netProceedsSen))
      : t.heroSubRpgtLoss;

    el('bdHeading').textContent = t.bdHeadingRpgt;
    bdBody.append(
      renderBreakdownRow(t.bdDispPrice, 'SPA', formatRm(r.disposalSen)),
      renderBreakdownRow(t.bdAcqPrice, 'SPA', '−' + formatRm(r.acquisitionSen)),
      renderBreakdownRow(t.bdAllowExp, 'Receipts', '−' + formatRm(r.expensesSen)),
      renderBreakdownRow(t.bdGrossGain, 'Net profit', formatRm(r.grossGainSen, true))
    );

    if (r.isGain) {
      if (r.schedule4ExemptionSen > 0) {
        bdBody.append(renderBreakdownRow(
          t.bdSch4,
          'Sch. 4',
          '−' + formatRm(r.schedule4ExemptionSen),
          'is-exempt'
        ));
      }
      if (r.isLifetimeApplied) {
        bdBody.append(renderBreakdownRow(
          t.bdLifetimeWaiver,
          '100%',
          '−' + formatRm(r.afterSch4Sen),
          'is-exempt'
        ));
      }
      bdBody.append(renderBreakdownRow(
        t.bdNetGain,
        `${r.ratePct}%`,
        formatRm(r.netChargeableGainSen)
      ));
    }

    bdBody.append(
      renderBreakdownRow(t.bdRpgtTax, `${r.ratePct}%`, formatRm(r.rpgtPayableSen), 'is-total'),
      renderBreakdownRow(t.bdNetProceeds, 'Net', formatRm(r.netProceedsSen))
    );

    el('compareHeading').textContent = t.compareTitleRpgt;
    compareGrid.append(
      renderCompareCell(t.cmpCitizenPr, r.comparison.citizenPrSen, r.sellerType === 'citizen_pr'),
      renderCompareCell(t.cmpCompanyMy, r.comparison.companyMySen, r.sellerType === 'company_my'),
      renderCompareCell(t.cmpForeigner, r.comparison.foreignerSen, r.sellerType === 'foreigner')
    );
  }
  return true;
}

function buildTextSummary() {
  if (!lastEvalOk) return '';
  const t = messages[currentLang()];
  const evalRes = evaluateCalculation(state);
  if (state.mode === 'stamp') {
    const s = evalRes.stamp;
    return [
      `${t.appTitle} (${LAW_META.taxYear})`,
      `${t.propPriceLabel}: ${formatRm(s.priceSen)}`,
      `${t.bdTotalStamp}: ${formatRm(s.totalDutySen)} (${formatPct(s.effectiveRatePct)})`,
      `MOT: ${formatRm(s.motDutySen)} · Loan: ${formatRm(s.loanDutySen)}`,
      t.disclaimerShort
    ].join('\n');
  }
  const r = evalRes.rpgt;
  return [
    `${t.appTitle} · RPGT (${LAW_META.taxYear})`,
    `${t.bdDispPrice}: ${formatRm(r.disposalSen)} | ${t.bdGrossGain}: ${formatRm(r.grossGainSen)}`,
    `${t.bdRpgtTax} (${r.ratePct}%): ${formatRm(r.rpgtPayableSen)}`,
    `${t.bdNetProceeds}: ${formatRm(r.netProceedsSen)}`,
    t.disclaimerShort
  ].join('\n');
}

async function copyTextWithFallback(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'my-stamp-rpgt', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

function updateState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  if (render()) saveState();
}

function applyPreset(patch) {
  state = normalizeConfig({ ...state, ...patch });
  syncInputsFromState();
  if (render()) saveState();
}

// Event bindings
language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

el('tabInputs').onclick = () => setMobileTab('inputs');
el('tabResults').onclick = () => setMobileTab('results');

el('modeStamp').onclick = () => updateState({ mode: 'stamp' });
el('modeRpgt').onclick = () => updateState({ mode: 'rpgt' });

for (const btn of document.querySelectorAll('[data-preset-stamp]')) {
  btn.onclick = () => {
    const kind = btn.dataset.presetStamp;
    loanAutoLinked = true;
    if (kind === 'first_home') {
      applyPreset({ mode: 'stamp', priceRm: 450000, buyerType: 'citizen', firstHome: true, includeLoan: true, loanAmountRm: 405000 });
    } else if (kind === 'upgrade') {
      applyPreset({ mode: 'stamp', priceRm: 650000, buyerType: 'citizen', firstHome: false, includeLoan: true, loanAmountRm: 585000 });
    } else {
      applyPreset({ mode: 'stamp', priceRm: 1200000, buyerType: 'foreigner', regime: '2026', firstHome: false, includeLoan: true, loanAmountRm: 960000 });
    }
  };
}

for (const btn of document.querySelectorAll('[data-preset-rpgt]')) {
  btn.onclick = () => {
    const kind = btn.dataset.presetRpgt;
    if (kind === 'y2') {
      applyPreset({ mode: 'rpgt', disposalPriceRm: 780000, acquisitionPriceRm: 620000, expensesRm: 30000, sellerType: 'citizen_pr', holdingMode: 'tier', holdingTier: 'y1_3', lifetimeExemption: false });
    } else if (kind === 'y4') {
      applyPreset({ mode: 'rpgt', disposalPriceRm: 850000, acquisitionPriceRm: 600000, expensesRm: 35000, sellerType: 'citizen_pr', holdingMode: 'tier', holdingTier: 'y4', lifetimeExemption: false });
    } else {
      applyPreset({ mode: 'rpgt', disposalPriceRm: 950000, acquisitionPriceRm: 550000, expensesRm: 40000, sellerType: 'citizen_pr', holdingMode: 'tier', holdingTier: 'y6_plus', lifetimeExemption: false });
    }
  };
}

el('propPrice').oninput = () => {
  rawFields.priceRm = readInputRaw(el('propPrice'));
  const check = evaluateStrict(candidateInputForActiveMode());
  if (!check.fieldErrors.priceRm) {
    const parsedPriceRm = Number(rawFields.priceRm.replaceAll(',', ''));
    if (Number.isFinite(parsedPriceRm) && loanAutoLinked) {
      const loanAmountRm = Math.round(parsedPriceRm * 0.9);
      rawFields.loanAmountRm = String(loanAmountRm);
      el('loanAmount').value = loanAmountRm;
    }
  }
  if (render()) saveState();
};

el('loanAmount').oninput = () => {
  loanAutoLinked = false;
  rawFields.loanAmountRm = readInputRaw(el('loanAmount'));
  if (render()) saveState();
};

el('loanLtv90').onclick = () => {
  const priceCheck = evaluateStrict({ ...candidateInputForActiveMode(), loanAmountRm: String(state.loanAmountRm) });
  if (priceCheck.fieldErrors && priceCheck.fieldErrors.priceRm) return;
  loanAutoLinked = true;
  const loanAmountRm = Math.round(priceCheck.config.priceRm * 0.9);
  rawFields.loanAmountRm = String(loanAmountRm);
  el('loanAmount').value = loanAmountRm;
  el('loanToggle').checked = true;
  updateState({ includeLoan: true, loanAmountRm });
};

for (const btn of document.querySelectorAll('[data-buyer]')) {
  btn.onclick = () => updateState({ buyerType: btn.dataset.buyer });
}
for (const btn of document.querySelectorAll('[data-regime]')) {
  btn.onclick = () => updateState({ regime: btn.dataset.regime });
}

el('firstHomeToggle').onchange = () => updateState({ firstHome: el('firstHomeToggle').checked });
el('loanToggle').onchange = () => updateState({ includeLoan: el('loanToggle').checked });

el('dispPrice').oninput = () => {
  rawFields.disposalPriceRm = readInputRaw(el('dispPrice'));
  if (render()) saveState();
};
el('acqPrice').oninput = () => {
  rawFields.acquisitionPriceRm = readInputRaw(el('acqPrice'));
  if (render()) saveState();
};
el('expAmount').oninput = () => {
  rawFields.expensesRm = readInputRaw(el('expAmount'));
  if (render()) saveState();
};

for (const btn of document.querySelectorAll('[data-seller]')) {
  btn.onclick = () => updateState({ sellerType: btn.dataset.seller });
}

el('holdModeTier').onclick = () => updateState({ holdingMode: 'tier' });
el('holdModeDates').onclick = () => updateState({ holdingMode: 'dates' });

for (const btn of document.querySelectorAll('[data-tier]')) {
  btn.onclick = () => updateState({ holdingMode: 'tier', holdingTier: btn.dataset.tier });
}

el('acqDate').onchange = () => {
  rawFields.acqDate = el('acqDate').value;
  updateState({ holdingMode: 'dates' });
};
el('dispDate').onchange = () => {
  rawFields.dispDate = el('dispDate').value;
  updateState({ holdingMode: 'dates' });
};
el('lifetimeToggle').onchange = () => updateState({ lifetimeExemption: el('lifetimeToggle').checked });

el('resetBtn').onclick = () => {
  const t = messages[currentLang()];
  lastUndoSnapshot = { ...state };
  loanAutoLinked = true;
  state = normalizeConfig(DEFAULT_STATE);
  saveState();
  syncInputsFromState();
  render();
  showToast(t.resetDone, { canUndo: true, durationMs: 3800 });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  lastUndoSnapshot = null;
  saveState();
  syncInputsFromState();
  render();
  toast.classList.remove('show');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

el('shareBtn').onclick = async () => {
  if (!lastEvalOk) return;
  const t = messages[currentLang()];
  const frag = encodeFragment(state);
  const baseUrl = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const shareUrl = baseUrl ? baseUrl + frag : '';
  const summaryLine = buildTextSummary().split('\n').slice(0, 3).join(' · ');
  const copyPayload = shareUrl ? `${summaryLine}\n${shareUrl}` : buildTextSummary();

  if (typeof navigator.share === 'function' && shareUrl) {
    try {
      await navigator.share({ title: document.title, text: summaryLine, url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyTextWithFallback(copyPayload, t.shareCopied, t.shareFailed);
};

el('copySummaryBtn').onclick = () => {
  if (!lastEvalOk) return;
  const t = messages[currentLang()];
  copyTextWithFallback(buildTextSummary(), t.summaryCopied, t.copyFailed);
};

el('printBtn').onclick = () => {
  if (!lastEvalOk) return;
  window.print();
};

setMobileTab(activeMobileTab);
syncInputsFromState();
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
