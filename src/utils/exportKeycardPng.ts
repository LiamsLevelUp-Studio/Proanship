import {
  buildBarcodeBars,
  buildKeycardSerial,
  getKeycardLevel,
  type KeycardId,
} from '../data/keycards';
import { createRoundLogoPng } from './roundLogo';

export const KEYCARD_WIDTH = 1050;
export const KEYCARD_HEIGHT = 660;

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
 * Generates a printable 2-column PNG sheet with dashed cut guides
 * containing 1 to 10 Proanship CR80 security keycards.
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
  const padX = 72;
  const headerTop = 104;
  const padBottom = 68;
  const gapX = 52;
  const gapY = 44;

  const sheetWidth = padX * 2 + cols * KEYCARD_WIDTH + (cols - 1) * gapX;
  const sheetHeight =
    headerTop + rows * KEYCARD_HEIGHT + (rows - 1) * gapY + padBottom;

  const canvas = document.createElement('canvas');
  canvas.width = sheetWidth;
  canvas.height = sheetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidth, sheetHeight);

  // Subtle archival header
  ctx.fillStyle = '#44403C';
  ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(title.toUpperCase(), padX, 62);

  ctx.fillStyle = '#78716C';
  ctx.font = '500 18px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(
    `${items.length} ${items.length === 1 ? 'CARD' : 'CARDS'}  ·  CUT ALONG DASHED LINES`,
    sheetWidth - padX,
    62
  );

  const logoImg = await getCachedRoundLogo();

  items.forEach((item, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = padX + col * (KEYCARD_WIDTH + gapX);
    const y = headerTop + row * (KEYCARD_HEIGHT + gapY);

    renderKeycardOnContext(ctx, item, logoImg, x, y);

    // Individual dashed cut box around each card
    ctx.save();
    ctx.strokeStyle = '#A8A29E';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(x - 6, y - 6, KEYCARD_WIDTH + 12, KEYCARD_HEIGHT + 12);
    ctx.restore();
  });

  return canvasToPngBlob(canvas, 'Failed to render keycard sheet PNG');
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
