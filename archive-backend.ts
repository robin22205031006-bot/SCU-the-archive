/** Public connection defaults for the archive owned by this project. */
export const ARCHIVE_BACKEND = {
  url: "https://csdmkmtfhgxkjmucepjo.supabase.co",
  key: "sb_publishable_sILQFbQTWnkvbDG1BTZ2Cw_0i5HpMIx",
  projectId: "csdmkmtfhgxkjmucepjo",
};

function cleanEnvValue(value: string | undefined, prefixes: string[]): string | undefined {
  if (!value) return undefined;
  let cleaned = value
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
  for (const prefix of prefixes) {
    if (cleaned.startsWith(`${prefix}=`)) {
      cleaned = cleaned
        .slice(prefix.length + 1)
        .trim()
        .replace(/^["']|["']$/g, "")
        .trim();
      break;
    }
  }
  return cleaned || undefined;
}

export function resolveArchiveBackend(env: Record<string, string | undefined>) {
  const url = cleanEnvValue(env["VITE_SUPABASE_URL"], ["VITE_SUPABASE_URL", "SUPABASE_URL"]);
  const key = cleanEnvValue(env["VITE_SUPABASE_PUBLISHABLE_KEY"], [
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_PUBLISHABLE_KEY",
    "VITE_SUPABASE_ANON_KEY",
  ]);
  const projectId = cleanEnvValue(env["VITE_SUPABASE_PROJECT_ID"], [
    "VITE_SUPABASE_PROJECT_ID",
    "SUPABASE_PROJECT_ID",
  ]);
  // Imported configuration belongs to a different archive. Never ship it again.
  if (
    !url ||
    url.includes("placeholder") ||
    url.includes("2c3743b4-a0ff-4079-b412-eba03e4ddcc7") ||
    url.includes("raplydgyiqrxoyxzdpbr")
  ) {
    return ARCHIVE_BACKEND;
  }
  return {
    url: url.replace(/\/+$/, ""),
    key: key || ARCHIVE_BACKEND.key,
    projectId: projectId || ARCHIVE_BACKEND.projectId,
  };
}
