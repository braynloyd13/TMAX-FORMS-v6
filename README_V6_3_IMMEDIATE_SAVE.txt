TMAX BIM Suite v6.3 – Immediate Progress Save

This build uses two persistence layers:
1. Immediate synchronous localStorage snapshot after every edit.
2. IndexedDB project backup shortly after the local save.

It also preserves dynamically added table rows and waits for the active module to save before unloading or switching projects.

TEST
1. Start the app using START_LOCAL_SERVER.bat or START_LOCAL_SERVER.command.
2. Open a project module.
3. Enter information and confirm the bottom-right badge says “Progress saved.”
4. Refresh the browser or return to the dashboard and reopen the module.
