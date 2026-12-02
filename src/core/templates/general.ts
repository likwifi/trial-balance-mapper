import { assetGroup, expense, fundingGroup, income, total } from './build'
import type { Template } from './types'

/** A plain English layout with a current / non-current split. */
export const general: Template = {
  id: 'general',
  name: 'International (English)',
  titles: {
    balance: 'Balance sheet',
    assets: 'Assets',
    funding: 'Equity and liabilities',
    income: 'Profit and loss statement',
    total: 'Total',
  },
  assets: [
    assetGroup('nonCurrentAssets', 'Non-current assets', [
      ['intangible', 'Intangible assets'],
      ['tangible', 'Property, plant and equipment'],
      ['financial', 'Investments'],
    ]),
    assetGroup('currentAssets', 'Current assets', [
      ['inventories', 'Inventories'],
      ['tradeReceivables', 'Trade receivables'],
      ['otherAssets', 'Prepayments and other assets'],
      ['cash', 'Cash and cash equivalents'],
    ]),
  ],
  funding: [
    fundingGroup('equity', 'Equity', [
      ['capital', 'Share capital'],
      ['reserves', 'Reserves'],
      ['retained', 'Retained earnings brought forward', 'either'],
    ]),
    fundingGroup('nonCurrentLiabilities', 'Non-current liabilities', [
      ['longTermLoans', 'Loans and borrowings'],
      ['provisions', 'Provisions'],
    ]),
    fundingGroup('currentLiabilities', 'Current liabilities', [
      ['tradePayables', 'Trade payables'],
      ['taxPayable', 'Tax payable'],
      ['otherLiabilities', 'Accruals and other liabilities'],
    ]),
  ],
  profitGroup: 'equity',
  profitLabel: 'Profit or loss for the year',
  income: [
    income('revenue', 'Revenue'),
    expense('costOfSales', 'Cost of sales'),
    total('grossProfit', 'Gross profit'),
    income('otherIncome', 'Other income'),
    expense('staff', 'Staff costs'),
    expense('depreciation', 'Depreciation and amortisation'),
    expense('otherExpenses', 'Other operating expenses'),
    total('operatingProfit', 'Operating profit'),
    income('financeIncome', 'Finance income'),
    expense('financeCosts', 'Finance costs'),
    total('beforeTax', 'Profit before tax'),
    expense('incomeTax', 'Income tax'),
    total('profit', 'Profit or loss for the year'),
  ],
}
