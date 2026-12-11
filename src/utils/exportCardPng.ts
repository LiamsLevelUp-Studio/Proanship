import { ContractMetadata } from '../data/contractData';
import { createRoundLogoPng } from './roundLogo';

/**
 * Generates a crisp, printable 1050x620 PNG Citizen Boarding & Cabin ID Card
 * with the round Proanship seal, citizen name, cabin ID, and voyage charter info.
 */
export async function generateBoardingCardPng(
  metadata: ContractMetadata
): Promise<Blob> {
  const width = 1050;
  const height = 620;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  // Archival paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Subtle top header band in warm limestone
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(24, 24, width - 48, 152);

  // Outer crimson hairline frame
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, width - 48, height - 48);

  // Inner subtle frame
  ctx.strokeStyle = 'rgba(127, 29, 29, 0.25)';
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, width - 64, height - 64);

  // Header divider line
  ctx.beginPath();
  ctx.moveTo(24, 176);
  ctx.lineTo(width - 24, 176);
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Draw Round Logo Seal
  const roundLogo = await createRoundLogoPng(512);
  const logoImg = await loadImageFromUrl(roundLogo.dataUrl);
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
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('Citizen Boarding & Cabin Card', 194, 134);

  // Passenger Name Field
  ctx.fillStyle = '#7F1D1D';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('PASSENGER FULL NAME', 58, 242);

  const nameText = metadata.citizenName.trim() || '______________________________';
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 42px Georgia, serif';
  ctx.fillText(nameText, 58, 294, width - 116);

  // Hairline underline under name
  ctx.beginPath();
  ctx.moveTo(58, 314);
  ctx.lineTo(width - 58, 314);
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Two-column bottom fields: Cabin ID & Role
  const colRightX = 560;

  ctx.fillStyle = '#7F1D1D';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CABIN / DECK ID', 58, 376);

  const cabinText = metadata.cabinId.trim() || '________________';
  ctx.fillStyle = '#1C1917';
  ctx.font = '600 34px "IBM Plex Mono", monospace';
  ctx.fillText(cabinText, 58, 424, 460);

  ctx.beginPath();
  ctx.moveTo(58, 444);
  ctx.lineTo(500, 444);
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#7F1D1D';
  ctx.font = '700 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CITIZEN ROLE', colRightX, 376);

  const roleText = metadata.citizenRole.trim() || 'Student & Citizen';
  ctx.fillStyle = '#1C1917';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(roleText, colRightX, 422, width - colRightX - 58);

  ctx.beginPath();
  ctx.moveTo(colRightX, 444);
  ctx.lineTo(width - 58, 444);
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Footer strip on card
  ctx.beginPath();
  ctx.moveTo(58, 505);
  ctx.lineTo(width - 58, 505);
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

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to render boarding card PNG'));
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
