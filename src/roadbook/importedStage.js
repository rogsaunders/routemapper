// src/roadbook/importedStage.js
//
// Turn a GPX opened in Review Mode (view-only, in memory) into a normal saved
// stage: { meta, startGPS, trackPoints, waypoints, roadbook, local_id, … } —
// the same shape Record produces at End Stage, so History, Review editing,
// the export ZIP and Travel Mode all treat it like any other stage.
//
// Two flavours, chosen by how the roadbook was built on import:
//   • planned-route (hand-drawn route) — every roadbook row becomes a real
//     waypoint (id, position, note, icon, distance). meta.roadbookMode is set
//     so the roadbook is always rebuilt from those waypoints (see
//     stageRoadbook.js) and the user's edits to notes/icons survive.
//   • detected (a dense recorded track) — turn detection is used as for a
//     live recording; only the Start waypoint is added, as Record does.

import { generateStageRoadbook, PLANNED_ROUTE_MODE } from "./stageRoadbook";

function newLocalId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `gpx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function startWaypoint(id, lat, lon) {
  return {
    id,
    lat,
    lon,
    kind: "start",
    poi: "START",
    type: "control",
    iconId: "start",
    distanceFromStartM: 0,
  };
}

// Planned-route rows → saved waypoints, in route order.
function waypointsFromPlannedRows(rows) {
  return rows.map((r, i) => {
    const id = r.linkedWaypointIds?.[0] ?? `gpx-${i + 1}`;
    if (r.eventType === "start" || i === 0) {
      return startWaypoint(id, r.lat, r.lon);
    }
    const isFinish = r.eventType === "finish";
    return {
      id,
      lat: r.lat,
      lon: r.lon,
      type: isFinish ? "control" : "nav",
      iconId: r.icon,
      poi: r.notes || "",
      distanceFromStartM: Math.round(r.kmTotal * 1000),
    };
  });
}

/**
 * @param {object} imported   Review's importedStage: { trackPoints, startGPS,
 *                            importedRoadbook }
 * @param {object} identity   { tripName, dayNumber, routeName, stageName }
 * @param {Date}   [now]
 * @returns {object} a stage ready to save (roadbook baked in)
 */
export function buildStageFromImport(imported, identity, now = new Date()) {
  const trackPoints = imported.trackPoints || [];
  const startGPS = imported.startGPS ?? trackPoints[0] ?? null;
  const planned = imported.importedRoadbook?.config?.mode === PLANNED_ROUTE_MODE;
  const localId = newLocalId();
  const iso = now.toISOString();

  const waypoints = planned
    ? waypointsFromPlannedRows(imported.importedRoadbook.rows)
    : startGPS
      ? [startWaypoint(`gpx-start-${localId}`, Number(startGPS.lat), Number(startGPS.lon))]
      : [];

  const last = trackPoints[trackPoints.length - 1];
  const totalDistanceM =
    last?.distanceFromStartM ??
    (planned
      ? Math.round(
          (imported.importedRoadbook.rows.at(-1)?.kmTotal ?? 0) * 1000,
        )
      : 0);

  const dayNumber = Number.isFinite(Number(identity.dayNumber))
    ? Number(identity.dayNumber)
    : 1;
  const routeName = String(identity.routeName || "").trim();
  const stageName = String(identity.stageName || "").trim() || "Stage 1";

  const stage = {
    meta: {
      appName: "RouteMapper",
      appVersion: "1.0.0",
      tripName: String(identity.tripName || "").trim() || "Imported GPX",
      dayNumber,
      routeNumber: 1,
      routeName,
      stageNumber: 1,
      stageName,
      startedAt: iso,
      endedAt: iso,
      local_id: localId,
      source: "gpx-import",
      ...(planned ? { roadbookMode: PLANNED_ROUTE_MODE } : {}),
      waypointCount: waypoints.length,
      totalDistanceM,
    },
    startGPS,
    trackPoints,
    waypoints,
    routePoints: [],
    roadbook: null,
    local_id: localId,
    created_at: iso,
  };

  // Bake the roadbook the same way every later regeneration will.
  stage.roadbook = generateStageRoadbook(stage);
  return stage;
}
