"use client";

import Image from "next/image";
import { unoptimizedPublicImage } from "@/lib/image-policy";
import { useSiteData } from "./site-data-provider";
import "@/styles/management-notes.css";

export function TeachersGallery() {
  const { teachers } = useSiteData();
  if (!teachers.length) return null;

  return (
    <section className="management" aria-labelledby="management-heading">
      <h2 id="management-heading">Удирдлагын баг</h2>
      <div className="management-grid">
        {teachers.map(person => (
          <article key={person.id}>
            {person.photo_url && (
              <div className="management-photo">
                <Image src={person.photo_url} alt={person.name_mn} fill
                  sizes="(max-width: 540px) 90vw, (max-width: 1000px) 45vw, 25vw"
                  unoptimized={unoptimizedPublicImage(person.photo_url)} />
              </div>
            )}
            <h3>{person.name_mn}</h3>
            <p className="management-role">{person.subject_mn}</p>
            {person.bio_mn && <p>{person.bio_mn}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
