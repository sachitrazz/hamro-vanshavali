import { useLang } from "../context/LanguageContext";
import type { TimelineEvent, TimelineEventKind } from "../lib/timeline";

const dotColor: Record<TimelineEventKind, string> = {
  birth: "#4B7A27",
  marriage: "#9a7b3f",
  child: "#6f8fb8",
  death: "#78716c",
  custom: "#4B7A27",
};

export default function Timeline({ events }: { events: TimelineEvent[] }) {
  const { t } = useLang();

  if (events.length === 0) {
    return <p className="text-sm text-stone-500">{t("No dated life events are recorded yet.", "कुनै जीवन घटना अभिलेख गरिएको छैन।")}</p>;
  }

  return (
    <ol className="relative">
      {events.map((event, idx) => (
        <li key={`${event.kind}-${idx}`} className="grid grid-cols-[130px_28px_1fr] gap-2">
          {/* Date column */}
          <div className="pt-1 text-right">
            {event.bsYear ? (
              <>
                <p className="font-serif text-sm font-semibold leading-snug text-stone-900">{event.bsYear}</p>
                {event.year && <p className="mt-0.5 text-[11px] text-stone-400">{event.year} AD</p>}
              </>
            ) : (
              <span className="font-serif text-sm font-semibold text-stone-400">—</span>
            )}
          </div>

          {/* Rail + marker */}
          <div className="relative flex justify-center">
            {idx !== 0 && <span className="absolute top-0 h-3 w-px bg-stone-200" />}
            <span className="mt-2 h-3 w-3 rounded-full border-2 border-white" style={{ backgroundColor: dotColor[event.kind] }} />
            {idx !== events.length - 1 && <span className="absolute top-5 bottom-[-12px] w-px bg-stone-200" />}
          </div>

          <div className="pb-5">
            <div className="rounded-xl border border-stone-200 bg-[#fbf8f1] px-4 py-3">
              <p className="font-serif text-lg font-semibold text-stone-950">{t(event.title, event.titleNe)}</p>
              {event.detail && <p className="mt-0.5 text-sm text-stone-600">{event.detail}</p>}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
