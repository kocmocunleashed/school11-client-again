import { noStoreJson } from "./http";

export async function newsDetailHandler(id: string) {
  if (!id || id.length > 200) return noStoreJson({ error: "Мэдээ олдсонгүй." }, { status: 404 });
  try {
    const { getNewsArticle } = await import("../site-data");
    const article = await getNewsArticle(id);
    if (!article) return noStoreJson({ error: "Мэдээ олдсонгүй." }, { status: 404 });
    return noStoreJson(article);
  } catch (error) {
    console.error("News detail fetch failed:", error);
    return noStoreJson({ error: "Мэдээг одоогоор ачаалж чадсангүй." }, { status: 503 });
  }
}
