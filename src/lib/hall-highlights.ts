import type { HallRecord } from "@/types/database";

export const latestHallYear = (person: Pick<HallRecord, "medals">) => Math.max(0, ...person.medals.flatMap(medal => (medal.year.match(/\d{4}/g) || []).map(Number)));
export const compareHallRecords = (a: HallRecord, b: HallRecord) => a.display_order - b.display_order || latestHallYear(b) - latestHallYear(a) || a.name.localeCompare(b.name, "mn-MN");
