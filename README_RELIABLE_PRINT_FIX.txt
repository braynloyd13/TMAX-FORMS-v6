TMAX BIM Suite v4 – Reliable Print Fix

This version removes the separate pop-up report window.

The report is now generated inside the active module before the browser print
dialog opens. This avoids pop-up blocking and makes printing work both through
the module's Print button and the main dashboard's Generate Complete Report button.

Print behavior:
- Includes all existing table rows.
- Removes scroll limits before printing.
- Converts textareas, dropdowns, inputs, checkboxes, and radio buttons to static text.
- Expands long text.
- Repeats table headers on subsequent pages.
- Uses A4 landscape for tables with seven or more columns.
- Uses A4 portrait for narrower documents.
- Restores the editable application after printing.
