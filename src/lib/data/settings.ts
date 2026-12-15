import { createClient } from "../supabase/server";
import type { SchoolSettings } from "../../types/database";

import { fallbackSettings } from "../content";

export async function getSchoolSettings(): Promise<SchoolSettings> {
  try {
    const supabase = createClient("settings");
    const { data, error } = await supabase.from("school_settings").select("*").limit(1).single();

    if (error) throw error;
    return (data || fallbackSettings) as SchoolSettings;
  } catch (error) {
    console.error("Error fetching school settings:", error);
    throw error;
  }
}
