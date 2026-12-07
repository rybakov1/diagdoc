"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ChevronDown, Menu, Search, X } from "lucide-react";
import { useWorkspace } from "@/platform/store";

const mainLinks = [
  { href: "/codes/", label: "Коды ошибок" },
  { href: "/symptoms/", label: "Симптомы" },
  { href: "/dashboard/", label: "Индикаторы" },
  { href: "/algorithms/", label: "Алгоритмы" },
];

const materialLinks = [
  { href: "/checks/", label: "Проверки" },
  { href: "/knowledge/", label: "База знаний" },
  { href: "/cases/", label: "Практические случаи" },
  { href: "/guides/", label: "Инструкции" },
  { href: "/brands/", label: "Каталог марок" },
  { href: "/components/", label: "Компоненты" },
  { href: "/pids/", label: "Параметры OBD-II" },
];

const footerLinks = [
  { title: "Справочник", links: [
    ...mainLinks,
    { href: "/codes/peugeot-citroen/", label: "Peugeot и Citroën" },
  ] },
  { title: "Материалы", links: materialLinks },
  { title: "DiagDoc", links: [
    { href: "/editor/", label: "Редактор алгоритмов" },
    { href: "/settings/", label: "Настройки демо" },
    { href: "/diagnosis/", label: "Диагностика" },
    { href: "/about/", label: "О проекте" },
    { href: "/privacy/", label: "Конфиденциальность" },
  ] },
];

function Brand() {
  return (
    <Link href="/" className="brand site-brand" aria-label="DiagDoc — главная">
      <span className="brand-mark"><Activity size={22} strokeWidth={2.5} aria-hidden="true" /></span>
      <span>Diag<span className="site-brand-accent">Doc</span></span>
    </Link>
  );
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, ready } = useWorkspace();
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const materials = useRef<HTMLDetailsElement>(null);
  const menuOpen = menuPath === pathname;
  const profileName = ready && user ? user.name : "Войти в демо";

  function isActive(href: string) {
    if (href === "/codes/") return pathname.startsWith("/codes/") || pathname.startsWith("/references/dtc/");
    if (href === "/symptoms/") return pathname.startsWith("/symptoms/") || pathname.startsWith("/references/symptom/");
    return pathname.startsWith(href);
  }

  function closeMenus() {
    setMenuPath(null);
    if (materials.current) materials.current.open = false;
  }

  return (
    <div className="app-frame">
      <a href="#main-content" className="site-skip">К содержанию</a>
      <header className="site-header" onKeyDown={event => {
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
              <Search size={18} aria-hidden="true" /><span>Поиск</span>
            </Link>
            <button ref={menuButton} type="button" className="site-menu-toggle" aria-controls="site-navigation" aria-expanded={menuOpen}
              onClick={() => menuOpen ? closeMenus() : setMenuPath(pathname)}>
              {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />} Меню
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
            <Link className="site-mobile-link" href="/editor/" onClick={closeMenus} aria-current={isActive("/editor/") ? "page" : undefined}>Редактор алгоритмов</Link>
            <Link className="site-mobile-link" href="/settings/" onClick={closeMenus} aria-current={isActive("/settings/") ? "page" : undefined}>{profileName}</Link>
          </nav>
        </div>
      </header>
      <main id="main-content" className={/^\/(editor|algorithms\/view)(\/|$)/.test(pathname) ? "app-content ym-hide-content" : "app-content"}>{children}</main>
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
            <span>Черновики редактора хранятся в браузере.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
