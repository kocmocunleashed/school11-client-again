"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Medal, Pause, Play, Search } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { unoptimizedPublicImage } from "@/lib/image-policy";
import { latestHallYear } from "@/lib/hall-highlights";
import { createVisibleAnimation } from "@/lib/visible-animation";
import type { HallProfile } from "@/lib/public-page-data";
import { useSiteData } from "./site-data-provider";
import { useReducedMotion } from "./use-reduced-motion";

// Five cards fill even the widest rail. Smaller screens fetch the rest as needed.
const batchSize = 5;
const scopes = [["all", "Бүгд"], ["international", "Олон улс"], ["national", "Улс"]] as const;

function MedalList({ medals }: { medals: HallProfile["medals"] }) {
  return <ul>{medals.map(({ competition, medal, year }, index) => {
    const tone = /алт/i.test(medal) ? "gold" : /мөнгө/i.test(medal) ? "silver" : "bronze";
    return <li key={index}>
      <Medal aria-hidden="true" className={`medal-${tone}`} size={19} />
      <span><strong>{competition} · {medal}</strong><small>{/\d{4}/.test(year) ? year : "Он тэмдэглээгүй"}</small></span>
    </li>;
  })}</ul>;
}

const HonoreeCard = memo(function HonoreeCard({ person }: { person: HallProfile }) {
  const [failed, setFailed] = useState<string | null>(null);
  const medals = person.medals.toSorted((a, b) => Number(b.year.match(/\d{4}/g)?.at(-1) || 0) - Number(a.year.match(/\d{4}/g)?.at(-1) || 0));
  const latest = latestHallYear(person);
  return <article className="honoree-card">
    <div className="honoree-photo">
      {person.photo && person.photo !== failed
        ? <Image src={person.photo} alt={person.name} width={282} height={250} fetchPriority="low"
            unoptimized={unoptimizedPublicImage(person.photo)} onError={() => setFailed(person.photo)} />
        : <span className="honoree-initials" aria-hidden="true">{person.name.split(/[.\s]+/).filter(Boolean).map(part => part[0]).slice(0, 2).join("")}</span>}
      <span className="honoree-level">{person.scope === "international" ? "Олон улс" : "Улс"}</span>
      {latest > 0 && <span className="honoree-year">{latest}</span>}
    </div>
    <div className="honoree-copy">
      <h3>{person.name}</h3>
      <MedalList medals={medals.slice(0, 3)} />
      {medals.length > 3 && <details className="honoree-more">
        <summary>+{medals.length - 3} бусад амжилт</summary>
        <MedalList medals={medals.slice(3)} />
      </details>}
    </div>
  </article>;
});

