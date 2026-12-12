import { ContractMetadata } from '../data/contractData';
import { createRoundLogoPng } from './roundLogo';

interface CardRenderOptions {
  blank?: boolean;
}

const CARD_WIDTH = 1050;
const CARD_HEIGHT = 620;

async function renderCardOnContext(
  ctx: CanvasRenderingContext2D,
  metadata: ContractMetadata,
  logoImg: HTMLImageElement,
  offsetX = 0,
  offsetY = 0,
  options?: CardRenderOptions
): Promise<void> {
  const isBlank = Boolean(options?.blank);

  ctx.save();
  ctx.translate(offsetX, offsetY);

  // Archival paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Subtle top header band in warm limestone
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(24, 24, CARD_WIDTH - 48, 152);

  // Outer crimson hairline frame
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, CARD_WIDTH - 48, CARD_HEIGHT - 48);

  // Inner subtle frame
  ctx.strokeStyle = 'rgba(127, 29, 29, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, CARD_WIDTH - 64, CARD_HEIGHT - 64);

  // Header divider line
  ctx.beginPath();
  ctx.moveTo(24, 176);
  ctx.lineTo(CARD_WIDTH - 24, 176);
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw Round Logo Seal
  ctx.drawImage(logoImg, 54, 42, 116, 116);

  // Masthead text
  ctx.fillStyle = '#57534E';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${metadata.shipName.toUpperCase()}  ·  ${metadata.voyageYears}-YEAR VOYAGE  ·  ${metadata.motto.toUpperCase()}`,
    194,
    82
  );

  ctx.fillStyle = '#1C1917';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText('Official Citizenship & Cabin Card', 194, 134);

  // Passenger Name Field
  ctx.fillStyle = '#7F1D1D';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CITIZEN FULL NAME', 58, 242);

  if (!isBlank) {
    const nameText =
      metadata.citizenName.trim() || '______________________________';
    ctx.fillStyle = '#1C1917';
    ctx.font = '700 42px Georgia, serif';
    ctx.fillText(nameText, 58, 294, CARD_WIDTH - 116);
  }

  // Write-in line under name
  ctx.beginPath();
  ctx.moveTo(58, 314);
  ctx.lineTo(CARD_WIDTH - 58, 314);
  ctx.strokeStyle = isBlank ? '#A8A29E' : '#D6D3CD';
  ctx.lineWidth = isBlank ? 2 : 1.5;
  ctx.stroke();

  // Two-column bottom fields: Cabin ID & Role / Year Group
  const colRightX = 540;

  ctx.fillStyle = '#7F1D1D';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CABIN / DECK ID', 58, 376);

  if (!isBlank) {
    const cabinText = metadata.cabinId.trim() || '________________';
    ctx.fillStyle = '#1C1917';
    ctx.font = '600 34px "IBM Plex Mono", monospace';
    ctx.fillText(cabinText, 58, 424, 440);
  }

  ctx.beginPath();
  ctx.moveTo(58, 444);
  ctx.lineTo(490, 444);
  ctx.strokeStyle = isBlank ? '#A8A29E' : '#D6D3CD';
  ctx.lineWidth = isBlank ? 2 : 1.5;
  ctx.stroke();

  ctx.fillStyle = '#7F1D1D';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('YEAR GROUP & CITIZEN ROLE', colRightX, 376);

  if (!isBlank) {
    const roleText = metadata.citizenRole.trim() || 'Student & Citizen';
    ctx.fillStyle = '#1C1917';
    ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(roleText, colRightX, 422, CARD_WIDTH - colRightX - 58);
  }

  ctx.beginPath();
  ctx.moveTo(colRightX, 444);
  ctx.lineTo(CARD_WIDTH - 58, 444);
  ctx.strokeStyle = isBlank ? '#A8A29E' : '#D6D3CD';
  ctx.lineWidth = isBlank ? 2 : 1.5;
  ctx.stroke();

  // Footer strip on card
  ctx.beginPath();
  ctx.moveTo(58, 505);
  ctx.lineTo(CARD_WIDTH - 58, 505);
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#57534E';
  ctx.font = '500 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `Bound by the 10-Rule ${metadata.shipName} Social Contract  ·  ${metadata.effectiveDate || 'Launch Year 001'}`,
    58,
    546
  );

  if (isBlank) {
    ctx.fillStyle = '#78716C';
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText('ADMIN VALIDATION: ___________', 680, 546);
  }

  ctx.restore();
}

/**
 * Generates a crisp, printable 1050x620 PNG Citizen Boarding & Cabin ID Card
 * (filled or blank write-in template).
 */
export async function generateBoardingCardPng(
  metadata: ContractMetadata,
  options?: CardRenderOptions
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  const roundLogo = await createRoundLogoPng(512);
  const logoImg = await loadImageFromUrl(roundLogo.dataUrl);

  await renderCardOnContext(ctx, metadata, logoImg, 0, 0, options);

  return canvasToPngBlob(canvas, 'Failed to render boarding card PNG');
}

/**
 * Generates a printable 4-up sheet (2x2 grid with dashed cut guides)
 * of blank Proanship Citizenship Cards.
 */
export async function generateBlankCitizenshipSheetPng(
  metadata: ContractMetadata
): Promise<Blob> {
  const pad = 50;
  const gap = 40;
  const sheetWidth = pad * 2 + CARD_WIDTH * 2 + gap;
  const sheetHeight = pad * 2 + CARD_HEIGHT * 2 + gap;

  const canvas = document.createElement('canvas');
  canvas.width = sheetWidth;
  canvas.height = sheetHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, sheetWidth, sheetHeight);

  const roundLogo = await createRoundLogoPng(512);
  const logoImg = await loadImageFromUrl(roundLogo.dataUrl);

  const positions = [
    { x: pad, y: pad },
    { x: pad + CARD_WIDTH + gap, y: pad },
    { x: pad, y: pad + CARD_HEIGHT + gap },
    { x: pad + CARD_WIDTH + gap, y: pad + CARD_HEIGHT + gap },
  ];

  for (const pos of positions) {
    await renderCardOnContext(ctx, metadata, logoImg, pos.x, pos.y, {
      blank: true,
    });
  }

  // Faint dashed cut guides between the 4 cards
  ctx.save();
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);

  const midX = pad + CARD_WIDTH + gap / 2;
  const midY = pad + CARD_HEIGHT + gap / 2;

  ctx.beginPath();
  ctx.moveTo(midX, 20);
  ctx.lineTo(midX, sheetHeight - 20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(20, midY);
  ctx.lineTo(sheetWidth - 20, midY);
  ctx.stroke();
  ctx.restore();

  return canvasToPngBlob(canvas, 'Failed to render blank citizenship sheet PNG');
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

function loadImageFromUrl(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
