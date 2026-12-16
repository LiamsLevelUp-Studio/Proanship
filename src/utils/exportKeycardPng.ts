import {
  buildBarcodeBars,
  buildKeycardSerial,
  getKeycardLevel,
  type KeycardId,
} from '../data/keycards';
import { createRoundLogoPng } from './roundLogo';

export const KEYCARD_WIDTH = 1050;
export const KEYCARD_HEIGHT = 660;

// Exact ISO 216 A4 portrait dimensions at 300 DPI (210 mm x 297 mm)
const A4_WIDTH_MM = 210;
const A4_WIDTH_PX = 2480;
const A4_HEIGHT_PX = 3508;
const PX_PER_MM = A4_WIDTH_PX / A4_WIDTH_MM;
const PNG_300_DPI_PPM = 11811; // 300 DPI in pixels per meter
const CR80_WIDTH_MM = 85.6;

export interface KeycardRenderInput {
  levelId: KeycardId;
  holderName?: string;
  holderMeta?: string;
  holderSeed?: string;
  blank?: boolean;
  shipName?: string;
}

let cachedLogoPromise: Promise<HTMLImageElement> | null = null;

function getCachedRoundLogo(): Promise<HTMLImageElement> {
  if (!cachedLogoPromise) {
    cachedLogoPromise = createRoundLogoPng(512)
      .then((res) => loadImageFromUrl(res.dataUrl))
      .catch((err) => {
        cachedLogoPromise = null;
        throw err;
      });
  }
  return cachedLogoPromise;
}

function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  const clean = text.trim();
  if (!clean) return '';
  if (ctx.measureText(clean).width <= maxWidth) return clean;
  let end = clean.length - 1;
  while (end > 1 && ctx.measureText(`${clean.slice(0, end)}…`).width > maxWidth) {
    end -= 1;
  }
  return `${clean.slice(0, end)}…`;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }

  if (current) {
    const remainingIndex = lines.reduce(
      (count, line) => count + line.split(' ').length,
      0
    );
    const tail =
      lines.length === maxLines - 1
        ? words.slice(remainingIndex).join(' ')
        : current;
    lines.push(truncateText(ctx, tail, maxWidth));
  }

  return lines.slice(0, maxLines);
}

function drawSmartChip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fill: string,
  stroke: string
): void {
  const w = 114;
  const h = 84;
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = stroke;
  ctx.stroke();

  // Classic metallic EMV contact pad geometry
  ctx.beginPath();
  ctx.moveTo(x + 36, y);
  ctx.lineTo(x + 36, y + h);
  ctx.moveTo(x + w - 36, y);
  ctx.lineTo(x + w - 36, y + h);
  ctx.moveTo(x, y + 28);
  ctx.lineTo(x + 36, y + 28);
  ctx.moveTo(x, y + h - 28);
  ctx.lineTo(x + 36, y + h - 28);
  ctx.moveTo(x + w - 36, y + 28);
  ctx.lineTo(x + w, y + 28);
  ctx.moveTo(x + w - 36, y + h - 28);
  ctx.lineTo(x + w, y + h - 28);
  ctx.moveTo(x + 36, y + h / 2);
  ctx.lineTo(x + w - 36, y + h / 2);
  ctx.stroke();

  // Inner center pad
  roundRectPath(ctx, x + 44, y + 24, 26, 36, 5);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawContactlessIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  const radii = [12, 22, 32];
  for (const r of radii) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI * 0.34, Math.PI * 0.34);
    ctx.stroke();
  }
  ctx.restore();
}

