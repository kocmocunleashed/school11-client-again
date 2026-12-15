import { createClient } from "../supabase/server";
import type { Teacher } from "../../types/database";
import { teachersPublicSelect } from "./public-selects";

export async function getAllTeachers(): Promise<Teacher[]> {
  try {
    const supabase = createClient("teachers");
    const { data, error } = await supabase
      .from("teachers")
      .select(teachersPublicSelect)
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) throw error;
    return (data || []) as Teacher[];
  } catch (error) {
    console.error("Error fetching teachers:", error);
    throw error;
  }
}
