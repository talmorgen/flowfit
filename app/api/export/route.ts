import { env } from 'cloudflare:workers';

const ownerKey = 'primary';

function parseJson(value: unknown) {
  if (typeof value !== 'string' || !value) return null;
  try { return JSON.parse(value); } catch { return null; }
}

export async function GET() {
  // Fetch app state (plans, exercise bank, etc.)
  const stateRow = await env.DB.prepare('SELECT plans_json, week_plan_json, matches_json, exercise_bank_json, updated_at FROM app_state WHERE owner_key = ?').bind(ownerKey).first<Record<string, unknown>>();
  
  const state = stateRow ? {
    plans: parseJson(stateRow.plans_json),
    weekPlan: parseJson(stateRow.week_plan_json),
    matches: parseJson(stateRow.matches_json),
    exerciseBank: parseJson(stateRow.exercise_bank_json),
    updatedAt: stateRow.updated_at,
  } : null;

  // Fetch ALL training sets (no limit)
  const trainingSetsResult = await env.DB.prepare('SELECT set_id, workout_id, workout_started_at, plan_id, plan_name, exercise_id, exercise_name, set_number, reps, weight_kg, rpe, notes, performed_at, set_duration_sec FROM training_sets ORDER BY performed_at DESC').all();
  
  // Fetch Garmin activities
  const garminActivitiesResult = await env.DB.prepare('SELECT activity_id, started_at, activity_type, raw_json, updated_at FROM garmin_activities ORDER BY started_at DESC').all();
  
  // Fetch Garmin health data
  const garminHealthResult = await env.DB.prepare('SELECT health_date, raw_json, updated_at FROM garmin_health ORDER BY health_date DESC').all();

  return Response.json({
    ok: true,
    exportedAt: new Date().toISOString(),
    data: {
      appState: state,
      trainingSets: trainingSetsResult.results || [],
      garminActivities: garminActivitiesResult.results || [],
      garminHealth: garminHealthResult.results || [],
    },
  });
}