export function HallOfFame() {
  const { hallOfFame: records } = useSiteData();
  const [scope, setScope] = useState("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(batchSize);
  const [playing, setPlaying] = useState(true);
  const reducedMotion = useReducedMotion();
  const rail = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const motion = useRef<ReturnType<typeof createVisibleAnimation> | null>(null);
  const hovered = useRef(false);
  const focused = useRef(false);

  // Search the entire archive, including cards beyond the rendered batch.
  const index = useMemo(() => records.map(person => ({
    person,
    text: [person.name, ...person.medals.map(m => `${m.competition} ${m.medal} ${m.year}`)].join(" ").toLocaleLowerCase("mn-MN"),
  })), [records]);
  const search = query.trim().toLocaleLowerCase("mn-MN");
  const filtered = useMemo(() => index.filter(({ person, text }) =>
    (scope === "all" || person.scope === scope) && text.includes(search)
  ), [index, scope, search]);

  useEffect(() => {
    const button = more.current;
    if (!button || !window.IntersectionObserver) return;
    // Clearing a filter and immediately scrolling can queue both a hide and a
    // reveal in one callback. Use the latest state and never move a focused button.
    const observer = new IntersectionObserver(entries => {
      if (entries.at(-1)?.isIntersecting && document.activeElement !== button) setLimit(limit + batchSize);
    }, { root: rail.current, rootMargin: "0px 250px" });
    observer.observe(button);
    return () => observer.disconnect();
  }, [filtered, limit]);

  useEffect(() => {
    const node = rail.current;
    if (!node || !playing || reducedMotion || filtered.length < 2 || !window.IntersectionObserver) return;
    let position = node.scrollLeft;
    const animation = createVisibleAnimation(elapsed => {
      const max = node.scrollWidth - node.clientWidth;
      if (max > 1) {
        position += elapsed * 0.025;
        node.scrollLeft = position;
        if (position >= max - 1) { setPlaying(false); return false; }
      }
      return true;
    }, () => { position = node.scrollLeft; });
    motion.current = animation;
    const onVisibility = () => animation.setDocumentVisible(!document.hidden);
    onVisibility();
    animation.setPaused(hovered.current || focused.current);
    const observer = new IntersectionObserver(entries => animation.setInView(!!entries.at(-1)?.isIntersecting));
    observer.observe(node);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      animation.dispose();
      motion.current = null;
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [playing, reducedMotion, filtered.length]);

  function resetRail() {
    setPlaying(false);
    setLimit(batchSize);
    if (rail.current) rail.current.scrollLeft = 0;
  }

  function step(direction: number) {
    setPlaying(false);
    const node = rail.current;
    if (!node) return;
    const first = node.children[0] as HTMLElement;
    const second = node.children[1] as HTMLElement | undefined;
    if (second) node.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft), behavior: reducedMotion ? "instant" : "smooth" });
  }

  function toggle() {
    if (!playing && rail.current && rail.current.scrollLeft >= rail.current.scrollWidth - rail.current.clientWidth - 2) rail.current.scrollLeft = 0;
    setPlaying(value => !value);
  }

  if (!records.length) return (
    <section id="hall-of-fame" className="hall-section hall-heading">
      <h2>Хүндэт самбар</h2>
      <p>Медальт сурагчдын мэдээлэл хараахан нийтлэгдээгүй байна.</p>
    </section>
  );

  return <section className="hall-section" id="hall-of-fame" aria-labelledby="hall-title">
    <div className="hall-heading">
      <h2 id="hall-title">Хүндэт самбар</h2>
      <p>Олимпиадын медальт сурагчид</p>
    </div>
    <div className="hall-tools">
      <div className="hall-filters" role="group" aria-label="Олимпиадын түвшин">
        {scopes.map(([value, label]) => <button type="button" aria-pressed={scope === value} key={value}
          onClick={() => { setScope(value); resetRail(); }}>{label}</button>)}
      </div>
      <label className="hall-search">
        <Search size={18} aria-hidden="true" />
        <input type="search" aria-label="Нэр, олимпиад, оноор хайх" placeholder="Нэр, олимпиад, он…" value={query}
          onChange={event => { setQuery(event.target.value); resetRail(); }} />
      </label>
      <span className="hall-count" aria-live="polite">{filtered.length} бүртгэл</span>
    </div>
    {filtered.length > 1 && <div className="hall-controls">
      <button type="button" className="hall-pause" onClick={toggle}
        aria-label={playing ? "Түр зогсоох — сурагчдын гүйлгэлт" : "Үргэлжлүүлэх — сурагчдын гүйлгэлт"}>
        {playing ? <Pause size={16} /> : <Play size={16} />}<span>{playing ? "Түр зогсоох" : "Үргэлжлүүлэх"}</span>
      </button>
      <button type="button" onClick={() => step(-1)} aria-label="Өмнөх сурагчид"><ArrowLeft size={20} /></button>
      <button type="button" onClick={() => step(1)} aria-label="Дараах сурагчид"><ArrowRight size={20} /></button>
    </div>}
    {filtered.length ? <div className="honoree-rail" ref={rail} tabIndex={0} role="region" aria-label="Медальт сурагчдын гүйлгэх жагсаалт"
      onMouseEnter={() => { hovered.current = true; motion.current?.setPaused(true); }}
      onMouseLeave={() => { hovered.current = false; motion.current?.setPaused(focused.current); }}
      onFocus={() => { focused.current = true; motion.current?.setPaused(true); }}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) focused.current = false; motion.current?.setPaused(hovered.current || focused.current); }}
      onPointerDown={() => setPlaying(false)}
      onWheel={() => setPlaying(false)}
      onKeyDown={event => {
        if (event.target === event.currentTarget && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
          event.preventDefault();
          step(event.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      {filtered.slice(0, limit).map(({ person }) => <HonoreeCard key={person.id} person={person} />)}
      {limit < filtered.length && <button className="hall-more" type="button" ref={more}
        onClick={() => {
          rail.current?.focus({ preventScroll: true });
          setLimit(limit + batchSize);
        }}>Цааш үзэх <ArrowRight size={18} /></button>}
    </div> : <p className="hall-empty p-[35px] [border:1px_solid_#79849a] text-[14px]">Тохирох нэр олдсонгүй. Өөр нэр, олимпиад эсвэл оноор хайна уу.</p>}
  </section>;
}
