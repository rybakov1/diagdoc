"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

declare global {
  interface Window {
    ym?: (id: number, method: "hit", url: string, options: { referer: string }) => void;
    diagDocMetrikaPage?: string;
  }
}

export function MetrikaNavigation({ counterId }: { counterId: number }) {
  const pathname = usePathname();

  useEffect(() => {
    const previousPage = window.diagDocMetrikaPage;
    if (!previousPage || !pathname || !window.ym) return;

    const page = window.location.origin + pathname;
    if (page === previousPage) return;

    window.diagDocMetrikaPage = page;
    window.ym(counterId, "hit", page, { referer: previousPage });
  }, [counterId, pathname]);

  return null;
}
