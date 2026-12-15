import anniversaryFacts from "./data/anniversary-facts.json";

export const defaultSiteCopy = {
  intro_title: "Зөвхөн хичээлээс\nилүү ихийг.",
  intro_description: anniversaryFacts.intro,
  about_title: "Уламжлалд тулгуурласан шинэ үеийн сургууль",
  about_description: "1947 онд байгуулагдсан Нийслэлийн 11 дүгээр сургууль нь 6–12-р ангид ерөнхий боловсрол болон төрөлжсөн сургалт явуулдаг.",
  principal_name: "", principal_message: "",
  story_title: "Математик, байгалийн ухааны соёлыг төлөвшүүлэгч хамт олон",
  story_description: "Манай сургууль 1947–1948 оны хичээлийн жилд Улаанбаатар хотын баруун дүүргийн бага сургууль нэртэйгээр 3 багш, 30 гаруй сурагчтай эхэлсэн. 1990 онд физик, математикийн гүнзгийрүүлсэн сургалттай бүрэн дунд сургууль болсон.",
  vision: "Монголын ерөнхий боловсролын шилдэг академик кампус болно.",
  mission: "Мэдлэг, ёс зүй, хамтын ажиллагаатай ирээдүйн манлайлагчдыг бэлтгэнэ.",
};
export type SiteCopy = typeof defaultSiteCopy;
// Keep previously saved text valid when an editor changes other settings.
export const legacySiteCopyKeys = ["hero_line_1", "hero_line_2", "hero_line_3", "hero_description", "join_title"] as const;
export const siteCopyLabels: Record<keyof SiteCopy, string> = {
  intro_title: "Сургуулийн танилцуулгын гарчиг", intro_description: "Сургуулийн танилцуулга",
  about_title: "Бидний тухай: гарчиг", about_description: "Бидний тухай: товч тайлбар",
  principal_name: "Захирлын нэр", principal_message: "Захирлын үг",
  story_title: "Сургуулийн түүх: гарчиг", story_description: "Сургуулийн түүх: дэлгэрэнгүй", vision: "Алсын хараа", mission: "Эрхэм зорилго",
};
