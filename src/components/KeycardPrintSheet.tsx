import React from 'react';

export interface PrintableKeycardItem {
  id: string;
  dataUrl: string;
  label: string;
}

interface KeycardPrintSheetProps {
  items: PrintableKeycardItem[];
  title?: string;
}

/**
 * Print-only sheet rendering crisp Canvas-generated keycard PNGs at exact
 * physical CR80 credit-card dimensions (85.6 mm x 54 mm) with dashed cut lines.
 * Printing raster <img> assets ensures full card colors print reliably even
 * when "Background graphics" is unchecked in the browser print dialog.
 */
export const KeycardPrintSheet: React.FC<KeycardPrintSheetProps> = ({
  items,
  title = 'PROANSHIP Security Keycards',
}) => {
  if (items.length === 0) return null;

  const isSingle = items.length === 1;

  return (
    <section
      aria-label="Printable keycard sheet"
      className="hidden print:block bg-white text-stone-900"
    >
      <div className="mb-[4mm] pb-[1.5mm] border-b border-stone-300 flex items-baseline justify-between gap-4">
        <p className="font-mono text-[9pt] font-semibold tracking-wider uppercase text-stone-800">
          {title}
        </p>
        <p className="font-mono text-[7.5pt] text-stone-600">
          CR80 (85.6 × 54 mm) · Print at 100% scale · Cut along dashed lines
        </p>
      </div>

      <div
        className={
          isSingle
            ? 'inline-block'
            : 'grid grid-cols-2 gap-[3mm] w-fit'
        }
      >
        {items.map((item) => (
          <div
            key={item.id}
            className="border border-dashed border-stone-400 p-[0.5mm] break-inside-avoid bg-white"
          >
            <img
              src={item.dataUrl}
              alt={item.label}
              className="block w-[85.6mm] h-[54mm] object-fill"
            />
          </div>
        ))}
      </div>
    </section>
  );
};
