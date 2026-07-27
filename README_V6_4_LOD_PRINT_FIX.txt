TMAX BIM Suite v6.4 – LOD Print Fix

Fixed:
- SD LOD dropdown values now print.
- DD LOD dropdown values now print.
- Permit LOD dropdown values now print.
- All currently selected dropdown values are synchronized before report generation.
- Live input, textarea, checkbox, radio, and contenteditable values are also synchronized into the portrait report.

The issue was caused by cloneNode() retaining the dropdown's original/default selection instead of its current selected value.
