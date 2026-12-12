"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Menu, Search, X } from "lucide-react";

const mainLinks = [
  { href: "/codes/", label: "Коды ошибок" },
  { href: "/symptoms/", label: "Симптомы" },
  { href: "/dashboard/", label: "Индикаторы" },
  { href: "/brands/", label: "Марки авто" },
];

const materialLinks = [
  { href: "/guides/", label: "Инструкции" },
  { href: "/components/", label: "Компоненты" },
  { href: "/pids/", label: "Параметры OBD-II" },
  { href: "/algorithms/", label: "Алгоритмы" },
  { href: "/checks/", label: "Проверки" },
  { href: "/knowledge/", label: "База знаний" },
  { href: "/cases/", label: "Практические случаи" },
];

const footerLinks = [
  { title: "Справочник", links: [
    ...mainLinks,
    { href: "/codes/peugeot-citroen/", label: "Peugeot и Citroën" },
  ] },
  { title: "Материалы", links: materialLinks },
  { title: "DiagDoc", links: [
    { href: "/about/", label: "О проекте" },
    { href: "/privacy/", label: "Конфиденциальность" },
  ] },
];

function Brand() {
  return (
    <Link href="/" className="brand site-brand" aria-label="DiagDoc — главная">
      <svg width="40" height="36" viewBox="0 0 40 36" fill="none" aria-hidden="true">
        <path d="M4.6 28A17 17 0 0 1 28 5.9M35.4 28A17 17 0 0 0 35 13" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        <path d="M34.8 3.4 23.9 24.7a4.5 4.5 0 1 1-7.3-5.2Z" fill="currentColor"/>
      </svg>
      <span>DiagDoc</span>
    </Link>
  );
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const header = useRef<HTMLElement>(null);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const materials = useRef<HTMLDetailsElement>(null);
  const menuOpen = menuPath === pathname;

  function isActive(href: string) {
    if (href === "/codes/") return pathname.startsWith("/codes/") || pathname.startsWith("/references/dtc/");
    if (href === "/symptoms/") return pathname.startsWith("/symptoms/") || pathname.startsWith("/references/symptom/");
    return pathname.startsWith(href);
  }

  function closeMenus() {
    setMenuPath(null);
    if (materials.current) materials.current.open = false;
  }

  useEffect(() => {
    function dismiss(event: Event) {
      if (!header.current?.contains(event.target as Node)) closeMenus();
    }
    function searchShortcut(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.altKey || event.metaKey ||
          (event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      closeMenus();
      const input = document.getElementById("diagnostic-query");
      if (input) input.focus();
      else router.push("/search/");
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", searchShortcut);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", searchShortcut);
    };
  }, [router]);

  return (
    <div className="app-frame">
      <a href="#main-content" className="site-skip">К содержанию</a>
      <header ref={header} className="site-header" onKeyDown={event => {
        if (event.key !== "Escape") return;
        if (materials.current?.open) {
          materials.current.open = false;
          materials.current.querySelector("summary")?.focus();
        } else if (menuOpen) {
          closeMenus();
          menuButton.current?.focus();
        }
      }}>
        <div className="site-container site-header-inner">
          <Brand />
          <div className="site-header-actions">
            <Link href="/search/" className="site-header-search" aria-label="Поиск по сайту" aria-current={pathname === "/search/" ? "page" : undefined} onClick={closeMenus}>
              <Search size={19} aria-hidden="true" /><span>Поиск</span><kbd aria-hidden="true">/</kbd>
            </Link>
            <button ref={menuButton} type="button" className="site-menu-toggle" aria-controls="site-navigation" aria-expanded={menuOpen}
              onClick={() => menuOpen ? closeMenus() : setMenuPath(pathname)}>
              {menuOpen ? <X size={23} aria-hidden="true" /> : <Menu size={23} aria-hidden="true" />} <span className="site-visually-hidden">Меню</span>
            </button>
          </div>
          <nav id="site-navigation" aria-label="Основное меню" className={`site-nav${menuOpen ? " is-open" : ""}`}>
            {mainLinks.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : isActive(href) ? "true" : undefined}
                className={isActive(href) ? "active" : undefined} onClick={closeMenus}>{label}</Link>
            ))}
            <details className="site-materials" ref={materials}>
              <summary className={materialLinks.some(({ href }) => isActive(href)) ? "active" : undefined}>
                Материалы <ChevronDown size={16} aria-hidden="true" />
              </summary>
              <div className="site-materials-list">
                {materialLinks.map(({href, label}) => <Link key={href} href={href} onClick={closeMenus}
                  aria-current={pathname === href ? "page" : isActive(href) ? "true" : undefined}>{label}</Link>)}
              </div>
            </details>
          </nav>
        </div>
      </header>
      <main id="main-content" className={/^\/(editor|settings|algorithms\/view)(\/|$)/.test(pathname) ? "app-content ym-hide-content" : "app-content"}>{children}</main>
      <footer className="site-footer">
        <div className="site-container">
          <div className="site-footer-grid">
            <div className="site-footer-intro">
              <Brand />
            </div>
            {footerLinks.map(group => (
              <nav key={group.title} aria-label={group.title + " — подвал"} className="site-footer-links">
                <h2>{group.title}</h2>
                {group.links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
              </nav>
            ))}
          </div>
          <div className="site-footer-bottom">
            <span>© {new Date().getFullYear()} DiagDoc</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
