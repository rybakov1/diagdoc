"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyCode({ code }: { code: string }) {
  const [feedback, setFeedback] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setFeedback("copied");
    } catch {
      setFeedback("failed");
    }
  }

  return (
    <div className="copy-code">
      <button className="work-button-secondary" type="button" onClick={copy}>
        {feedback === "copied" ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
        {feedback === "copied" ? "Код скопирован" : "Скопировать код"}
      </button>
      <span className={feedback === "failed" ? "copy-feedback" : "site-visually-hidden"} role="status">
        {feedback === "copied" ? "Код скопирован" : feedback === "failed" ? `Не удалось скопировать. Выделите код ${code} вручную.` : ""}
      </span>
    </div>
  );
}
