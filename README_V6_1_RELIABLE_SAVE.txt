TMAX BIM Suite v6.1 – Reliable Save Engine

FIXES
- Corrected the project-ID mismatch between the dashboard and every BIM module.
- Replaced field-by-field writes with one versioned document per project/module.
- Added migration support for information saved by the earlier v6 field engine.
- Added support for text fields, checkboxes, radio buttons, selects, and contenteditable fields.
- Added delayed restore passes for sections generated after page load.
- Added autosave for dynamically added or removed rows.
- The dashboard now waits for the active module to finish saving before unloading it.
- Ctrl+S / Cmd+S now forces an immediate save.
- Full-project duplicate, delete, import, and export now include module documents.

TEST
1. Run START_LOCAL_SERVER.bat.
2. Open a project and module.
3. Enter information and wait until the top-right status says Saved.
4. Return to the dashboard, reopen the module, and verify the information.
5. Refresh the browser and verify it again.
