import { createClient } from "@supabase/supabase-js";

// Same Supabase project the original Ev Garden app used.
export const supabase = createClient(
  "https://jijmnfnttfdtowhhkacc.supabase.co",
  "sb_publishable_GPznq5F8fm0KZfGCSPK0pA_6xmmNQTr",
);

export const ADMIN_EMAIL = "nihalev111@gmail.com";
