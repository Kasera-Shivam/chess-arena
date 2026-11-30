const rawFrontendUrl = process.env.FRONTEND_URL;

if (!rawFrontendUrl) {
  console.error("❌ FRONTEND_URL environment variable is missing!");
  process.exit(1);
}

// Remove a trailing slash if present
export const FRONTEND_URL = rawFrontendUrl.replace(/\/$/, "");
export const PORT = Number(process.env.PORT) || 4000;

// Supported time controls (minutes per side)
export const ALLOWED_TIME_CONTROLS = [5, 10, 30];
export const DEFAULT_TIME_CONTROL = 10;

/** Returns a valid time control in minutes, falling back to the default. */
export function parseTimeControl(value: unknown): number {
  const minutes = Number(value);
  return ALLOWED_TIME_CONTROLS.includes(minutes) ? minutes : DEFAULT_TIME_CONTROL;
}
export const DISCONNECT_GRACE_MS = 30 * 1000; // 30 seconds reconnect window
export const FINISHED_ROOM_TTL_MS = 5 * 60 * 1000; // delete finished rooms after 5 min
export const WAITING_ROOM_TTL_MS = 30 * 60 * 1000; // delete waiting rooms after 30 min if nobody joins
