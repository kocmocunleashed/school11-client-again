"use client";
import { useState } from "react";
import { BookOpen, Clock3, MapPin, Trophy, Users } from "lucide-react";
import type { CourseItem, CourseSection } from "@/types/database";
import { useSiteData } from "./site-data-provider";
import { SchoolCalendar } from "./school-calendar";

function SectionIcon({ icon }: { icon: string | null }) {
  if (icon === "trophy") return <Trophy aria-hidden="true" />;
  if (icon === "users") return <Users aria-hidden="true" />;
  return <BookOpen aria-hidden="true" />;
}

function CourseRow({ item, index }: { item: CourseItem; index: number }) {
  const description = item.full_desc_mn?.trim();
  const hasDescription = description && description !== item.short_desc_mn?.trim();
  const hasInfo = item.teacher_name || item.schedule_mn || item.location_mn;
  const label = <span className="course-label">
    <small>{String(index + 1).padStart(2, "0")}</small>
    <strong>{item.title_mn}</strong>
    {item.short_desc_mn && <em>{item.short_desc_mn}</em>}
  </span>;

  if (!hasDescription && !hasInfo) return <div className="course-summary">{label}</div>;

  return <details open={index === 0}>
    <summary className="course-summary">{label}<b aria-hidden="true">+</b></summary>
    <div>
      {hasDescription && <p>{description}</p>}
      {hasInfo && <ul>
        {item.teacher_name && <li><Users /> Багш: {item.teacher_name}</li>}
        {item.schedule_mn && <li><Clock3 /> {item.schedule_mn}</li>}
        {item.location_mn && <li><MapPin /> {item.location_mn}</li>}
      </ul>}
    </div>
  </details>;
}

function Program({ section }: { section: CourseSection }) {
  const [expanded, setExpanded] = useState(false);
  const items = section.items || [];
  const visible = expanded ? items : items.slice(0, 3);

  return <section id={`course-${section.slug}`}>
    <header><h2>{section.title_mn}</h2>{section.description_mn && <span>{section.description_mn}</span>}</header>
    <div className="course-list">
      {visible.map((item, index) => <CourseRow key={item.id} item={item} index={index} />)}
    </div>
    {items.length > 3 && <button
      className="secondary-button" type="button" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}
    >{expanded ? "Хураах" : "Бүгдийг харуулах"}</button>}
  </section>;
}

export function CourseCatalog() {
  const { courses: sections } = useSiteData();
  const calendarSection = sections.find(section => section.slug === "calendar" || /календар|хуанли/i.test(section.title_mn));
  const programs = sections.filter(section => section !== calendarSection);
  return <>
    <div className="course-sections">
      <section id={`course-${calendarSection?.slug || "calendar"}`}>
        <header><h2>Календар</h2><span>Сорил, тэмцээн, хичээлийн үйл ажиллагаа</span></header>
        <SchoolCalendar />
      </section>
    </div>
    {programs.length > 1 && <nav className="course-index" aria-label="Сургалтын ангилал">
      {programs.map(section => <a href={`#course-${section.slug}`} key={section.id}>
        <SectionIcon icon={section.icon} />
        <span><strong>{section.title_mn}</strong>{section.description_mn && <small>{section.description_mn}</small>}</span>
      </a>)}
    </nav>}
    <div className="course-sections">
      {programs.map(section => <Program section={section} key={section.id} />)}
    </div>
  </>;
}
