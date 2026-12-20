import { createClient } from "@supabase/supabase-js";
// supabase-js: sign-in and session only. All child data goes through the FastAPI API.
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL ?? "http://localhost", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "missing");
const BASE = (import.meta.env.VITE_API_URL ?? "") + "/api/v1";
const DEMO = import.meta.env.VITE_DEMO_MODE === "true";
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (DEMO) return demoApi<T>(path, init);
  const { data } = await supabase.auth.getSession();
  const res = await fetch(BASE + path, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token ?? ""}`, ...init.headers } });
  if (!res.ok) { const b = await res.json().catch(() => null); throw new Error(b?.error?.message ?? `Request failed (${res.status})`); }
  return res.status === 204 ? (undefined as T) : res.json();
}

// Local-only interface preview. These records are synthetic and must never be
// treated as clinical guidance or sent to a real backend.
function demoApi<T>(path: string, init: RequestInit): Promise<T> {
  const child = { id: "preview-child", nickname: "Aarav" };
  const items: PlanItem[] = [{
    id: "preview-item", activity_id: "preview-activity", title: "Preview activity card",
    minutes: 8, reason: "This sample card is here to preview the app layout.", is_draft: true,
    objective: "Sample text only. Replace this preview with clinician-reviewed library content.",
    materials: ["Example item"], steps: ["Preview step one", "Preview step two"],
    safety_note: "Preview only. This is not an activity recommendation.",
  }];
  let value: unknown;
  if (path === "/me") value = { id: "preview-user", email: "preview@example.test" };
  else if (path === "/children") value = [child];
  else if (path.endsWith("/today")) value = { items, note: "Preview data" };
  else if (path.endsWith("/progress")) value = { summary: "Preview progress screen. No real child data is shown.", skills: [{ skill: "Sample skill label", level: 0.5, attempts: 2 }], flags: ["Sample flag"] };
  else if (path.endsWith("/export")) value = { preview: true, note: "Synthetic preview data" };
  else if (path.endsWith("/plans/generate")) value = { ok: true };
  else if (path.endsWith("/attempts") || path === "/consents") value = { ok: true };
  else if (path === "/children" && init.method === "POST") value = child;
  else if (path.endsWith("/profile") || (path.startsWith("/children/") && init.method === "DELETE")) value = { ok: true };
  else value = {};
  return Promise.resolve(value as T);
}
// TODO(contract): response shapes below are assumptions; align with the OpenAPI schema once M2 freezes.
export type PlanItem = { id: string; activity_id: string; title: string; minutes: number; reason: string; is_draft?: boolean;
  objective?: string; materials?: string[]; steps?: string[]; safety_note?: string };
export type Child = { id: string; nickname: string };
export type Progress = { summary: string; skills: { skill: string; level: number; attempts: number }[]; flags: string[] };
