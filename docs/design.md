# Design

## Purpose

An accountant gets a trial balance, a list of accounts with their balances, and
has to turn it into a balance sheet and a profit and loss statement. Most of the
work is deciding which statement line each account belongs to. This program makes
that quick, shows the result while it happens and remembers it for next year.

## Promises

1. **Every row is accounted for.** Each non-blank row of the file becomes part of
   an account or is listed as skipped, with the reason.
2. **Suggestions are only suggestions.** An account counts towards a statement
   after the user has accepted or assigned it, never before.
3. **A difference is always explained.** If the balance sheet does not balance,
   the program says how much comes from the trial balance itself and how much
   from accounts without a line.
4. **Files stay on the computer** and the trial balance is never changed.

## Why the balance sheet must balance

With debits positive and credits negative, a correct trial balance adds up to
zero. Every account goes to assets, to equity and liabilities, or to profit and
loss, and the profit is carried into equity. So:

    assets - (equity + liabilities) = trial balance total - unassigned accounts

Both terms on the right are shown. When they are zero, the statement balances.

Money is held as whole cents, never as a fraction, so nothing is lost to rounding.

## Approaches considered

- **Excel template with lookups:** familiar, but a missing account goes unnoticed.
- **Fully automatic mapping:** quick, but nobody can sign off a guess.
- **Suggest, then confirm (chosen):** most accounts take one click, and a person
  decides about the rest.

## Structure

    src/core      parsing, statements, suggestions (no files, no window)
    src/main      Electron main process: reads and writes files
    src/preload   the few functions the window may call
    src/renderer  React window

The window runs sandboxed and has no access to files. It passes the content of a
chosen file to the main process and gets a table back.

## Not included

Previous-year comparison columns, consolidation of several companies, currency
conversion, notes to the accounts, and electronic filing (E-Bilanz).
