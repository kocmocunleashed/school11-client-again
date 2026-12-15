export const mainLinks = [
  ["/", "Нүүр"],
  ["/about", "Бидний тухай"],
  ["/courses", "Сургалт"],
  ["/achievements", "Амжилт"],
  ["/news", "Мэдээ"],
] as const;
export const admissionsLink = ["/apply", "Элсэлт"] as const;
export const allLinks = [...mainLinks, admissionsLink];
