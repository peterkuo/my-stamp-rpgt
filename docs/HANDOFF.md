# my-stamp-rpgt 接手紀錄

## 產品歸類與發布狀態

- **產品名稱**：MY Stamp Duty & RPGT（中文：馬來西亞買房印花稅與 RPGT）
- **地區分類**：**(A) 類硬法規地區限定**，`data-region="MY"`（Malaysia — Stamp Act 1949 & RPGT Act 1976）
- **目前版本**：`v002 · Beta`（已完成 A 軌 `calculator-kit` 同位取代與 `MY-STAMP-RPGT-P2-001` 根治，待推播 `origin/main` 並透過 `publish-app.mjs my-stamp-rpgt --sync --queue` 同步）
- **語系範圍**：`APP_LANGS = ['ms', 'en']`（馬來文＋英文雙語，其他首選語系回退 `en`；`#language` 收折於「？」頂端；摘除 `Beta` 轉正前須補齊 18 語 UI）

## A 軌 `calculator-kit` 同位取代驗收（2027-01-01 · v002）

- **架構換代**：保留既有 `my-stamp-rpgt` 身分、URL、Manifest 與 `my-stamp-rpgt.state.v1` / `my-stamp-rpgt.language` 儲存鍵；編譯產出單倉自給自足 `calc-kit.js`（Engine `1.1.0` / UI `1.2.0`）、`calc-descriptor.js`、`tools/calculator-kit/*`（含鎖檔）、`tools/oracles/index.json`（14 組獨立 Oracle）、`tools/batch-profile.json`、`tools/batch-probes.mjs`；`calc.js` 轉型薄適配器並保留全數相容匯出與 `LAW_META`（`reviewDue: '2027-01-01'` 原封未順延）。
- **法規與規則集**：`ruleSets` 拆分為半開區間 `my-stamp-rpgt-2025`（`[2025-01-01, 2026-01-01)`，外國人住宅統一 `4%`）與 `my-stamp-rpgt-2026`（`[2026-01-01, 2027-01-01)`，Budget 2026 外國人住宅統一 `8%`），`2027-01-01` 拒絕靜默沿用舊表。
- **Parity Matrix（零功能閹割）**：14 項既有功能全數 `preserved` / `improved` / `corrected`（含 MOT 1%–4%、首購 ≤RM500k、外國人 8% vs 4%、0.5% 貸款印花稅＋90% LTV、RPGT Sch.4/Sch.5、UTC 閏日持有期計算、終身自住免稅、身分／賣方對比格、`#s=` 分享、A4 列印、`ms`/`en` 雙語、SW 隔離與離線單檔）。
- **Defect 根治**：
  - **`MY-STAMP-RPGT-P2-001`**（`corrected`）：移除原 `app.js` 臨時捕獲修補，改由 `calculator-kit` `evaluateStrict` 全面攔截負值／空值／超小數／超上限／日期倒置；實測 `500001 → -1 → 500000` 時 `-1` 維持 `loanAmount=450001` 不覆寫為 `0`，`#heroOutput` 撤回為 `—`、`#bdBody` 歸零、動作鈕禁用、雙語警示出現，恢復後自動重算。
  - **R202 列印 `[hidden]` 守衛**（`improved`）：`style.css` 移除 `@media screen` 包裹改為全域 `[hidden] { display: none !important; }`，消除 `stability-lint` 唯一警告；實測 print 媒體下隱藏欄位與錯誤訊息均為 `display: none`。
  - **`.toast-undo` 熱區**（`improved`）：升至 `44×44px`。
