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
let lastUndoSnapshot = null;
let toastTimer = 0;
let activeMobileTab = 'inputs';
let loanAutoLinked = true;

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
    return normalizeConfig({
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
    return normalizeConfig(parsed);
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
  const evalRes = evaluateCalculation(state);
  state = evalRes.config;

  // Cross-year reviewDue warning check (R130)
  const reviewDueExceeded = isLawReviewDue(new Date());
  const warnBox = el('lawReviewWarn');
  warnBox.hidden = !reviewDueExceeded;
  if (reviewDueExceeded) {
    el('lawReviewWarnText').textContent = t.lawReviewWarn.replaceAll('{due}', LAW_META.reviewDue);
  }

  // Mode toggle
  const isRpgt = state.mode === 'rpgt';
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
  const byDates = state.holdingMode === 'dates';
  el('holdModeTier').setAttribute('aria-pressed', String(!byDates));
  el('holdModeDates').setAttribute('aria-pressed', String(byDates));
  el('tierBtns').hidden = byDates;
  el('dateInputs').hidden = !byDates;
  el('lifetimeWrap').hidden = state.sellerType !== 'citizen_pr';

  for (const btn of document.querySelectorAll('[data-tier]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.tier === evalRes.rpgt.activeTier));
  }

  const dateSummaryEl = el('dateSummary');
  if (isRpgt && byDates) {
    const di = evalRes.rpgt.dateInfo;
    dateSummaryEl.hidden = false;
    if (di.invalidOrder) {
      dateSummaryEl.classList.add('is-error');
      dateSummaryEl.textContent = t.dateOrderError;
    } else {
      dateSummaryEl.classList.remove('is-error');
      dateSummaryEl.textContent = t.dateSummary
        .replaceAll('{years}', String(di.fullYears))
        .replaceAll('{days}', String(di.totalDays))
        .replaceAll('{tier}', tierLabel(di.tier, t));
    }
  } else {
    dateSummaryEl.hidden = true;
  }

  const bdBody = el('bdBody');
  const compareGrid = el('compareGrid');
  bdBody.replaceChildren();
  compareGrid.replaceChildren();

  const statusPill = el('statusPill');
  const mobilePill = el('mobileStatusPill');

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
}

function buildTextSummary() {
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
  saveState();
  render();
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
      updateState({ mode: 'stamp', priceRm: 450000, buyerType: 'citizen', firstHome: true, includeLoan: true, loanAmountRm: 405000 });
    } else if (kind === 'upgrade') {
      updateState({ mode: 'stamp', priceRm: 650000, buyerType: 'citizen', firstHome: false, includeLoan: true, loanAmountRm: 585000 });
    } else {
      updateState({ mode: 'stamp', priceRm: 1200000, buyerType: 'foreigner', regime: '2026', firstHome: false, includeLoan: true, loanAmountRm: 960000 });
    }
    syncInputsFromState();
  };
}

for (const btn of document.querySelectorAll('[data-preset-rpgt]')) {
  btn.onclick = () => {
    const kind = btn.dataset.presetRpgt;
    if (kind === 'y2') {
      updateState({ mode: 'rpgt', disposalPriceRm: 780000, acquisitionPriceRm: 620000, expensesRm: 30000, sellerType: 'citizen_pr', holdingMode: 'tier', holdingTier: 'y1_3', lifetimeExemption: false });
    } else if (kind === 'y4') {
      updateState({ mode: 'rpgt', disposalPriceRm: 850000, acquisitionPriceRm: 600000, expensesRm: 35000, sellerType: 'citizen_pr', holdingMode: 'tier', holdingTier: 'y4', lifetimeExemption: false });
    } else {
      updateState({ mode: 'rpgt', disposalPriceRm: 950000, acquisitionPriceRm: 550000, expensesRm: 40000, sellerType: 'citizen_pr', holdingMode: 'tier', holdingTier: 'y6_plus', lifetimeExemption: false });
    }
    syncInputsFromState();
  };
}

el('propPrice').oninput = () => {
  const priceRm = clampRm(el('propPrice').value, 0);
  const patch = { priceRm };
  if (loanAutoLinked) {
    const loanAmountRm = Math.round(priceRm * 0.9);
    patch.loanAmountRm = loanAmountRm;
    el('loanAmount').value = loanAmountRm;
  }
  updateState(patch);
};

el('loanAmount').oninput = () => {
  loanAutoLinked = false;
  updateState({ loanAmountRm: el('loanAmount').value });
};

el('loanLtv90').onclick = () => {
  loanAutoLinked = true;
  const loanAmountRm = Math.round(state.priceRm * 0.9);
  el('loanAmount').value = loanAmountRm;
  updateState({ includeLoan: true, loanAmountRm });
  el('loanToggle').checked = true;
};

for (const btn of document.querySelectorAll('[data-buyer]')) {
  btn.onclick = () => updateState({ buyerType: btn.dataset.buyer });
}
for (const btn of document.querySelectorAll('[data-regime]')) {
  btn.onclick = () => updateState({ regime: btn.dataset.regime });
}

el('firstHomeToggle').onchange = () => updateState({ firstHome: el('firstHomeToggle').checked });
el('loanToggle').onchange = () => updateState({ includeLoan: el('loanToggle').checked });

el('dispPrice').oninput = () => updateState({ disposalPriceRm: el('dispPrice').value });
el('acqPrice').oninput = () => updateState({ acquisitionPriceRm: el('acqPrice').value });
el('expAmount').oninput = () => updateState({ expensesRm: el('expAmount').value });

for (const btn of document.querySelectorAll('[data-seller]')) {
  btn.onclick = () => updateState({ sellerType: btn.dataset.seller });
}

el('holdModeTier').onclick = () => updateState({ holdingMode: 'tier' });
el('holdModeDates').onclick = () => updateState({ holdingMode: 'dates' });

for (const btn of document.querySelectorAll('[data-tier]')) {
  btn.onclick = () => updateState({ holdingMode: 'tier', holdingTier: btn.dataset.tier });
}

el('acqDate').onchange = () => updateState({ holdingMode: 'dates', acqDate: el('acqDate').value });
el('dispDate').onchange = () => updateState({ holdingMode: 'dates', dispDate: el('dispDate').value });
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
  const t = messages[currentLang()];
  copyTextWithFallback(buildTextSummary(), t.summaryCopied, t.copyFailed);
};

el('printBtn').onclick = () => window.print();

setMobileTab(activeMobileTab);
syncInputsFromState();
translate();
