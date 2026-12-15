"use client";

import Image from "next/image";
import { unoptimizedPublicImage } from "@/lib/image-policy";
import { CalendarDays, X } from "lucide-react";
import { memo, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useSiteData } from "./site-data-provider";
import type { NewsSummary } from "@/lib/public-page-data";
import { NewsArticleBody } from "./news-article-body";
import { SiteDialog } from "./site-dialog";
import { AnniversaryMark } from "./school-brand";
import "@/styles/news.css";

const mongolianMonths = ["нэгдүгээр", "хоёрдугаар", "гуравдугаар", "дөрөвдүгээр", "тавдугаар", "зургадугаар", "долдугаар", "наймдугаар", "есдүгээр", "аравдугаар", "арван нэгдүгээр", "арван хоёрдугаар"];
type NewsSort = "newest" | "oldest" | "featured";

function newsCategoryId(item: NewsSummary) {
  return item.category?.id || "uncategorized";
}

function dateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.getUTCFullYear()} оны ${mongolianMonths[date.getUTCMonth()]} сарын ${date.getUTCDate()}`;
}

function Cover({ item }: { item: NewsSummary }) {
  if (item.cover_image_url) {
    return <Image src={item.cover_image_url} alt="" fill sizes="(max-width: 700px) 91vw, (max-width: 980px) 45vw, 440px" quality={60} unoptimized={unoptimizedPublicImage(item.cover_image_url)} />;
  }
  const slug = item.category?.slug;
  return (
    <div className={`news-art news-art-${slug || "event"}`} aria-hidden="true">
      {slug === "olympiad" ? "∑" : slug === "club" ? "✳" : <AnniversaryMark />}
    </div>
  );
}

const newsBatchSize = 12;

type NewsCardProps = { item: NewsSummary; home: boolean; onRead: (id: string) => void };

const NewsCard = memo(function NewsCard({ item, home, onRead }: NewsCardProps) {
  return (
    <article className="news-card">
      <div className="news-cover"><Cover item={item} /></div>
      <div className="news-copy">
        <div className="news-meta">
          <span className="news-category">{item.category?.name_mn || "Мэдээ"}</span>
          <span className="news-date"><CalendarDays size={15} aria-hidden="true" /> {dateLabel(item.published_at)}</span>
        </div>
        {home ? <h3>{item.title_mn}</h3> : <h2>{item.title_mn}</h2>}
        {item.excerpt_mn && <p>{item.excerpt_mn}</p>}
        <button type="button" className="text-action" onClick={() => onRead(item.id)}
          aria-label={`Дэлгэрэнгүй унших — ${item.title_mn}`}>Дэлгэрэнгүй унших <span aria-hidden="true">→</span></button>
      </div>
    </article>
  );
});

function NewsGrid({ listId, items, home, onRead }: {
  listId: string;
  items: NewsSummary[];
  home: boolean;
  onRead: (id: string) => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(newsBatchSize);
  useLayoutEffect(() => {
    // Keep keyboard users at the first new article when the button moves or disappears.
    if (limit > newsBatchSize) grid.current?.children[limit - newsBatchSize]?.querySelector("button")?.focus();
  }, [limit]);

  return (
    <>
      <div ref={grid} id={listId} className="news-layout">
        {items.slice(0, limit).map(item => <NewsCard key={item.id} item={item} home={home} onRead={onRead} />)}
      </div>
      {items.length > limit && (
        <button type="button" className="secondary-button news-more" aria-controls={listId}
          onClick={() => setLimit(limit + newsBatchSize)}>Цааш үзэх</button>
      )}
    </>
  );
}

export function NewsBrowser({ home = false }: { home?: boolean }) {
  const { news: feedItems, preview } = useSiteData();
  const [selectedId, setSelected] = useState<string | null>(null);
  const selected = feedItems.find(item => item.id === selectedId) || null;
  const [sort, setSort] = useState<NewsSort>("newest");
  const [categoryId, setCategoryId] = useState("all");
  const categories = useMemo(() => {
    if (home) return [];
    const names = new Map<string, string>();
    for (const item of feedItems) names.set(newsCategoryId(item), item.category?.name_mn || "Ангилалгүй");
    return Array.from(names, ([id, name]) => ({ id, name })).toSorted((first, second) => first.name.localeCompare(second.name, "mn"));
  }, [feedItems, home]);
  const activeCategory = categories.some(category => category.id === categoryId) ? categoryId : "all";
  const titleId = useId();
  const sortId = useId();
  const categorySelectId = useId();
  const listId = `${sortId}-list`;
  const visible = useMemo(() => {
    if (home) return feedItems;
    const filtered = activeCategory === "all" ? feedItems : feedItems.filter(item => newsCategoryId(item) === activeCategory);
    return filtered.toSorted((first, second) => {
      const featuredOrder = Number(second.is_featured) - Number(first.is_featured);
      if (sort === "featured" && featuredOrder) return featuredOrder;
      const firstDate = Date.parse(first.published_at);
      const secondDate = Date.parse(second.published_at);
      const firstHasDate = Number.isFinite(firstDate);
      const secondHasDate = Number.isFinite(secondDate);
      if (firstHasDate !== secondHasDate) return firstHasDate ? -1 : 1;
      const dateOrder = firstHasDate ? secondDate - firstDate : 0;
      return (sort === "oldest" ? -dateOrder : dateOrder) || first.id.localeCompare(second.id);
    });
  }, [feedItems, home, sort, activeCategory]);

  return (
    <>
      {!home && feedItems.length > 0 && <div className="news-toolbar">
        <p role="status">Нийт {visible.length} мэдээ</p>
        <div className="news-filters">
          {categories.length > 1 && <div className="news-filter">
            <label htmlFor={categorySelectId}>Ангилал</label>
            <select id={categorySelectId} value={activeCategory} aria-controls={listId} onChange={event => setCategoryId(event.target.value)}>
              <option value="all">Бүх ангилал</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </div>}
          <div className="news-sort">
            <label htmlFor={sortId}>Эрэмбэлэх</label>
            <select id={sortId} value={sort} aria-controls={listId} onChange={event => setSort(event.target.value as NewsSort)}>
              <option value="newest">Шинэ нь эхэндээ</option>
              <option value="oldest">Хуучин нь эхэндээ</option>
              <option value="featured">Онцлох нь эхэндээ</option>
            </select>
          </div>
        </div>
      </div>}
      {!feedItems.length && <p className="empty-state">Мэдээ хараахан нийтлэгдээгүй байна.</p>}
      <NewsGrid key={`${sort}-${activeCategory}`} listId={listId} items={visible} home={home} onRead={setSelected} />
      {selected && (
        <SiteDialog className="news-dialog" aria-labelledby={titleId} onDismiss={() => setSelected(null)}>
          <button className="dialog-close" type="button" onClick={() => setSelected(null)} aria-label="Мэдээ хаах"><X /></button>
          <div className="dialog-image"><Cover item={selected} /></div>
          <div className="dialog-copy">
            <p className="news-category">{selected.category?.name_mn || "Мэдээ"}</p>
            <p className="news-date">{dateLabel(selected.published_at)} · {selected.read_time_min || 3} минут</p>
            <h2 id={titleId}>{selected.title_mn}</h2>
            <p className="dialog-author [border-bottom:1px_solid_var(--line)] text-school-muted text-[.86rem] mt-5 pb-5">{selected.author_name}{selected.author_role ? ` · ${selected.author_role}` : ""}</p>
            <NewsArticleBody summary={selected} preview={preview} />
            {selected.tags.length > 0 && <div className="tag-list">{selected.tags.map(tag => <span key={tag}>{tag}</span>)}</div>}
          </div>
        </SiteDialog>
      )}
    </>
  );
}
