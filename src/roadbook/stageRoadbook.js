// src/roadbook/stageRoadbook.js
//
// One entry point for "build the roadbook for a stage that is already stored".
//
// Most stages are recordings: track + waypoints go through the turn-detection
// engine (generateRoadbook). A stage saved from an imported hand-drawn route
// (e.g. drawn in Rally Navigator) is different — its track is a coarse
// polyline, so turn detection would drop most rows. Those stages carry
// meta.roadbookMode === "planned-route" and their waypoints ARE the rows, so
// they go through generatePlannedRoadbook instead.
//
// Anything regenerating a roadbook from a stored stage (exports, Review) must
// use this rather than calling generateRoadbook directly, or a saved import
// would silently lose its rows. Stages without the flag behave exactly as
// before.

import { generateRoadbook } from "./roadbookEngine";
import { generatePlannedRoadbook } from "./plannedRoute";

export const PLANNED_ROUTE_MODE = "planned-route";

export function generateStageRoadbook(stage, options = {}) {
  if (stage?.meta?.roadbookMode === PLANNED_ROUTE_MODE) {
    return generatePlannedRoadbook({
      trackPoints: stage.trackPoints || [],
      waypoints: stage.waypoints || [],
      meta: stage.meta,
    });
  }
  return generateRoadbook(stage, options);
}
