import { ImageOff } from "lucide-react";

export const dashboardSymbolSource = "https://www.fordservicecontent.com/Ford_Content/Catalog/owner_information/CG3971en-202306-20240219130658.pdf#page=94";

// Original vector drawings checked against the Instrument Cluster pages of the Ford owner’s manual.
const marks = {
  "check-engine": {
    tone: "amber",
    shape: <path d="M5 10v12m0-6h5m8-11h13m-7 0v5m-14 3h7l4-3h10v4h6v-3h5v15h-5v-4h-5v4H20l-5-5h-5z" />,
  },
  "tire-pressure": {
    tone: "amber",
    shape: <><path d="M13 6c-6 7-7 15-3 22h5v-2h3v2h5v-2h3v2h5v-2h3v2h5c4-7 3-15-3-22l-5 4c4 5 5 10 3 14H15c-2-4-1-9 3-14z" /><path d="M24.5 10v7m0 4h.01" /></>,
  },
  "oil-pressure": {
    tone: "red",
    shape: <><path d="M6 17 2 9h8l6 7h6l16-6-2 6-15 10H9l-3-9zm8-1V9h9m-5 0v7" /><path d="M41 19c-2 3-3 5-3 6a3 3 0 0 0 6 0c0-1-1-3-3-6z" /></>,
  },
  battery: {
    tone: "red",
    shape: <path d="M7 10h34v18H7zm5 0V6h6v4m12 0V6h6v4m-23 9h7m8 0h8m-4-4v8" />,
  },
  abs: {
    tone: "amber",
    shape: <><circle cx="24" cy="17" r="13" /><path d="M11 5a17 17 0 0 0 0 24M37 5a17 17 0 0 1 0 24" /><text x="24" y="20.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="10" fontWeight="700" fontFamily="system-ui, sans-serif">ABS</text></>,
  },
};

export function DashboardMark({ slug }: { slug: string }) {
  const mark = Object.hasOwn(marks, slug) ? marks[slug as keyof typeof marks] : undefined;
  if (!mark) return <span className="dashboard-mark dashboard-mark-neutral"><ImageOff size={28} aria-hidden="true" /><span>Значок недоступен</span></span>;

  return (
    <span className={`dashboard-mark dashboard-mark-${mark.tone}`} aria-hidden="true">
      <svg viewBox="0 0 48 34" width="56" height="42" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">{mark.shape}</svg>
    </span>
  );
}
