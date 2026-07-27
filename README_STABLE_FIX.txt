TMAX BIM Suite v5 – Stable Fix

The main cause of the blank and buggy sections was an undefined tmaxPerf object.
Three startup calls depended on it, so JavaScript stopped before init() could create
the Milestones, BIM Uses, Responsibility Matrix, Model Requirements, Software,
QA/QC, Coordination, and other dynamic content.

Corrections:
- Added a lightweight tmaxPerf compatibility layer before the BEP startup scripts.
- Restored reliable initialization of all original form sections.
- Removed accumulated duplicate patch scripts and old competing print scripts.
- Removed the unused Google Identity client.
- Retained local Import JSON and Export JSON.
- Retained the portrait report engine.
- Added stable Add/Remove controls for milestones, BIM uses, BIM responsibilities,
  and model element rows.
- Added LOD 350.
- Validated every local JavaScript file using Node syntax checks.
