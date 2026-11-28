import { Icons } from "@/components/ui/icons";
import { FEATURE_ITEMS } from "@/lib/landing-content";

/** Small drawn pictures for the top of each feature card. They use theme colours, so they work in light and dark. */
const ART: Record<string, React.ReactNode> = {
  "ft-1": (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true" fill="none">
      <path d="M12 104h216" className="stroke-steel-700" strokeWidth="2" />
      {[34, 58, 46, 80, 66, 96].map((h, i) => (
        <rect key={i} x={26 + i * 34} y={104 - h} width="20" height={h} rx="4" className={i === 5 ? "fill-gold-400" : "fill-gold-400/30"} />
      ))}
      <path d="M30 78 L64 52 L98 64 L132 30 L166 42 L200 14" className="stroke-gold-300" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="200" cy="14" r="5" className="fill-gold-300" />
    </svg>
  ),
  "ft-2": (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true" fill="none">
      <circle cx="120" cy="62" r="44" className="stroke-steel-700" strokeWidth="6" />
      <path d="M120 18 A44 44 0 1 1 78 92" className="stroke-gold-400" strokeWidth="6" strokeLinecap="round" />
      <path d="M120 62V38M120 62l16 10" className="stroke-gold-300" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="120" cy="62" r="4" className="fill-gold-300" />
      <rect x="18" y="26" width="46" height="8" rx="4" className="fill-gold-400/30" />
      <rect x="18" y="44" width="34" height="8" rx="4" className="fill-gold-400/20" />
      <rect x="176" y="80" width="46" height="8" rx="4" className="fill-gold-400/30" />
      <rect x="188" y="98" width="34" height="8" rx="4" className="fill-gold-400/20" />
    </svg>
  ),
  "ft-3": (
    <svg viewBox="0 0 240 120" className="h-full w-full" aria-hidden="true" fill="none">
      <path d="M24 94 C70 94 70 56 116 56 S166 24 212 24" className="stroke-steel-700" strokeWidth="3" strokeDasharray="2 8" strokeLinecap="round" />
      {[[24, 94], [86, 70], [150, 44], [212, 24]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="11" className={i === 3 ? "fill-gold-400" : "fill-navy-900 stroke-gold-400"} strokeWidth="3" />
          <text x={x} y={y + 4} textAnchor="middle" fontSize="11" fontWeight="700" className={i === 3 ? "fill-navy-950" : "fill-gold-300"}>
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  ),
};

/** The three feature cards: a picture on top, then icon, title and text. */
export function FeatureShowcase() {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
      {FEATURE_ITEMS.map((item, i) => {
        const Icon = Icons[item.iconName as keyof typeof Icons] || Icons.shield;
        return (
          <article key={item.id} className="overflow-hidden rounded-card border border-steel-700/70 bg-navy-900 shadow-panel">
            <div className="h-44 border-b border-steel-700/70 bg-navy-950 p-6">{ART[item.id]}</div>
            <div className="space-y-3 p-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex size-11 items-center justify-center rounded-tile bg-gold-400/15 text-gold-300">
                  <Icon className="size-5" />
                </span>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-steel-500">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="font-display text-2xl font-bold tracking-tight text-white">{item.title}</h3>
              <p className="text-sm leading-relaxed text-steel-300">{item.description}</p>
            </div>
          </article>
        );
      })}
    </div>
  );
}
