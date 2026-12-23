// Writes the made-up sample files. Run with: node scripts/make-samples.mjs
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import ExcelJS from 'exceljs'

const folder = new URL('../samples/', import.meta.url)

// Cents, debit positive. The bank account takes whatever makes the total zero.
const german = [
  ['0135', 'EDV-Software', 420000, 'intangible'],
  ['0400', 'Technische Anlagen und Maschinen', 8650000, 'tangible'],
  ['0520', 'Pkw', 3120000, 'tangible'],
  ['0650', 'Büroeinrichtung', 1275000, 'tangible'],
  ['1140', 'Waren (Bestand)', 4431050, 'inventories'],
  ['1200', 'Forderungen aus Lieferungen und Leistungen', 6748219, 'receivables'],
  ['1406', 'Abziehbare Vorsteuer 19 %', 921433, 'receivables'],
  ['1600', 'Kasse', 84215, 'cash'],
  ['1800', 'Bank', null, 'cash'],
  ['1900', 'Aktive Rechnungsabgrenzung', 180000, 'prepaid'],
  ['2900', 'Gezeichnetes Kapital', -2500000, 'capital'],
  ['2920', 'Kapitalrücklage', -1500000, 'capitalReserve'],
  ['2970', 'Gewinnvortrag vor Verwendung', -3891427, 'broughtForward'],
  ['3020', 'Steuerrückstellungen', -850000, 'provisions'],
  ['3070', 'Sonstige Rückstellungen', -1120000, 'provisions'],
  ['3150', 'Verbindlichkeiten gegenüber Kreditinstituten', -6000000, 'liabilities'],
  ['3300', 'Verbindlichkeiten aus Lieferungen und Leistungen', -2837746, 'liabilities'],
  ['3730', 'Verbindlichkeiten aus Lohn- und Kirchensteuer', -391580, 'liabilities'],
  ['3806', 'Umsatzsteuer 19 %', -1762890, 'liabilities'],
  ['4300', 'Erlöse 7 % USt', -4821000, 'revenue'],
  ['4400', 'Erlöse 19 % USt', -54238040, 'revenue'],
  ['4830', 'Sonstige betriebliche Erträge', -315000, 'otherIncome'],
  ['5400', 'Wareneingang 19 % Vorsteuer', 19864075, 'materials'],
  ['5900', 'Fremdleistungen', 2240000, 'materials'],
  ['6020', 'Gehälter', 15830000, 'staff'],
  ['6110', 'Gesetzliche soziale Aufwendungen', 3241560, 'staff'],
  ['6220', 'Abschreibungen auf Sachanlagen', 2480000, 'depreciation'],
  ['6310', 'Miete', 3600000, 'otherExpenses'],
  ['6400', 'Versicherungen', 526000, 'otherExpenses'],
  ['6500', 'Fahrzeugkosten', 891437, 'otherExpenses'],
  ['6600', 'Werbekosten', 1248090, 'otherExpenses'],
  ['6805', 'Telefon', 231648, 'otherExpenses'],
  ['6815', 'Bürobedarf', 187364, 'otherExpenses'],
  ['6827', 'Abschluss- und Prüfungskosten', 650000, 'otherExpenses'],
  ['6855', 'Nebenkosten des Geldverkehrs', 74231, 'otherExpenses'],
  ['7110', 'Sonstige Zinserträge', -11842, 'interestIncome'],
  ['7320', 'Zinsaufwendungen für langfristige Verbindlichkeiten', 287000, 'interestExpense'],
  ['7600', 'Körperschaftsteuer', 490000, 'incomeTax'],
  ['7610', 'Gewerbesteuer', 515000, 'incomeTax'],
  ['7685', 'Kfz-Steuer', 41200, 'otherTaxes'],
  ['8100', 'Verrechnungskonto Lohn', 125000, null],
]