export function renderKeycardOnContext(
  ctx: CanvasRenderingContext2D,
  input: KeycardRenderInput,
  logoImg: HTMLImageElement,
  offsetX = 0,
  offsetY = 0
): void {
  const level = getKeycardLevel(input.levelId);
  const c = level.canvas;
  const isBlank = Boolean(input.blank);
  const shipLabel = (input.shipName || 'PROANSHIP').trim().toUpperCase();
  const serial = buildKeycardSerial(
    input.levelId,
    input.holderSeed || input.holderName,
    isBlank
  );
  const radius = 34;
  const headerH = 176;

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Clip full rounded CR80 silhouette
  roundRectPath(ctx, 2, 2, KEYCARD_WIDTH - 4, KEYCARD_HEIGHT - 4, radius);
  ctx.save();
  ctx.clip();

  // Card base background
  ctx.fillStyle = c.cardBg;
  ctx.fillRect(0, 0, KEYCARD_WIDTH, KEYCARD_HEIGHT);

  // Subtle decorative horizontal hairline pattern inside dark master card
  if (level.isDark) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
    for (let y = headerH + 16; y < KEYCARD_HEIGHT; y += 16) {
      ctx.fillRect(0, y, KEYCARD_WIDTH, 1);
    }
  }

  // Top solid colored header band
  ctx.fillStyle = c.headerBg;
  ctx.fillRect(0, 0, KEYCARD_WIDTH, headerH);

  // Subtle bottom accent rule under header
  ctx.fillStyle = level.id === 'LVL_ADMIN' ? c.borderOuter : c.borderInner;
  ctx.fillRect(0, headerH - 3, KEYCARD_WIDTH, 3);

  // Faint lanyard punch-slot guide centered near top edge
  roundRectPath(ctx, KEYCARD_WIDTH / 2 - 58, 16, 116, 14, 7);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Round Proanship seal with tinted halo
  const sealSize = 104;
  const sealX = 52;
  const sealY = 40;
  ctx.beginPath();
  ctx.arc(
    sealX + sealSize / 2,
    sealY + sealSize / 2,
    sealSize / 2 + 4,
    0,
    Math.PI * 2
  );
  ctx.strokeStyle = c.sealRing;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.drawImage(logoImg, sealX, sealY, sealSize, sealSize);

  // Masthead typography
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = c.headerSubtext;
  ctx.font = '600 17px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('SECURITY KEYCARD', 180, 74);

  ctx.fillStyle = c.headerText;
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText(shipLabel, 180, 118);

  ctx.fillStyle = c.headerSubtext;
  ctx.font = '500 17px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(level.sectorCode, 180, 148);

  // Right clearance badge (LVL 1 .. LVL ADMIN)
  ctx.font = '700 32px "IBM Plex Mono", ui-monospace, monospace';
  const badgeText = level.code;
  const textW = ctx.measureText(badgeText).width;
  const badgeW = Math.max(176, textW + 56);
  const badgeH = 74;
  const badgeX = KEYCARD_WIDTH - 52 - badgeW;
  const badgeY = 56;

  roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 12);
  ctx.fillStyle = c.badgeBg;
  ctx.fill();

  ctx.fillStyle = c.badgeText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);

  // Reset alignment for body
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Middle Authority Section
  const bodyLeft = 56;
  const rightColX = KEYCARD_WIDTH - 216;
  const maxZoneTextW = rightColX - bodyLeft - 28;

  ctx.fillStyle = c.labelText;
  ctx.font = '700 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(
    level.id === 'LVL_ADMIN' ? 'MASTER CLEARANCE' : 'AUTHORIZED ZONE',
    bodyLeft,
    236
  );

  // Zone Title (Georgia bold, scales gently for longer names)
  let titleSize = 62;
  ctx.font = `700 ${titleSize}px Georgia, serif`;
  while (titleSize > 44 && ctx.measureText(level.zone).width > maxZoneTextW) {
    titleSize -= 2;
    ctx.font = `700 ${titleSize}px Georgia, serif`;
  }
  ctx.fillStyle = c.titleText;
  ctx.fillText(truncateText(ctx, level.zone, maxZoneTextW), bodyLeft, 304);

  // Description (up to 2 crisp lines)
  ctx.fillStyle = c.bodyText;
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  const descLines = wrapText(ctx, level.description, maxZoneTextW, 2);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, bodyLeft, 344 + idx * 30);
  });

  // Right EMV smart chip + contactless icon
  drawSmartChip(ctx, KEYCARD_WIDTH - 208, 224, c.chipFill, c.chipStroke);
  drawContactlessIcon(ctx, KEYCARD_WIDTH - 80, 266, c.labelText);

  ctx.fillStyle = c.footerText;
  ctx.font = '500 15px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(level.deckHint.toUpperCase(), KEYCARD_WIDTH - 56, 344, 240);
  ctx.textAlign = 'left';

  // Hairline divider above cardholder strip
  ctx.beginPath();
  ctx.moveTo(bodyLeft, 398);
  ctx.lineTo(KEYCARD_WIDTH - 56, 398);
  ctx.strokeStyle = c.divider;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Two-column cardholder strip
  const col2X = 610;
  ctx.fillStyle = c.labelText;
  ctx.font = '700 16px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText('CARDHOLDER', bodyLeft, 434);
  ctx.fillText('CABIN / YEAR', col2X, 434);

  const holderName = !isBlank ? (input.holderName ?? '').trim() : '';
  const holderMeta = !isBlank ? (input.holderMeta ?? '').trim() : '';

  if (holderName) {
    ctx.fillStyle = c.titleText;
    ctx.font = '700 32px Georgia, serif';
    ctx.fillText(
      truncateText(ctx, holderName, col2X - bodyLeft - 36),
      bodyLeft,
      478
    );
  }
  ctx.beginPath();
  ctx.moveTo(bodyLeft, 492);
  ctx.lineTo(col2X - 36, 492);
  ctx.strokeStyle = holderName ? c.divider : c.writeLine;
  ctx.lineWidth = holderName ? 1.5 : 2.2;
  ctx.stroke();

  if (holderMeta) {
    ctx.fillStyle = c.titleText;
    ctx.font = '600 24px "IBM Plex Mono", ui-monospace, monospace';
    ctx.fillText(
      truncateText(ctx, holderMeta, KEYCARD_WIDTH - 56 - col2X),
      col2X,
      477
    );
  }
  ctx.beginPath();
  ctx.moveTo(col2X, 492);
  ctx.lineTo(KEYCARD_WIDTH - 56, 492);
  ctx.strokeStyle = holderMeta ? c.divider : c.writeLine;
  ctx.lineWidth = holderMeta ? 1.5 : 2.2;
  ctx.stroke();

  // Footer strip
  ctx.beginPath();
  ctx.moveTo(bodyLeft, 526);
  ctx.lineTo(KEYCARD_WIDTH - 56, 526);
  ctx.strokeStyle = c.divider;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Left: 10-segment clearance tier bar
  const segCount = 10;
  const segW = 28;
  const segH = 16;
  const segGap = 8;
  for (let i = 0; i < segCount; i += 1) {
    roundRectPath(ctx, bodyLeft + i * (segW + segGap), 552, segW, segH, 3);
    ctx.fillStyle = i < level.rank ? c.tierActive : c.tierInactive;
    ctx.fill();
  }

  ctx.fillStyle = c.footerText;
  ctx.font = '600 17px "IBM Plex Mono", ui-monospace, monospace';
  const tierLabel =
    level.id === 'LVL_ADMIN'
      ? 'TIER 10 OF 10  ·  ALL ACCESS'
      : `TIER ${level.rank} OF 10  ·  ${level.scope.toUpperCase()}`;
  ctx.fillText(tierLabel, bodyLeft, 602, 520);

  // Right: deterministic barcode + serial number
  const bars = buildBarcodeBars(serial);
  const scale = 3.2;
  const gap = 3;
  const totalBarcodeW = bars.reduce((sum, bw) => sum + bw * scale + gap, -gap);
  let bx = KEYCARD_WIDTH - 56 - totalBarcodeW;
  ctx.fillStyle = c.barcodeFill;
  for (const bw of bars) {
    ctx.fillRect(bx, 544, bw * scale, 36);
    bx += bw * scale + gap;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = c.footerText;
  ctx.font = '600 17px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillText(serial, KEYCARD_WIDTH - 56, 606);

  ctx.restore(); // end clip

  // Outer crisp border
  roundRectPath(ctx, 3, 3, KEYCARD_WIDTH - 6, KEYCARD_HEIGHT - 6, radius);
  ctx.strokeStyle = c.borderOuter;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Inner archival inset border
  roundRectPath(ctx, 13, 13, KEYCARD_WIDTH - 26, KEYCARD_HEIGHT - 26, radius - 8);
  ctx.strokeStyle = c.borderInner;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

export async function generateKeycardDataUrl(
  input: KeycardRenderInput
): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = KEYCARD_WIDTH;
  canvas.height = KEYCARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }
  const logoImg = await getCachedRoundLogo();
  renderKeycardOnContext(ctx, input, logoImg, 0, 0);
  return canvas.toDataURL('image/png');
}

