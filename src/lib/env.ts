type RawEnv = Record<string, string | undefined>;

export type ServerEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  dataDir: string;
};

function requireEnv(raw: RawEnv, key: string): string {
  const value = raw[key];
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  return value;
}

export function readServerEnv(raw: RawEnv = process.env): ServerEnv {
  return {
    supabaseUrl: requireEnv(raw, "NEXT_PUBLIC_SUPABASE_URL"),
    supabaseAnonKey: requireEnv(raw, "NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    dataDir: requireEnv(raw, "DIAGRAM_DATA_DIR"),
  };
}
