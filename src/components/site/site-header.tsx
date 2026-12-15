"use client";

import { SiteLink } from "./site-link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { admissionsLink, allLinks, mainLinks } from "./navigation";
import { SchoolBrand } from "./school-brand";
import { SiteDialog } from "./site-dialog";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const closeMenu = () => setOpen(false);
  const [applyHref, applyLabel] = admissionsLink;

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 981px)");
    desktop.addEventListener("change", closeMenu);
    return () => desktop.removeEventListener("change", closeMenu);
  }, [open]);

  const renderLink = ([href, label]: typeof allLinks[number]) => {
    const current = pathname === href;
    return (
      <SiteLink key={href} href={href} aria-current={current ? "page" : undefined} onClick={current ? closeMenu : undefined}>
        {label}
      </SiteLink>
    );
  };

  return (
    <header className="site-header">
      <div className="header-inner">
        <SchoolBrand eager />
        <nav className="desktop-nav" aria-label="Үндсэн цэс">{mainLinks.map(renderLink)}</nav>
        <SiteLink className="header-apply" aria-current={pathname === applyHref ? "page" : undefined} href={applyHref}>
          {applyLabel} <ArrowUpRight size={20} aria-hidden="true" />
        </SiteLink>
        <button className="menu-button" type="button" onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" aria-label="Цэс нээх"><Menu /></button>
      </div>
      {open && (
        <SiteDialog className="mobile-nav" aria-label="Үндсэн цэс" onDismiss={closeMenu}>
          <div className="header-inner">
            <button className="menu-button" type="button" onClick={closeMenu} aria-label="Цэс хаах"><X /></button>
            <SchoolBrand onClick={pathname === "/" ? closeMenu : undefined} />
          </div>
          <nav aria-label="Гар утасны үндсэн цэс">{allLinks.map(renderLink)}</nav>
        </SiteDialog>
      )}
    </header>
  );
}