export async function generateKeycardPng(
  input: KeycardRenderInput
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = KEYCARD_WIDTH;
  canvas.height = KEYCARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }
  const logoImg = await getCachedRoundLogo();
  renderKeycardOnContext(ctx, input, logoImg, 0, 0);
  return canvasToPngBlob(canvas, 'Failed to render keycard PNG');
}

/**
 * Generates an exact ISO A4 portrait PNG sheet (2480 x 3508 px at 300 DPI,
 * 210 x 297 mm with embedded pHYs DPI metadata) and dashed cut guides.
 * - 1 to 8 cards render at true CR80 credit-card width (85.6 mm).
 * - 9 to 10 cards scale slightly (~80.9 x 50.8 mm, exact CR80 aspect ratio)
 *   in a 2 x 5 grid with generous printer-safe margins (15+ mm top/sides,
 *   13.6 mm bottom) so every card fits on one A4 page without getting cut off.
 */
export async function generateKeycardSheetPng(
  items: KeycardRenderInput[],
  title = 'PROANSHIP SECURITY KEYCARD SHEET'
): Promise<Blob> {
  if (items.length === 0) {
    throw new Error('Select at least one keycard to export');
  }

  const cols = items.length === 1 ? 1 : 2;
  const rows = Math.ceil(items.length / cols);
  const compactRows = rows >= 5;

  const marginX = Math.round(12 * PX_PER_MM);
  const headerTop = Math.round(9.5 * PX_PER_MM);
  const headerBlock = Math.round(6 * PX_PER_MM);
  const cardsTop = headerTop + headerBlock;
  const marginBottom = Math.round(13.5 * PX_PER_MM);
  const gapX = Math.round((compactRows ? 7 : 8) * PX_PER_MM);
  const gapY = Math.round((compactRows ? 3.5 : 5) * PX_PER_MM);

  const availW = A4_WIDTH_PX - marginX * 2 - (cols - 1) * gapX;
  const availH = A4_HEIGHT_PX - cardsTop - marginBottom - (rows - 1) * gapY;

  const cr80Scale = (CR80_WIDTH_MM * PX_PER_MM) / KEYCARD_WIDTH;
  const fitScale = Math.min(
    cr80Scale,
    availW / (cols * KEYCARD_WIDTH),
    availH / (rows * KEYCARD_HEIGHT)
  );

  const cardW = Math.floor(KEYCARD_WIDTH * fitScale);
  const cardH = Math.floor(KEYCARD_HEIGHT * fitScale);
  const gridW = cols * cardW + (cols - 1) * gapX;
  const startX = Math.round((A4_WIDTH_PX - gridW) / 2);
  const startY = cardsTop;

  const canvas = document.createElement('canvas');
  canvas.width = A4_WIDTH_PX;
  canvas.height = A4_HEIGHT_PX;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);

  // Subtle archival header aligned to the card columns
  const headerBaseline = headerTop + Math.round(2.8 * PX_PER_MM);
  const ruleY = headerTop + Math.round(4.4 * PX_PER_MM);

  ctx.fillStyle = '#292524';
  ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(truncateText(ctx, title.toUpperCase(), gridW * 0.54), startX, headerBaseline);

  ctx.fillStyle = '#57534E';
  ctx.font = '500 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  const cardMmLabel = `${(cardW / PX_PER_MM).toFixed(1)} × ${(cardH / PX_PER_MM).toFixed(1)} MM`;
  ctx.fillText(
    `A4 · ${items.length} ${items.length === 1 ? 'CARD' : 'CARDS'} (${cardMmLabel}) · CUT ALONG DASHED LINES`,
    startX + gridW,
    headerBaseline,
    gridW * 0.42
  );

  ctx.beginPath();
  ctx.moveTo(startX, ruleY);
  ctx.lineTo(startX + gridW, ruleY);
  ctx.strokeStyle = '#D6D3D1';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const logoImg = await getCachedRoundLogo();

  items.forEach((item, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(fitScale, fitScale);
    renderKeycardOnContext(ctx, item, logoImg, 0, 0);
    ctx.restore();

    // Individual dashed cut box around each card
    ctx.save();
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(x - 6, y - 6, cardW + 12, cardH + 12);
    ctx.restore();
  });

  const rawBlob = await canvasToPngBlob(
    canvas,
    'Failed to render A4 keycard sheet PNG'
  );
  return withPngDpi(rawBlob, PNG_300_DPI_PPM);
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array, start: number, length: number): number {
  let c = 0xffffffff;
  for (let i = 0; i < length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[start + i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Inserts or updates a PNG pHYs chunk so viewers and printers recognize the
 * exact 210 x 297 mm A4 physical dimensions when printing at 100% / actual size.
 */
async function withPngDpi(blob: Blob, pixelsPerMeter: number): Promise<Blob> {
  try {
    const src = new Uint8Array(await blob.arrayBuffer());
    // Verify 8-byte PNG signature
    if (
      src.length < 33 ||
      src[0] !== 0x89 ||
      src[1] !== 0x50 ||
      src[2] !== 0x4e ||
      src[3] !== 0x47 ||
      src[4] !== 0x0d ||
      src[5] !== 0x0a ||
      src[6] !== 0x1a ||
      src[7] !== 0x0a
    ) {
      return blob;
    }

    const view = new DataView(src.buffer, src.byteOffset, src.byteLength);
    const ihdrLen = view.getUint32(8, false);
    const insertOffset = 8 + 4 + 4 + ihdrLen + 4;
    if (insertOffset > src.length) return blob;

    // Build 21-byte pHYs chunk (length 9, type "pHYs", 9 data bytes, CRC32)
    const physChunk = new Uint8Array(21);
    const physView = new DataView(physChunk.buffer);
    physView.setUint32(0, 9, false);
    physChunk[4] = 0x70; // p
    physChunk[5] = 0x48; // H
    physChunk[6] = 0x59; // Y
    physChunk[7] = 0x73; // s
    physView.setUint32(8, pixelsPerMeter, false);
    physView.setUint32(12, pixelsPerMeter, false);
    physChunk[16] = 1; // meters
    physView.setUint32(17, crc32(physChunk, 4, 13), false);

    // Strip any existing pHYs chunk before inserting ours right after IHDR
    let offset = insertOffset;
    let existingPhysStart = -1;
    let existingPhysEnd = -1;
    while (offset + 12 <= src.length) {
      const len = view.getUint32(offset, false);
      const chunkEnd = offset + 12 + len;
      if (chunkEnd > src.length) break;
      if (
        src[offset + 4] === 0x70 &&
        src[offset + 5] === 0x48 &&
        src[offset + 6] === 0x59 &&
        src[offset + 7] === 0x73
      ) {
        existingPhysStart = offset;
        existingPhysEnd = chunkEnd;
        break;
      }
      offset = chunkEnd;
    }

    const removedLen =
      existingPhysStart >= 0 ? existingPhysEnd - existingPhysStart : 0;
    const out = new Uint8Array(src.length - removedLen + physChunk.length);
    out.set(src.subarray(0, insertOffset), 0);
    out.set(physChunk, insertOffset);

    if (existingPhysStart >= 0) {
      const afterPhys = insertOffset + physChunk.length;
      out.set(src.subarray(insertOffset, existingPhysStart), afterPhys);
      out.set(
        src.subarray(existingPhysEnd),
        afterPhys + (existingPhysStart - insertOffset)
      );
    } else {
      out.set(src.subarray(insertOffset), insertOffset + physChunk.length);
    }

    return new Blob([out], { type: 'image/png' });
  } catch {
    return blob;
  }
}

function canvasToPngBlob(
  canvas: HTMLCanvasElement,
  errorMessage: string
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(errorMessage));
    }, 'image/png');
  });
}

export function sanitizeFilenameSegment(value: string): string {
  const clean = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'card';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