- **全套驗收證據**：
  - **三方對拍（舊 `calc.js` × `calculator-kit` × 獨立 Oracle）**：`1,600 / 1,600` 完全一致、`14 / 14` Oracle 驗證通過、`4,800` 項守恆／變形不變量全綠、`0` 退步、`0` 未決差異；`10 / 10` 故意破壞突變測試全數攔截。
  - **`node --test tools/verify.mjs`**：`26 / 26` 全綠（含 14 Oracle、鎖檔一致、1,000 組性質不變量、`state.v1` 保存與回退演練、R202）。
  - **`verify-calc-app.mjs my-stamp-rpgt --require-law-spec --smoke`**：全綠（R0 `R0-VERIFIED`、R230 `6/6`、`stability-lint --strict` `0 error / 0 warn / 3 info`、`stability-smoke` `8/8 gates`）。
  - **雙端無頭 Edge CDP 實測與截圖自評**：評審團 2.1 自評 **95 / 100（Pass，0 P0 / 0 P1）**；桌機 `1280×800` MOT/RPGT `shRatio=1.00–1.09`、`headerH=46px`；手機 `390×844` 輸入／結果分頁 `shRatio=1.00 / 1.21`、`headerH=46px`；舊版 `my-stamp-rpgt.state.v1` 重整無損讀回（`RM 21,600.00`）；`file://offline.html` 獨立載入正確（`RM 16,425.00`）；暫存截圖置於對話 scratch 目錄未污染本倉。
  - **已處理**：`2026-12-29` 之 `v002` 未提交候選（臨時 `propPrice` 攔截補丁）已由本次 `calculator-kit` 正式換代取代並整合。

## 獨立評審團 2.1 與硬防線驗收（2026-12-27）

- **評審團 2.1 最終分數**：**94 / 100（Pass，零 P0 / 零 P1）**
  - 第一輪（88/100）：抓出 Hero 副標 `{rate}%` 與 `formatPct()` 重複顯示 `%%` 之 P1，以及桌機 `.right-col` 內層捲軸、手機結果分頁重複 `#mobileLiveBar`、RPGT `.mini-btn` 34px、馬來文 `Kecuali` 用詞、`#toast` 頂部錨定、範本 `README.md` 未替換等 P2。
  - 第二輪（94/100）：實看 4 張更新截圖與原始碼，確認全部 P1/P2 已修繕，7 項底線燈號（R105 / R110 / R099 / R053 / R127 / R130 / R170）全數 Pass。
- **硬防線腳本**：
  - `node --test tools/verify.mjs`：21/21 全綠（含 `LAW_META`、`reviewDue` UTC 判斷、MOT 1%–4%/首購 ≤RM500k/外國人 8% vs 4% 整數 sen 精算、RPGT 30%/20%/15%/0% 與 Schedule 4/`Date.UTC()` 邊界測試、18 語 `directory-names.json`、離線單檔白名單、SW 一致性、零孤兒控件）。
  - `node ..\webapp-kit\tools\stability-lint.mjs my-stamp-rpgt --strict`：0 error / 0 warn。
  - `node ..\webapp-kit\tools\stability-smoke.mjs my-stamp-rpgt`：8/8 gates 全綠。
- **雙端無頭實測（隔離 Context，已清理暫存截圖）**：
  - 桌機 `1280×800`：MOT 模式 `shRatio=1.00`（800/800）、RPGT 模式 `shRatio=1.09`（874/800），`headerH=46px`，無水平溢位。
  - 手機 `390×844`：輸入分頁 `shRatio=1.00`（844/844）、結果分頁 `shRatio=1.21`（1021/844），`headerH=46px`（≤ 56px），無水平溢位。

## 公開清單 18 語系一句話簡介草稿（R040）

