"use client";

import { useEffect, useId } from "react";
import { usePathname } from "next/navigation";
import { adBlocks, type AdPlacement } from "@/lib/ads";

type YandexContext = { AdvManager: { render: (options: { blockId: string; renderTo: string }) => void } };
declare global {
  interface Window { yaContextCb?: (() => void)[]; Ya?: { Context: YandexContext } }
}

export function AdSlot({ placement }: { placement: AdPlacement }) {
  const blockId = adBlocks[placement];
  const pathname = usePathname();
  const containerId = `yandex_rtb_${placement}_${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    if (!blockId) return;
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = "";
    window.yaContextCb = window.yaContextCb || [];
    window.yaContextCb.push(() => window.Ya?.Context.AdvManager.render({ blockId, renderTo: containerId }));
  }, [blockId, containerId, pathname]);

  if (!blockId) return null;
  return <aside className={`ad-slot ad-slot-${placement}`} aria-label="Реклама"><div id={containerId} /></aside>;
}
