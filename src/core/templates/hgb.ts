import { assetGroup, expense, fundingGroup, income, total } from './build'
import type { Template } from './types'

/**
 * Balance sheet as in § 266 HGB, shortened to letters and roman numerals as
 * allowed for small companies, and profit and loss statement by nature of
 * expense (Gesamtkostenverfahren) as in § 275 (2) HGB.
 */
export const hgb: Template = {
  id: 'hgb',
  name: 'Germany (HGB, small company)',
  titles: {
    balance: 'Bilanz',
    assets: 'Aktiva',
    funding: 'Passiva',
    income: 'Gewinn- und Verlustrechnung',
    total: 'Summe',
  },
  assets: [
    assetGroup('fixed', 'A. Anlagevermögen', [
      ['intangible', 'I. Immaterielle Vermögensgegenstände'],
      ['tangible', 'II. Sachanlagen'],
      ['financial', 'III. Finanzanlagen'],
    ]),
    assetGroup('current', 'B. Umlaufvermögen', [
      ['inventories', 'I. Vorräte'],
      ['receivables', 'II. Forderungen und sonstige Vermögensgegenstände'],
      ['securities', 'III. Wertpapiere'],
      ['cash', 'IV. Kassenbestand, Guthaben bei Kreditinstituten und Schecks'],
    ]),
    assetGroup('prepaidGroup', 'C. Rechnungsabgrenzungsposten', [
      ['prepaid', 'C. Rechnungsabgrenzungsposten'],
    ]),
    assetGroup('deferredTaxAssetGroup', 'D. Aktive latente Steuern', [
      ['deferredTaxAsset', 'D. Aktive latente Steuern'],
    ]),
  ],
  funding: [
    fundingGroup('equity', 'A. Eigenkapital', [
      ['capital', 'I. Gezeichnetes Kapital'],
      ['capitalReserve', 'II. Kapitalrücklage'],
      ['revenueReserves', 'III. Gewinnrücklagen'],
      ['broughtForward', 'IV. Gewinnvortrag/Verlustvortrag', 'either'],
    ]),
    fundingGroup('provisionsGroup', 'B. Rückstellungen', [['provisions', 'B. Rückstellungen']]),
    fundingGroup('liabilitiesGroup', 'C. Verbindlichkeiten', [
      ['liabilities', 'C. Verbindlichkeiten'],
    ]),
    fundingGroup('deferredIncomeGroup', 'D. Rechnungsabgrenzungsposten', [
      ['deferredIncome', 'D. Rechnungsabgrenzungsposten'],
    ]),
    fundingGroup('deferredTaxLiabilityGroup', 'E. Passive latente Steuern', [
      ['deferredTaxLiability', 'E. Passive latente Steuern'],
    ]),
  ],
  profitGroup: 'equity',
  profitLabel: 'V. Jahresüberschuss/Jahresfehlbetrag',
  income: [
    income('revenue', '1. Umsatzerlöse'),
    income('stockChange', '2. Bestandsveränderung', 'either'),
    income('ownWork', '3. Andere aktivierte Eigenleistungen'),
    income('otherIncome', '4. Sonstige betriebliche Erträge'),
    expense('materials', '5. Materialaufwand'),
    expense('staff', '6. Personalaufwand'),
    expense('depreciation', '7. Abschreibungen'),
    expense('otherExpenses', '8. Sonstige betriebliche Aufwendungen'),
    income('investmentIncome', '9. Erträge aus Beteiligungen'),
    income('loanIncome', '10. Erträge aus anderen Wertpapieren und Ausleihungen'),
    income('interestIncome', '11. Sonstige Zinsen und ähnliche Erträge'),
    expense('financialWriteDowns', '12. Abschreibungen auf Finanzanlagen und Wertpapiere'),
    expense('interestExpense', '13. Zinsen und ähnliche Aufwendungen'),
    expense('incomeTax', '14. Steuern vom Einkommen und vom Ertrag'),
    total('afterTax', '15. Ergebnis nach Steuern'),
    expense('otherTaxes', '16. Sonstige Steuern'),
    total('profit', '17. Jahresüberschuss/Jahresfehlbetrag'),
  ],
}