- `en`: Calculate Malaysia MOT property stamp duty (1%–4%, first-time buyer ≤RM500k exemption, 8% foreign rate) and RPGT/CKHT (30%/20%/15%/0%) offline. (Malaysia only)
- `zh-TW`: 離線試算馬來西亞買房 MOT 印花稅（1%–4%、首購 ≤RM500k 免稅、外國人 8%）與賣房盈利稅 RPGT（30%/20%/15%/0%）。（僅適用馬來西亞）
- `zh-CN`: 离线试算马来西亚购房 MOT 印花税（1%–4%、首购 ≤RM500k 免税、外国人 8%）与房产盈利税 RPGT（30%/20%/15%/0%）。（仅适用马来西亚）
- `ja`: マレーシアの不動産印紙税（MOT 1%–4%・初回購入≤RM500k免税・外国人8%）と不動産譲渡益税 RPGT（30%/20%/15%/0%）をオフライン計算。（マレーシア限定）
- `ko`: 말레이시아 부동산 인지세(MOT 1%–4%, 생애최초 ≤RM500k 면제, 외국인 8%)와 양도소득세 RPGT(30%/20%/15%/0%) 오프라인 계산기. (말레이시아 전용)
- `es`: Calcula sin conexión el impuesto de timbre MOT (1%–4%, exención ≤RM500k, 8% extranjeros) y el RPGT (30%/20%/15%/0%) en Malasia. (Solo Malasia)
- `pt`: Calcule offline o imposto de selo MOT (1%–4%, isenção ≤RM500k, 8% estrangeiros) e o RPGT (30%/20%/15%/0%) na Malásia. (Apenas Malásia)
- `fr`: Calculez hors ligne les droits de timbre MOT (1%–4%, exonération ≤RM500k, 8% étrangers) et la RPGT (30%/20%/15%/0%) en Malaisie. (Malaisie uniquement)
- `de`: Berechnet offline Malaysias Immobilien-Stempelsteuer MOT (1%–4%, Ersterwerb ≤RM500k frei, 8% Ausländer) und RPGT (30%/20%/15%/0%). (Nur Malaysia)
- `it`: Calcola offline l'imposta di bollo MOT (1%–4%, esenzione ≤RM500k, 8% stranieri) e l'RPGT (30%/20%/15%/0%) in Malesia. (Solo Malesia)
- `ru`: Офлайн-расчёт гербового сбора MOT (1%–4%, льгота ≤RM500k, 8% иностранцам) и налога RPGT (30%/20%/15%/0%) в Малайзии. (Только Малайзия)
- `tr`: Malezya emlak damga vergisi MOT (%1–%4, ilk ev ≤RM500k muafiyeti, %8 yabancı) ve RPGT (%30/%20/%15/%0) çevrimdışı hesaplayıcı. (Yalnızca Malezya)
- `ar`: احسب رسوم الدمغة العقارية MOT (1%–4%، إعفاء المشتري الأول ≤500 ألف رينغيت، 8% للأجانب) وضريبة RPGT في ماليزيا دون إنترنت. (ماليزيا فقط)
- `hi`: मलेशिया प्रॉपर्टी MOT स्टैम्प ड्यूटी (1%–4%, पहला घर ≤RM500k छूट, विदेशी 8%) और RPGT (30%/20%/15%/0%) ऑफ़लाइन गणना। (केवल मलेशिया)
- `bn`: মালয়েশিয়ার সম্পত্তি MOT স্ট্যাম্প ডিউটি (১%–৪%, প্রথম বাড়ি ≤RM500k ছাড়, বিদেশি ৮%) এবং RPGT (৩০%/২০%/১৫%/০%) অফলাইনে হিসাব করুন। (শুধুমাত্র মালয়েশিয়া)
- `id`: Hitung bea meterai properti Malaysia MOT (1%–4%, bebas ≤RM500k rumah pertama, 8% asing) dan RPGT (30%/20%/15%/0%) secara luring. (Khusus Malaysia)
- `vi`: Tính ngoại tuyến thuế trước bạ bất động sản MOT (1%–4%, miễn nhà đầu ≤RM500k, 8% người nước ngoài) và thuế RPGT (30%/20%/15%/0%) tại Malaysia. (Chỉ áp dụng Malaysia)
- `th`: คำนวณอากรแสตมป์อสังหาฯ มาเลเซีย MOT (1%–4%, ยกเว้นบ้านหลังแรก ≤RM500k, ต่างชาติ 8%) และภาษี RPGT (30%/20%/15%/0%) แบบออฟไลน์ (เฉพาะมาเลเซีย)

## 歷史版本與後續事項

- 首版 `v001 · Beta`，`history/index.json` 為空清單（`[]`），`tools/blocked-versions.json` 為空（`[]`）。
- 預覽指令：`node tools/prepare-preview.mjs` → `node tools/preview.mjs`。
- 待辦：由 **GH 發布員** 統一建倉 `my-stamp-rpgt`、推送 `main`、啟用 GitHub Pages，並投遞至 `directory-queue` / `webApps`（含 `data-region="MY"` 與 18 語簡介）。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T12:50:00.033Z
- **GitHub 儲存庫**：https://github.com/peterkuo/my-stamp-rpgt（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/my-stamp-rpgt/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs my-stamp-rpgt --sync --queue` 投遞至 `webApps` 待合批收錄。
- **v002 升級**：2027-01-01 完成 A 軌 `calculator-kit` 同位取代與 `MY-STAMP-RPGT-P2-001` 根治，全綠通過後提交推送並投遞佇列同步。
