TMAX BIM Suite v4 – Performance Pilot

HOW THIS VERSION IS FASTER
1. Only one module is loaded at a time.
2. Returning to the dashboard unloads the active iframe and frees its memory.
3. Each field is saved asynchronously in IndexedDB.
4. Saving occurs after a 700 ms pause rather than on every keystroke.
5. One delegated listener handles all fields.
6. Off-screen sections use content-visibility to reduce rendering work.
7. Existing professional forms and printing layouts are retained.

HOW TO USE
- Extract the ZIP.
- Open index.html in Google Chrome or Microsoft Edge.
- Select a module from the left menu.
- Fill in information normally.
- Return to Dashboard or click Unload module when switching documents.
- Reopening the same module restores its saved field values.

IMPORTANT
This is a performance pilot using the existing v2 form modules. It demonstrates the
new modular and IndexedDB architecture without requiring a server.

Browser security settings can restrict some local-file features. For the best result,
run the folder with a simple local web server:
  Windows: double-click START_LOCAL_SERVER.bat
Then open:
  http://localhost:8080
