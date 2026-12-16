import { useState } from "react";

interface LayerItem {
  readonly id: string;
  readonly label: string;
  readonly format: string;
  readonly description: string;
}

const LAYERS: readonly LayerItem[] = [
  {
    id: "background",
    label: "Ebene 1: Hintergrund-Szene",
    format: "WEBP · 2K",
    description:
      "Statisches Hintergrund-Visual mit ruhigem Kontrast hinter der Typografie, als AVIF/WEBP ausgeliefert.",
  },
  {
    id: "subject",
    label: "Ebene 2: Freigestelltes Hauptobjekt",
    format: "PNG Transparent · 2K/4K",
    description:
      "Über Nano Banana 3 mit transparentem Hintergrund generiert, ideal für Scroll-Parallax und Fokus-Effekte.",
  },
  {
    id: "overlay",
    label: "Ebene 3: Akzent- & UI-Elemente",
    format: "SVG / Token-Overlay",
    description:
      "Scharfe Vektor-Badges, Messwerte oder interaktive Hotspots direkt im DOM für maximale Lesbarkeit.",
  },
];

export default function LayerShowcase() {
  const [activeId, setActiveId] = useState<string>(LAYERS[1]?.id ?? "subject");
  const activeLayer = LAYERS.find((item) => item.id === activeId) ?? LAYERS[0];

  return (
    <div className="grid gap-6 rounded-2xl border border-site-border bg-site-surface p-6 md:grid-cols-12">
      <div className="flex flex-col gap-3 md:col-span-5" role="tablist" aria-label="Asset-Ebenen">
        {LAYERS.map((layer, index) => {
          const isSelected = layer.id === activeLayer?.id;
          return (
            <button
              key={layer.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`panel-${layer.id}`}
              id={`tab-${layer.id}`}
              onClick={() => setActiveId(layer.id)}
              className={`rounded-xl border px-4 py-3.5 text-left transition-colors ${
                isSelected
                  ? "border-site-accent bg-site-accent-soft text-site-ink"
                  : "border-site-border bg-site-bg text-site-ink-muted hover:text-site-ink"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-site-ink">{layer.label}</span>
                <span className="font-mono text-xs text-site-ink-muted">0{index + 1}</span>
              </div>
              <p className="mt-1 font-mono text-xs text-site-ink-muted">{layer.format}</p>
            </button>
          );
        })}
      </div>

      {activeLayer && (
        <div
          id={`panel-${activeLayer.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeLayer.id}`}
          className="flex flex-col justify-between rounded-xl border border-site-border bg-site-surface-muted p-6 md:col-span-7"
        >
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-site-accent">
              Higgsfield / Nano Banana 3 Slot
            </p>
            <h3 className="mt-2 text-xl font-semibold text-site-ink">{activeLayer.label}</h3>
            <p className="mt-3 text-sm leading-relaxed text-site-ink-muted">
              {activeLayer.description}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-site-border pt-4 font-mono text-xs text-site-ink-muted">
            <span>Format: {activeLayer.format}</span>
            <span>Manifest: assets/manifest.json</span>
          </div>
        </div>
      )}
    </div>
  );
}
