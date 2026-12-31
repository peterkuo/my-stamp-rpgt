'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "my-stamp-rpgt",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "MY",
    "jurisdiction": "MY-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "LHDN (HASiL) & Ministry of Finance Malaysia — Stamp Act 1949 / RPGT Act 1976",
    "officialUrl": "https://www.hasil.gov.my/en/stamp-duty/",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Kuala_Lumpur",
    "sources": [
      "Stamp Act 1949 First Schedule Item 32(a) & Budget 2026 8% Foreign Residential Flat Rate (effective 2026-01-01)",
      "Real Property Gains Tax Act 1976 (RPGT Schedule 5 Rates & Schedule 4 Exemption, Self-Assessment from 2025-01-01)"
    ],
    "exclusions": [
      "Excludes legal/conveyancing fees, disbursements, and state-specific consent charges",
      "Foreign flat MOT applies to residential property transfers by non-citizen individuals and foreign companies"
    ],
    "assumptions": [
      "All monetary amounts calculated in exact integer sen (1 RM = 100 sen) with HALF_UP rounding",
      "RPGT holding period anniversaries use UTC calendar dates with Feb 29 clamped to Feb 28 in non-leap years"
    ]
  },
  "ruleSets": [
    {
      "id": "my-stamp-rpgt-2025",
      "from": "2025-01-01",
      "toExclusive": "2026-01-01",
      "paramsRef": "my2025"
    },
    {
      "id": "my-stamp-rpgt-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "my2026"
    }
  ],
  "format": {
    "currency": "MYR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "stamp",
        "rpgt"
      ],
      "default": "stamp",
      "privacy": "public",
      "required": true
    },
    {
      "id": "priceRm",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "650000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "buyerType",
      "type": "enum",
      "options": [
        "citizen",
        "pr",
        "foreigner"
      ],
      "default": "citizen",
      "privacy": "public",
      "required": true
    },
    {
      "id": "firstHome",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "includeLoan",
      "type": "boolean",
      "default": true,
      "privacy": "public",
      "required": true
    },
    {
      "id": "loanAmountRm",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "585000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "disposalPriceRm",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "850000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "acquisitionPriceRm",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "600000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "expensesRm",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "35000",
      "privacy": "private",
      "required": true
    },
    {
      "id": "sellerType",
      "type": "enum",
      "options": [
        "citizen_pr",
        "company_my",
        "foreigner"
      ],
      "default": "citizen_pr",
      "privacy": "public",
      "required": true
    },
    {
      "id": "holdingMode",
      "type": "enum",
      "options": [
        "tier",
        "dates"
      ],
      "default": "tier",
      "privacy": "public",
      "required": true
    },
    {
      "id": "acqDate",
      "type": "date",
      "default": "2022-03-15",
      "privacy": "private",
      "required": true
    },
    {
      "id": "dispDate",
      "type": "date",
      "default": "2026-06-20",
      "privacy": "private",
      "required": true
    },
    {
      "id": "holdingTier",
      "type": "enum",
      "options": [
        "y1_3",
        "y4",
        "y5",
        "y6_plus"
      ],
      "default": "y4",
      "privacy": "public",
      "required": true
    },
    {
      "id": "lifetimeExemption",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "first-home-450k",
      "kind": "synthetic",
      "values": {
        "mode": "stamp",
        "priceRm": "450000",
        "buyerType": "citizen",
        "firstHome": true,
        "includeLoan": true,
        "loanAmountRm": "405000"
      }
    },
    {
      "id": "citizen-650k",
      "kind": "synthetic",
      "values": {
        "mode": "stamp",
        "priceRm": "650000",
        "buyerType": "citizen",
        "firstHome": false,
        "includeLoan": true,
        "loanAmountRm": "585000"
      }
    },
    {
      "id": "foreigner-1200k",
      "kind": "synthetic",
      "values": {
        "mode": "stamp",
        "priceRm": "1200000",
        "buyerType": "foreigner",
        "firstHome": false,
        "includeLoan": true,
        "loanAmountRm": "960000"
      }
    }
  ],
  "params": {
    "my2025": {
      "maxSen": "10000000000",
      "firstHomeCapSen": "50000000",
      "motTiers": [
        {
          "upTo": "10000000",
          "rateNum": "1"
        },
        {
          "upTo": "50000000",
          "rateNum": "2"
        },
        {
          "upTo": "100000000",
          "rateNum": "3"
        },
        {
          "upTo": null,
          "rateNum": "4"
        }
      ],
      "foreignMotRatePct": "4",
      "loanDutyPerMille": "5",
      "sch4MinExemptionSen": "1000000",
      "rpgtRates": {
        "citizen_pr": {
          "y1_3": "30",
          "y4": "20",
          "y5": "15",
          "y6_plus": "0"
        },
        "company_my": {
          "y1_3": "30",
          "y4": "20",
          "y5": "15",
          "y6_plus": "10"
        },
        "foreigner": {
          "y1_3": "30",
          "y4": "30",
          "y5": "30",
          "y6_plus": "10"
        }
      }
    },
    "my2026": {
      "maxSen": "10000000000",
      "firstHomeCapSen": "50000000",
      "motTiers": [
        {
          "upTo": "10000000",
          "rateNum": "1"
        },
        {
          "upTo": "50000000",
          "rateNum": "2"
        },
        {
          "upTo": "100000000",
          "rateNum": "3"
        },
        {
          "upTo": null,
          "rateNum": "4"
        }
      ],
      "foreignMotRatePct": "8",
      "loanDutyPerMille": "5",
      "sch4MinExemptionSen": "1000000",
      "rpgtRates": {
        "citizen_pr": {
          "y1_3": "30",
          "y4": "20",
          "y5": "15",
          "y6_plus": "0"
        },
        "company_my": {
          "y1_3": "30",
          "y4": "20",
          "y5": "15",
          "y6_plus": "10"
        },
        "foreigner": {
          "y1_3": "30",
          "y4": "30",
          "y5": "30",
          "y6_plus": "10"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "checkedPriceSen",
      "op": "round.clamp",
      "args": [
        "$in.priceRm"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSen",
      "errorField": "priceRm"
    },
    {
      "id": "checkedLoanInputSen",
      "op": "round.clamp",
      "args": [
        "$in.loanAmountRm"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSen",
      "errorField": "loanAmountRm"
    },
    {
      "id": "effectiveLoanSen",
      "op": "math.min",
      "args": [
        "$n.checkedLoanInputSen",
        "$n.checkedPriceSen"
      ]
    },
    {
      "id": "stdMotTier",
      "op": "tier.progressive",
      "args": [
        "$n.checkedPriceSen",
        "$p.motTiers"
      ],
      "rateDenominator": 100,
      "roundAt": "perTier",
      "errorField": "priceRm"
    },
    {
      "id": "foreignMotSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedPriceSen",
        "$p.foreignMotRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rawLoanDutySen",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveLoanSen",
        "$p.loanDutyPerMille",
        {
          "int": "1000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseLoanDutySen",
      "op": "logic.if",
      "args": [
        "$in.includeLoan",
        "$n.rawLoanDutySen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isBuyerCitizen",
      "op": "logic.eq",
      "args": [
        "$in.buyerType",
        {
          "literal": "citizen"
        }
      ]
    },
    {
      "id": "isBuyerForeigner",
      "op": "logic.eq",
      "args": [
        "$in.buyerType",
        {
          "literal": "foreigner"
        }
      ]
    },
    {
      "id": "pricePositive",
      "op": "logic.gt",
      "args": [
        "$n.checkedPriceSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "priceLeCap",
      "op": "logic.lte",
      "args": [
        "$n.checkedPriceSen",
        "$p.firstHomeCapSen"
      ]
    },
    {
      "id": "priceGtCap",
      "op": "logic.gt",
      "args": [
        "$n.checkedPriceSen",
        "$p.firstHomeCapSen"
      ]
    },
    {
      "id": "isFirstHomeEligible",
      "op": "logic.and",
      "args": [
        "$n.isBuyerCitizen",
        "$in.firstHome",
        "$n.pricePositive",
        "$n.priceLeCap"
      ]
    },
    {
      "id": "firstHomeOverCap",
      "op": "logic.and",
      "args": [
        "$n.isBuyerCitizen",
        "$in.firstHome",
        "$n.priceGtCap"
      ]
    },
    {
      "id": "stdOrExemptMotSen",
      "op": "logic.if",
      "args": [
        "$n.isFirstHomeEligible",
        {
          "int": "0"
        },
        "$n.stdMotTier"
      ]
    },
    {
      "id": "motDutySen",
      "op": "logic.if",
      "args": [
        "$n.isBuyerForeigner",
        "$n.foreignMotSen",
        "$n.stdOrExemptMotSen"
      ]
    },
    {
      "id": "stdOrExemptLoanSen",
      "op": "logic.if",
      "args": [
        "$n.isFirstHomeEligible",
        {
          "int": "0"
        },
        "$n.baseLoanDutySen"
      ]
    },
    {
      "id": "loanDutySen",
      "op": "logic.if",
      "args": [
        "$n.isBuyerForeigner",
        "$n.baseLoanDutySen",
        "$n.stdOrExemptLoanSen"
      ]
    },
    {
      "id": "totalStampDutySen",
      "op": "math.add",
      "args": [
        "$n.motDutySen",
        "$n.loanDutySen"
      ]
    },
    {
      "id": "stdTotalSen",
      "op": "math.add",
      "args": [
        "$n.stdMotTier",
        "$n.baseLoanDutySen"
      ]
    },
    {
      "id": "exemptionSavedSen",
      "op": "logic.if",
      "args": [
        "$n.isFirstHomeEligible",
        "$n.stdTotalSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isForeignRate8",
      "op": "logic.eq",
      "args": [
        "$p.foreignMotRatePct",
        {
          "int": "8"
        }
      ]
    },
    {
      "id": "foreignRuleLabel",
      "op": "logic.if",
      "args": [
        "$n.isForeignRate8",
        {
          "literal": "foreign_8"
        },
        {
          "literal": "foreign_4"
        }
      ]
    },
    {
      "id": "stdRuleLabel",
      "op": "logic.if",
      "args": [
        "$n.firstHomeOverCap",
        {
          "literal": "over_500k_cap"
        },
        {
          "literal": "standard"
        }
      ]
    },
    {
      "id": "nonForeignRuleLabel",
      "op": "logic.if",
      "args": [
        "$n.isFirstHomeEligible",
        {
          "literal": "first_home_exempt"
        },
        "$n.stdRuleLabel"
      ]
    },
    {
      "id": "effectiveStampRule",
      "op": "logic.if",
      "args": [
        "$n.isBuyerForeigner",
        "$n.foreignRuleLabel",
        "$n.nonForeignRuleLabel"
      ]
    },
    {
      "id": "rawEffectiveStampBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalStampDutySen",
        {
          "int": "10000"
        },
        "$n.checkedPriceSen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "effectiveStampRateBps",
      "op": "logic.if",
      "args": [
        "$n.pricePositive",
        "$n.rawEffectiveStampBps",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "cmpEligible1st",
      "op": "logic.and",
      "args": [
        "$n.pricePositive",
        "$n.priceLeCap"
      ]
    },
    {
      "id": "cmpCitizen1stSen",
      "op": "logic.if",
      "args": [
        "$n.cmpEligible1st",
        {
          "int": "0"
        },
        "$n.stdTotalSen"
      ]
    },
    {
      "id": "cmpForeignerSen",
      "op": "math.add",
      "args": [
        "$n.foreignMotSen",
        "$n.baseLoanDutySen"
      ]
    },
    {
      "id": "checkedDisposalSen",
      "op": "round.clamp",
      "args": [
        "$in.disposalPriceRm"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSen",
      "errorField": "disposalPriceRm"
    },
    {
      "id": "checkedAcquisitionSen",
      "op": "round.clamp",
      "args": [
        "$in.acquisitionPriceRm"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSen",
      "errorField": "acquisitionPriceRm"
    },
    {
      "id": "checkedExpensesSen",
      "op": "round.clamp",
      "args": [
        "$in.expensesRm"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxSen",
      "errorField": "expensesRm"
    },
    {
      "id": "isDateMode",
      "op": "logic.eq",
      "args": [
        "$in.holdingMode",
        {
          "literal": "dates"
        }
      ]
    },
    {
      "id": "dateTenure",
      "op": "date.tenure",
      "args": [
        "$in.acqDate",
        "$in.dispDate"
      ],
      "feb29Policy": "feb28",
      "errorField": "dispDate"
    },
    {
      "id": "dateSpanIncl",
      "op": "date.days",
      "args": [
        "$in.acqDate",
        "$in.dispDate"
      ],
      "includeStart": true,
      "includeEnd": true,
      "requirePositiveActive": false,
      "errorField": "dispDate"
    },
    {
      "id": "dateTotalDays",
      "op": "math.sub",
      "args": [
        "$n.dateSpanIncl.calendarDays",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "rmEq0",
      "op": "logic.eq",
      "args": [
        "$n.dateTenure.remMonths",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rdEq0",
      "op": "logic.eq",
      "args": [
        "$n.dateTenure.remDays",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isExactAnniv",
      "op": "logic.and",
      "args": [
        "$n.rmEq0",
        "$n.rdEq0"
      ]
    },
    {
      "id": "fyLt3",
      "op": "logic.lt",
      "args": [
        "$n.dateTenure.fullYears",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "fyEq3",
      "op": "logic.eq",
      "args": [
        "$n.dateTenure.fullYears",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "fyEq3Exact",
      "op": "logic.and",
      "args": [
        "$n.fyEq3",
        "$n.isExactAnniv"
      ]
    },
    {
      "id": "isLeY3",
      "op": "logic.or",
      "args": [
        "$n.fyLt3",
        "$n.fyEq3Exact"
      ]
    },
    {
      "id": "fyLt4",
      "op": "logic.lt",
      "args": [
        "$n.dateTenure.fullYears",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "fyEq4",
      "op": "logic.eq",
      "args": [
        "$n.dateTenure.fullYears",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "fyEq4Exact",
      "op": "logic.and",
      "args": [
        "$n.fyEq4",
        "$n.isExactAnniv"
      ]
    },
    {
      "id": "isLeY4",
      "op": "logic.or",
      "args": [
        "$n.fyLt4",
        "$n.fyEq4Exact"
      ]
    },
    {
      "id": "fyLt5",
      "op": "logic.lt",
      "args": [
        "$n.dateTenure.fullYears",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "fyEq5",
      "op": "logic.eq",
      "args": [
        "$n.dateTenure.fullYears",
        {
          "int": "5"
        }
      ]
    },
    {
      "id": "fyEq5Exact",
      "op": "logic.and",
      "args": [
        "$n.fyEq5",
        "$n.isExactAnniv"
      ]
    },
    {
      "id": "isLeY5",
      "op": "logic.or",
      "args": [
        "$n.fyLt5",
        "$n.fyEq5Exact"
      ]
    },
    {
      "id": "dateTierGe5",
      "op": "logic.if",
      "args": [
        "$n.isLeY5",
        {
          "literal": "y5"
        },
        {
          "literal": "y6_plus"
        }
      ]
    },
    {
      "id": "dateTierGe4",
      "op": "logic.if",
      "args": [
        "$n.isLeY4",
        {
          "literal": "y4"
        },
        "$n.dateTierGe5"
      ]
    },
    {
      "id": "dateDerivedTier",
      "op": "logic.if",
      "args": [
        "$n.isLeY3",
        {
          "literal": "y1_3"
        },
        "$n.dateTierGe4"
      ]
    },
    {
      "id": "activeTier",
      "op": "logic.if",
      "args": [
        "$n.isDateMode",
        "$n.dateDerivedTier",
        "$in.holdingTier"
      ]
    },
    {
      "id": "rateBySeller",
      "op": "lookup.exact",
      "args": [
        "$p.rpgtRates",
        "$in.sellerType"
      ]
    },
    {
      "id": "rpgtRatePct",
      "op": "lookup.exact",
      "args": [
        "$n.rateBySeller",
        "$n.activeTier"
      ]
    },
    {
      "id": "rateCitizenPrPct",
      "op": "lookup.exact",
      "args": [
        "$p.rpgtRates.citizen_pr",
        "$n.activeTier"
      ]
    },
    {
      "id": "rateCompanyMyPct",
      "op": "lookup.exact",
      "args": [
        "$p.rpgtRates.company_my",
        "$n.activeTier"
      ]
    },
    {
      "id": "rateForeignerPct",
      "op": "lookup.exact",
      "args": [
        "$p.rpgtRates.foreigner",
        "$n.activeTier"
      ]
    },
    {
      "id": "gainBeforeExpSen",
      "op": "math.sub",
      "args": [
        "$n.checkedDisposalSen",
        "$n.checkedAcquisitionSen"
      ]
    },
    {
      "id": "grossGainSen",
      "op": "math.sub",
      "args": [
        "$n.gainBeforeExpSen",
        "$n.checkedExpensesSen"
      ]
    },
    {
      "id": "isGain",
      "op": "logic.gt",
      "args": [
        "$n.grossGainSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "posGainSen",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.grossGainSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isSellerCompany",
      "op": "logic.eq",
      "args": [
        "$in.sellerType",
        {
          "literal": "company_my"
        }
      ]
    },
    {
      "id": "isSellerCitizenPr",
      "op": "logic.eq",
      "args": [
        "$in.sellerType",
        {
          "literal": "citizen_pr"
        }
      ]
    },
    {
      "id": "sch4TenPctSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.grossGainSen",
        {
          "int": "10"
        },
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "sch4UncappedSen",
      "op": "math.max",
      "args": [
        "$p.sch4MinExemptionSen",
        "$n.sch4TenPctSen"
      ]
    },
    {
      "id": "sch4IndCappedSen",
      "op": "math.min",
      "args": [
        "$n.grossGainSen",
        "$n.sch4UncappedSen"
      ]
    },
    {
      "id": "indSch4Sen",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.sch4IndCappedSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "schedule4ExemptionSen",
      "op": "logic.if",
      "args": [
        "$n.isSellerCompany",
        {
          "int": "0"
        },
        "$n.indSch4Sen"
      ]
    },
    {
      "id": "indAfterSch4Sen",
      "op": "math.sub",
      "args": [
        "$n.posGainSen",
        "$n.indSch4Sen"
      ]
    },
    {
      "id": "afterSch4Sen",
      "op": "math.sub",
      "args": [
        "$n.posGainSen",
        "$n.schedule4ExemptionSen"
      ]
    },
    {
      "id": "isLifetimeApplied",
      "op": "logic.and",
      "args": [
        "$n.isGain",
        "$n.isSellerCitizenPr",
        "$in.lifetimeExemption"
      ]
    },
    {
      "id": "netChargeableGainSen",
      "op": "logic.if",
      "args": [
        "$n.isLifetimeApplied",
        {
          "int": "0"
        },
        "$n.afterSch4Sen"
      ]
    },
    {
      "id": "rawRpgtPayableSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.netChargeableGainSen",
        "$n.rpgtRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rpgtPayableSen",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.rawRpgtPayableSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "proceedsBeforeTaxSen",
      "op": "math.sub",
      "args": [
        "$n.checkedDisposalSen",
        "$n.checkedExpensesSen"
      ]
    },
    {
      "id": "netProceedsSen",
      "op": "math.sub",
      "args": [
        "$n.proceedsBeforeTaxSen",
        "$n.rpgtPayableSen"
      ]
    },
    {
      "id": "rawEffectiveRpgtBps",
      "op": "math.mulDivRound",
      "args": [
        "$n.rpgtPayableSen",
        {
          "int": "10000"
        },
        "$n.grossGainSen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "effectiveRpgtOnGainBps",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.rawEffectiveRpgtBps",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "cmpSellerCitizenPrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.indAfterSch4Sen",
        "$n.rateCitizenPrPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cmpSellerCitizenPrSen",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.cmpSellerCitizenPrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "cmpSellerCompanyMyRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.posGainSen",
        "$n.rateCompanyMyPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cmpSellerCompanyMySen",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.cmpSellerCompanyMyRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "cmpSellerForeignerRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.indAfterSch4Sen",
        "$n.rateForeignerPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "cmpSellerForeignerSen",
      "op": "logic.if",
      "args": [
        "$n.isGain",
        "$n.cmpSellerForeignerRaw",
        {
          "int": "0"
        }
      ]
    }
  ],
  "outputs": [
    {
      "id": "priceSen",
      "ref": "$n.checkedPriceSen",
      "type": "money"
    },
    {
      "id": "loanSen",
      "ref": "$n.effectiveLoanSen",
      "type": "money"
    },
    {
      "id": "motTierBreakdown",
      "ref": "$n.stdMotTier.breakdown",
      "type": "breakdown"
    },
    {
      "id": "standardMotSen",
      "ref": "$n.stdMotTier",
      "type": "money"
    },
    {
      "id": "foreignRatePct",
      "ref": "$p.foreignMotRatePct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "foreignMotSen",
      "ref": "$n.foreignMotSen",
      "type": "money"
    },
    {
      "id": "baseLoanDutySen",
      "ref": "$n.baseLoanDutySen",
      "type": "money"
    },
    {
      "id": "isFirstHomeEligible",
      "ref": "$n.isFirstHomeEligible",
      "type": "boolean"
    },
    {
      "id": "firstHomeOverCap",
      "ref": "$n.firstHomeOverCap",
      "type": "boolean"
    },
    {
      "id": "motDutySen",
      "ref": "$n.motDutySen",
      "type": "money"
    },
    {
      "id": "loanDutySen",
      "ref": "$n.loanDutySen",
      "type": "money"
    },
    {
      "id": "totalStampDutySen",
      "ref": "$n.totalStampDutySen",
      "type": "money"
    },
    {
      "id": "exemptionSavedSen",
      "ref": "$n.exemptionSavedSen",
      "type": "money"
    },
    {
      "id": "effectiveStampRule",
      "ref": "$n.effectiveStampRule",
      "type": "text"
    },
    {
      "id": "effectiveStampRateBps",
      "ref": "$n.effectiveStampRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "cmpCitizenStdSen",
      "ref": "$n.stdTotalSen",
      "type": "money"
    },
    {
      "id": "cmpCitizen1stSen",
      "ref": "$n.cmpCitizen1stSen",
      "type": "money"
    },
    {
      "id": "cmpPrSen",
      "ref": "$n.stdTotalSen",
      "type": "money"
    },
    {
      "id": "cmpForeignerSen",
      "ref": "$n.cmpForeignerSen",
      "type": "money"
    },
    {
      "id": "disposalSen",
      "ref": "$n.checkedDisposalSen",
      "type": "money"
    },
    {
      "id": "acquisitionSen",
      "ref": "$n.checkedAcquisitionSen",
      "type": "money"
    },
    {
      "id": "expensesSen",
      "ref": "$n.checkedExpensesSen",
      "type": "money"
    },
    {
      "id": "dateFullYears",
      "ref": "$n.dateTenure.fullYears",
      "type": "integer",
      "unit": "years",
      "required": false
    },
    {
      "id": "dateTotalDays",
      "ref": "$n.dateTotalDays",
      "type": "integer",
      "unit": "days",
      "required": false
    },
    {
      "id": "activeTier",
      "ref": "$n.activeTier",
      "type": "text"
    },
    {
      "id": "grossGainSen",
      "ref": "$n.grossGainSen",
      "type": "money"
    },
    {
      "id": "isGain",
      "ref": "$n.isGain",
      "type": "boolean"
    },
    {
      "id": "schedule4ExemptionSen",
      "ref": "$n.schedule4ExemptionSen",
      "type": "money"
    },
    {
      "id": "afterSch4Sen",
      "ref": "$n.afterSch4Sen",
      "type": "money"
    },
    {
      "id": "isLifetimeApplied",
      "ref": "$n.isLifetimeApplied",
      "type": "boolean"
    },
    {
      "id": "netChargeableGainSen",
      "ref": "$n.netChargeableGainSen",
      "type": "money"
    },
    {
      "id": "rpgtRatePct",
      "ref": "$n.rpgtRatePct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "rpgtPayableSen",
      "ref": "$n.rpgtPayableSen",
      "type": "money"
    },
    {
      "id": "netProceedsSen",
      "ref": "$n.netProceedsSen",
      "type": "money"
    },
    {
      "id": "effectiveRpgtOnGainBps",
      "ref": "$n.effectiveRpgtOnGainBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "cmpSellerCitizenPrSen",
      "ref": "$n.cmpSellerCitizenPrSen",
      "type": "money"
    },
    {
      "id": "cmpSellerCompanyMySen",
      "ref": "$n.cmpSellerCompanyMySen",
      "type": "money"
    },
    {
      "id": "cmpSellerForeignerSen",
      "ref": "$n.cmpSellerForeignerSen",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalStampDutySen",
          "motDutySen",
          "loanDutySen",
          "rpgtPayableSen"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "compare"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "MY-MOT-CITIZEN-600K-STD",
      "MY-MOT-CITIZEN-1P2M-STD",
      "MY-MOT-FOREIGN-1M-2026-8PCT",
      "MY-MOT-FOREIGN-1M-2025-4PCT",
      "MY-MOT-FIRSTHOME-500K-EXEMPT",
      "MY-MOT-FIRSTHOME-500001-OVER-CAP",
      "MY-RPGT-CITIZEN-Y4-GAIN200K",
      "MY-RPGT-CITIZEN-Y6-GAIN300K-ZERO",
      "MY-RPGT-COMPANY-Y6-NO-SCH4",
      "MY-RPGT-FOREIGNER-Y4-WITH-SCH4",
      "MY-RPGT-SMALL-GAIN-50K-MIN-SCH4",
      "MY-RPGT-LEAP-DATE-Y3-VS-Y4-A",
      "MY-RPGT-LEAP-DATE-Y3-VS-Y4-B"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
