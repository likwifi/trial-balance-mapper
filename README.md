# Trial Balance Mapper

Turns a trial balance into a balance sheet and a profit and loss statement.
Assign each account to a statement line, watch the statements build up, and
export them to Excel. Save the mapping, and next year most of the work is done.

It is a desktop program. Files stay on your computer and the trial balance is
never changed.

![Accounts on the left, the balance sheet and the profit and loss statement on the right](docs/screenshot.png)

## Try it

With [Node.js](https://nodejs.org) 22 or newer:

```bash
npm install
```

```bash
npm run dev
```

The [samples](samples) folder has made-up files:

- `susa_2025.csv`: a German trial balance. Accept the suggestions, then decide
  where account 8100 belongs.
- `susa_2024_mapping.json`: the mapping of the year before, to load on top of it.
- `trial_balance.xlsx`: an English one, for the "International" layout.

## How it works

1. **Open** a CSV or Excel file. Columns, number format and header row are
   recognised in German and English, and you can change each of them.
2. **Assign** the accounts. Suggestions come from the account number (SKR03 and
   SKR04) or the name. Nothing counts until you accept it. For the rest, drag
   accounts onto a line, or select them and choose "Assign".
3. **Check.** If the statements do not balance, the program says how much comes
   from the trial balance itself and how much from accounts without a line.
4. **Export** to Excel. Amounts are formulas over the list of accounts, so each
   one can be traced.

Details worth knowing:

- `1.234,56` and `1,234.56` are told apart by looking at the whole column.
  `100,00 S` and `100,00 H` are read as debit and credit.
- Rows that cannot be read are listed with the reason, never dropped silently.
- If an account number has another name than last year, it is not assigned
  automatically.
- A line with a balance on the unusual side, such as an overdrawn bank account
  among the assets, is pointed out.

The reasoning is in [docs/design.md](docs/design.md).

## Limits

The German layout follows § 266 and § 275 (2) HGB in the short form for small
companies. It has no previous-year column, no notes, and does not move an
overdrawn bank account or negative equity to the other side by itself. The
suggested account ranges are a starting point: check them against your own chart
of accounts. The program does not replace a review by an accountant.

## Development

| Command             | What it does                                                |
| ------------------- | ----------------------------------------------------------- |
| `npm test`          | Tests of parsing, statements, mappings and the Excel report |
| `npm run e2e`       | Tests of the whole program in a real window                 |
| `npm run lint`      | Checks style and common mistakes                            |
| `npm run typecheck` | Checks the types                                            |
| `npm run package`   | Builds a program to pass on, in `dist`                      |

[GitHub Actions](.github/workflows/build.yml) runs the tests on Windows and Linux,
builds the Windows program and tests it. Pushing a tag such as `v1.0.0` publishes
it as a release. The programs are not code-signed, so Windows and macOS ask for
confirmation at the first start.

Built with Electron, React, TypeScript, Vite, Zustand, dnd-kit, Zod and ExcelJS.