const english = [
  ['1000', 'Cash at bank', null],
  ['1100', 'Accounts receivable', 4218075],
  ['1200', 'Inventory', 2960000],
  ['1300', 'Prepaid insurance', 145000],
  ['1500', 'Office equipment', 1890000],
  ['1590', 'Accumulated depreciation', -756000],
  ['1999', 'Suspense account', 38050],
  ['2000', 'Accounts payable', -1984520],
  ['2100', 'VAT payable', -612000],
  ['2200', 'Accrued wages', -430000],
  ['2500', 'Bank loan', -2500000],
  ['3000', 'Share capital', -1000000],
  ['3100', 'Retained earnings', -1822060],
  ['4000', 'Sales', -24815000],
  ['4100', 'Interest received', -4215],
  ['5000', 'Cost of goods sold', 11240000],
  ['6000', 'Wages and salaries', 6875000],
  ['6100', 'Rent', 1800000],
  ['6200', 'Insurance', 290000],
  ['6300', 'Depreciation expense', 378000],
  ['6400', 'Marketing', 512500],
  ['6500', 'Bank charges', 36280],
  ['7000', 'Interest expense', 162500],
  ['8000', 'Income tax expense', 610000],
]

function balance(accounts) {
  const rest = accounts.reduce((sum, [, , amount]) => sum + (amount ?? 0), 0)
  return accounts.map(([number, name, amount, line]) => [number, name, amount ?? -rest, line])
}

const euros = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2 })
const side = (amount) => [Math.max(amount, 0), Math.max(-amount, 0)]
const debits = (accounts) => accounts.reduce((sum, [, , amount]) => sum + Math.max(amount, 0), 0)

async function writeGerman() {
  const accounts = balance(german)
  const total = euros.format(debits(accounts) / 100)
  const cell = (amount) => (amount === 0 ? '' : euros.format(amount / 100))
  const lines = [
    'Summen- und Saldenliste;Musterfirma GmbH',
    'Zeitraum;01.01.2025 - 31.12.2025',
    '',
    'Konto;Bezeichnung;Soll;Haben',
    ...accounts.map(([number, name, amount]) =>
      [number, name, ...side(amount).map(cell)].join(';'),
    ),
    `Summe;;${total};${total}`,
  ]
  // The old Windows encoding, as many accounting programs still write it.
  const bytes = Buffer.from(`${lines.join('\r\n')}\r\n`, 'latin1')
  await writeFile(new URL('susa_2025.csv', folder), bytes)

  // Last year one account had another name and one more account was in use.
  const before = accounts
    .filter(([, , , line]) => line !== null)
    .map(([number, name, , line]) => ({ number, name: number === '0520' ? 'Lkw' : name, line }))
  before.push({ number: '6640', name: 'Bewirtungskosten', line: 'otherExpenses' })
  const mapping = { format: 'trial-balance-mapping', version: 1, template: 'hgb', accounts: before }
  const text = `${JSON.stringify(mapping, null, 2)}\n`
  await writeFile(new URL('susa_2024_mapping.json', folder), text)
}

async function writeEnglish() {
  const accounts = balance(english)
  const total = debits(accounts) / 100
  const book = new ExcelJS.Workbook()
  const sheet = book.addWorksheet('Trial balance')
  sheet.columns = [{ width: 12 }, { width: 30 }, { width: 14 }, { width: 14 }]
  sheet.addRow(['Example Ltd, trial balance at 31 December 2025'])
  sheet.addRow([])
  sheet.addRow(['Account No.', 'Account Name', 'Debit', 'Credit']).font = { bold: true }
  for (const [number, name, amount] of accounts) {
    sheet.addRow([Number(number), name, ...side(amount).map((value) => value / 100 || null)])
  }
  const last = sheet.rowCount
  const sum = (column) => ({ formula: `SUM(${column}4:${column}${last})`, result: total })
  sheet.addRow(['Total', null, sum('C'), sum('D')]).font = { bold: true }
  for (const column of ['C', 'D']) sheet.getColumn(column).numFmt = '#,##0.00'
  await book.xlsx.writeFile(fileURLToPath(new URL('trial_balance.xlsx', folder)))
}

await writeGerman()
await writeEnglish()
