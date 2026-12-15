import { Award, BookOpen, CalendarDays, FileText, History, Home, Medal, Mic, Newspaper, Settings, Users } from "lucide-react";

export const adminNav = [
  ["dashboard", Home, "Удирдлагын самбар"],
  ["news", Newspaper, "Мэдээ"],
  ["teachers", Users, "Удирдлагын баг"],
  ["calendar", CalendarDays, "Календар"],
  ["landing-timeline", History, "Нүүр хуудасны түүх"],
  ["podcasts", Mic, "Подкаст"],
  ["achievements", Award, "Амжилт"],
  ["hall-of-fame", Medal, "Хүндэт самбар"],
  ["courses", BookOpen, "Сургалт"],
  ["applications", FileText, "Элсэлтийн код"],
  ["settings", Settings, "Сургуулийн тохиргоо"],
] as const;

export type AdminPage = typeof adminNav[number][0];

export function isAdminSection(value: string): value is Exclude<AdminPage, "dashboard"> {
  return value !== "dashboard" && adminNav.some(([id]) => id === value);
}
