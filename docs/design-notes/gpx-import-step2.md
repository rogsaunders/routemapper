# Design note: GPX import Step 2 — save an imported GPX to Stage History

Status: **Draft for approval** · Branch (proposed): `feature/review-save-imported-gpx`

## Goal

Let a user take a GPX opened in Review Mode (Step 1: view-only, in memory) and **keep it**: save it to Stage History, edit its row notes and icons, and export it like any recorded stage (ZIP, roadbook, map PDF, Travel Mode).

## What exists today

- Review Mode opens a GPX read-only. Drawn Rally Navigator routes become one roadbook row per waypoint ("planned-route"); recorded tracks go through turn detection.
- Saved stages live in `localStorage` (`rm_stage:{owner}:{localId}`) and in Supabase `stage_exports` (`local_id`, `meta` jsonb, `payload` jsonb). **No database change is needed**: both are free-form JSON.
- Review's inline editing writes a note/icon back to the waypoint a row is linked to. It refuses rows that aren't tied to a waypoint.

## Why it isn't just a Save button

1. **Exports regenerate the roadbook.** `buildRoutePackage` always rebuilds the roadbook from track + waypoints with the standard engine. For a drawn route (a coarse polyline) that collapses the rows again, as in the original bug (10 rows became 3). Without a fix, a saved import would export wrongly.
2. **Editing needs waypoints.** Drawn-route rows are real waypoints (`gpx-1`, `gpx-2`, …), so they can be edited. Rows detected from a recorded track have no waypoint and can't.
3. **The planned-route generator ignores edits.** It builds notes and icons from geometry only, so edited text would be lost on the next regeneration.

## What to build

1. **Save to History** button in Review, shown for an imported GPX.
   - Small dialog: Trip name, Day, Route name, Stage name, prefilled from the filename.
   - Saves a normal stage: `meta` (including `source: "gpx-import"` and `roadbookMode`), `startGPS`, `trackPoints`, `waypoints` (the rows converted to real waypoints with id, lat/lon, type, iconId, note, distance from start) and the baked roadbook.
   - Writes locally and to Supabase (or the pending queue if offline), the same way End Stage does. After saving, Review switches to the saved copy, which is now editable.
2. **One roadbook function for stored stages**, `generateStageRoadbook(stage)`: planned-route stages use the planned generator, everything else uses the existing engine. Used by `buildRoutePackage` and Review. Normal stages must behave exactly as today.
3. **Planned-route generator honours edits:** a waypoint's note replaces the default text and its icon replaces the default icon; stored distances are kept.
4. **Editing:** no new screen. The existing inline note/icon edit works once the stage is saved.
5. **Plan limits:** a saved import counts as a stage and uses the existing upgrade prompt.
6. **History list:** show a small "Imported" label (optional).
7. **Docs:** User Guide, workflow doc and the Notion pages.

## Not in this step

- Adding, moving or deleting rows or waypoints in an imported stage.
- Editing rows of an imported *recorded* track (they're auto-detected). They save and export fine, but stay read-only until a later "promote row to waypoint" step.
- Importing a GPX straight into Record mode, or merging GPX files.

## Decisions for you

| # | Question | Recommendation |
|---|----------|----------------|
| 1 | Edit scope in this step | Notes and icons only |
| 2 | Free plan (1 saved stage) | An import counts as a stage; free users see the normal upgrade prompt |
| 3 | Waypoint limit (20 on free) | Don't apply it to imports |
| 4 | Recorded-track imports | Allow saving; rows stay read-only for now |
| 5 | Naming | Dialog, prefilled from the filename |

## Files likely to change

`src/review/ReviewMode.jsx`, `src/lib/stageHistory.js` (save helper), `src/roadbook/plannedRoute.js`, new `src/roadbook/stageRoadbook.js`, `src/export/buildRoutePackage.js`, optionally `src/components/StageHistoryPanel.jsx`, plus docs.

## Risks

- `buildRoutePackage` is used by every export. The new function must dispatch only on the planned-route flag, so normal stages are unchanged. Test an ordinary recorded stage before and after.
- Converting rows to waypoints must produce the same shape the exporters already expect.

## Test plan

Use `docs/samples/ClareToMorgan.gpx` (expected 10 rows, distances 0, 40.91, 55.09, 100.19, 143.17, 203.92, 259.42, 311.16, 349.32, 409.22 km).

1. Open, Save to History, reload the app; the stage is in History with all 10 rows.
2. Edit a note and an icon; reopen and confirm both persist.
3. Re-export ZIP: the roadbook, GPX, CSV and `Source/stage.json` show 10 rows and the edited note.
4. Open the exported ZIP in Travel Mode.
5. Export Map PDF from History works.
6. A normal recorded stage exports identically to before.
7. Free account: second saved stage shows the upgrade prompt.
8. Offline save is queued and syncs when back online.
9. Delete the imported stage from History.
