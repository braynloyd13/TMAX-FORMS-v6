TMAX BIM Suite v4 – Clean-Flow Print Engine

This version replaces all previous print patches with one clean print engine.

Key corrections:
- Removes fixed, sticky, floating, badge, watermark, and overlay elements from the print clone.
- Prevents repeated AMR COMMERCIAL, Page 0, AFTER EIR, and similar overlays.
- Rebuilds a single static document header in normal page flow.
- Keeps body content below the header without overlap.
- Removes competing legacy print engines.
- Preserves full table printing, repeated table headers, expanded text fields,
  automatic landscape orientation, and all register rows.

Use:
1. Extract the ZIP.
2. Run START_LOCAL_SERVER.bat.
3. Open a module.
4. Select Generate complete report or the module print command.
