"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Award, GraduationCap, Medal, Microscope, Pause, Play, Star, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { unoptimizedPublicImage } from "@/lib/image-policy";
import type { AchievementYear } from "@/types/database";
import { useSiteData } from "./site-data-provider";
import { useReducedMotion } from "./use-reduced-motion";

function CategoryIcon({ name }: { name: string }) {
  if (name.includes("Төгсөгч")) return <GraduationCap aria-hidden="true" />;
  if (name.includes("Хамт")) return <Users aria-hidden="true" />;
  if (name.includes("Судал")) return <Microscope aria-hidden="true" />;
  return <Medal aria-hidden="true" />;
}

export function AchievementBrowser() {
  const { achievements: years } = useSiteData();
  // Keep the selected year in the first viewport, even before hydration.
  const sorted = useMemo(() => years.toSorted((a, b) => b.year - a.year), [years]);
  const [selected, setSelected] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const reducedMotion = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const index = Math.max(0, sorted.findIndex(year => year.id === selected));
  const active = sorted[index];
  const next = (index + 1) % sorted.length;
  const previous = (index - 1 + sorted.length) % sorted.length;

  useEffect(() => {
    const node = rail.current;
    if (!node || !playing || reducedMotion || sorted.length < 2) return;
    // A year can contain a long article. Only rotate on request and while in view.
    const timer = window.setTimeout(() => setSelected(sorted[next].id), 8000);
    const stop = () => setPlaying(false);
    const observer = new IntersectionObserver(entries => { if (!entries.at(-1)?.isIntersecting) stop(); });
    observer.observe(node);
    document.addEventListener("visibilitychange", stop);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", stop);
    };
  }, [playing, reducedMotion, sorted, next]);

  useEffect(() => {
    const node = rail.current;
    const tab = node?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!node || !tab) return;
    const bounds = tab.getBoundingClientRect();
    const viewport = node.getBoundingClientRect();
    if (bounds.left < viewport.left || bounds.right > viewport.right) {
      node.scrollTo({ left: node.scrollLeft + bounds.left - viewport.left, behavior: reducedMotion ? "instant" : "smooth" });
    }
  }, [active?.id, reducedMotion]);

  const groups = useMemo(() => {
    const map = new Map<string, NonNullable<AchievementYear["achievements"]>>();
    for (const record of active?.achievements || []) {
      const name = record.category?.name_mn || "Амжилт";
      const group = map.get(name);
      if (group) group.push(record);
      else map.set(name, [record]);
    }
    return [...map.entries()];
  }, [active]);

  if (!active) return <p className="empty-state">Амжилтын мэдээлэл удахгүй нэмэгдэнэ.</p>;

  function select(position: number) {
    setPlaying(false);
    setSelected(sorted[position].id);
  }

  return (
    <div className="achievement-browser">
      {sorted.length > 1 && (
        <div className="year-controls">
          <button className="year-playback" type="button" onClick={() => setPlaying(value => !value)}
            aria-label={playing ? "Түр зогсоох — он жилийн гүйлгэлт" : "Тоглуулах — он жилийн гүйлгэлт"}>
            {playing ? <Pause size={18} /> : <Play size={18} />}
            {playing ? "Түр зогсоох" : "Тоглуулах"}
          </button>
          <button type="button" onClick={() => select(previous)} aria-label={`Өмнөх — ${sorted[previous].year} оны амжилт`}><ArrowLeft size={20} /></button>
          <button type="button" onClick={() => select(next)} aria-label={`Дараах — ${sorted[next].year} оны амжилт`}><ArrowRight size={20} /></button>
        </div>
      )}
      <div className="year-index-frame">
        <div className="year-index" ref={rail} role="tablist" aria-label="Амжилтын он сонгох"
          onFocus={() => setPlaying(false)} onPointerDown={() => setPlaying(false)}>
          {sorted.map((year, position) => (
            <button key={year.id} type="button" role="tab" aria-selected={year.id === active.id}
              id={`year-tab-${year.id}`} aria-controls="achievement-panel" tabIndex={year.id === active.id ? 0 : -1}
              onClick={() => select(position)}
              onKeyDown={event => {
                const target = event.key === "ArrowRight" ? next : event.key === "ArrowLeft" ? previous
                  : event.key === "Home" ? 0 : event.key === "End" ? sorted.length - 1 : -1;
                if (target < 0) return;
                event.preventDefault();
                select(target);
                document.getElementById(`year-tab-${sorted[target].id}`)?.focus({ preventScroll: true });
              }}>
              <strong>{year.year}</strong>
              <span>{year.highlight_mn || "Амжилт"}</span>
            </button>
          ))}
        </div>
      </div>
      <article className="achievement-panel" id="achievement-panel" role="tabpanel" aria-labelledby={`year-tab-${active.id}`}
        tabIndex={0} onFocus={() => setPlaying(false)}>
        <div className="achievement-year">
          <span>{active.year}</span>
          {active.is_milestone ? <b><Star size={16} /> Түүхэн үйл явдал</b> : <b><Award size={16} /> Онцлох жил</b>}
        </div>
        <div className="achievement-summary">
          <h2>{active.highlight_mn || "Амжилтын жил"}</h2>
          <span>{active.description_mn}</span>
        </div>
        {active.image_url && (
          <div className="achievement-image">
            <Image src={active.image_url} alt={active.highlight_mn || `${active.year} оны амжилт`} fill
              sizes="(max-width: 1480px) 92vw, 1360px" quality={60} unoptimized={unoptimizedPublicImage(active.image_url)} />
          </div>
        )}
        {groups.length ? (
          <div className="achievement-groups">
            {groups.map(([name, records]) => (
              <section key={name}>
                <h3><CategoryIcon name={name} /> {name}</h3>
                {records.map(record => (
                  <article key={record.id}>
                    <div><h4>{record.title_mn}</h4><p>{record.description_mn}</p></div>
                    {record.image_url && <Image src={record.image_url} alt="" width={96} height={76} unoptimized={unoptimizedPublicImage(record.image_url)} />}
                  </article>
                ))}
              </section>
            ))}
          </div>
        ) : <p className="empty-state">Энэ жилийн дэлгэрэнгүй бүртгэл удахгүй нэмэгдэнэ.</p>}
      </article>
    </div>
  );
}
