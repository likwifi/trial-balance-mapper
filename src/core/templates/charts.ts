import type { Chart } from './types'

/*
 * Ranges of the two most common German charts of accounts, for four-digit
 * account numbers. Ranges that mix several statement lines are left out on
 * purpose: no suggestion is better than a wrong one. Five-digit numbers are
 * customers (10000 to 69999) and suppliers (70000 to 99999).
 */

export const skr04: Chart = {
  id: 'skr04',
  name: 'SKR04',
  ranges: [
    [100, 199, 'intangible'],
    [200, 799, 'tangible'],
    [800, 999, 'financial'],
    [1000, 1199, 'inventories'],
    [1200, 1499, 'receivables'],
    [1500, 1549, 'securities'],
    [1550, 1899, 'cash'],
    [1900, 1949, 'prepaid'],
    [2900, 2919, 'capital'],
    [2920, 2929, 'capitalReserve'],
    [2930, 2969, 'revenueReserves'],
    [2970, 2979, 'broughtForward'],
    [3000, 3059, 'provisions'],
    [3070, 3099, 'provisions'],
    [3100, 3899, 'liabilities'],
    [3900, 3949, 'deferredIncome'],
    [4000, 4799, 'revenue'],
    [4800, 4819, 'stockChange'],
    [4820, 4829, 'ownWork'],
    [4830, 4999, 'otherIncome'],
    [5000, 5999, 'materials'],
    [6000, 6199, 'staff'],
    [6200, 6279, 'depreciation'],
    [6280, 6999, 'otherExpenses'],
    [7000, 7009, 'investmentIncome'],
    [7010, 7099, 'loanIncome'],
    [7100, 7199, 'interestIncome'],
    [7200, 7299, 'financialWriteDowns'],
    [7300, 7399, 'interestExpense'],
    [7600, 7649, 'incomeTax'],
    [7650, 7699, 'otherTaxes'],
    [10000, 69999, 'receivables'],
    [70000, 99999, 'liabilities'],
  ],
}

export const skr03: Chart = {
  id: 'skr03',
  name: 'SKR03',
  ranges: [
    [10, 49, 'intangible'],
    [50, 499, 'tangible'],
    [500, 599, 'financial'],
    [600, 799, 'liabilities'],
    [800, 839, 'capital'],
    [840, 845, 'capitalReserve'],
    [846, 859, 'revenueReserves'],
    [860, 868, 'broughtForward'],
    [950, 979, 'provisions'],
    [980, 980, 'prepaid'],
    [990, 990, 'deferredIncome'],
    [1000, 1299, 'cash'],
    [1400, 1599, 'receivables'],
    [1600, 1799, 'liabilities'],
    [2100, 2149, 'interestExpense'],
    [2200, 2219, 'incomeTax'],
    [2650, 2689, 'interestIncome'],
    [2700, 2749, 'otherIncome'],
    [3000, 3799, 'materials'],
    [3970, 3989, 'inventories'],
    [4100, 4199, 'staff'],
    [4200, 4319, 'otherExpenses'],
    [4360, 4500, 'otherExpenses'],
    [4520, 4809, 'otherExpenses'],
    [4822, 4869, 'depreciation'],
    [4900, 4999, 'otherExpenses'],
    [8000, 8799, 'revenue'],
    [10000, 69999, 'receivables'],
    [70000, 99999, 'liabilities'],
  ],
}
