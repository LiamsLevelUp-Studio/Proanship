export interface RoundLogoResult {
  dataUrl: string;
  buffer: Uint8Array;
}

const LOGO_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Proanship_logo_c2158fc1.png`;

/**
 * Loads the user's Proanship logo and renders it onto an HTML5 canvas
 * cropped into a clean round institutional seal with transparent corners
 * and subtle crimson concentric border rings.
 */
export async function createRoundLogoPng(size = 512): Promise<RoundLogoResult> {
  const img = await loadImage(LOGO_SRC).catch(() => null);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }

  const center = size / 2;
  const outerRadius = size * 0.485;
  const innerRingRadius = size * 0.455;
  const clipRadius = size * 0.45;

  // Clear transparent background outside the circle
  ctx.clearRect(0, 0, size, size);

  // Outer crisp white disc
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clip inner circle and draw the user's logo centered with breathing room
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, clipRadius, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);

  if (img) {
    // Scale slightly inside the circle so the curved PROANSHIP / FIX THE WORLD text is never clipped
    const inset = size * 0.055;
    const drawSize = size - inset * 2;
    ctx.drawImage(img, inset, inset, drawSize, drawSize);
  } else {
    // Fallback emblem if image is unreachable
    ctx.fillStyle = '#7F1D1D';
    ctx.font = `700 ${Math.round(size * 0.09)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PROANSHIP', center, center - size * 0.08);
    ctx.font = `600 ${Math.round(size * 0.055)}px Georgia, serif`;
    ctx.fillText('FIX THE WORLD', center, center + size * 0.08);
  }
  ctx.restore();

  // Draw clean round seal rings (outer crimson + thin inner hairline)
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, outerRadius, 0, Math.PI * 2);
  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = Math.max(3, size * 0.012);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(center, center, innerRingRadius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(127, 29, 29, 0.35)';
  ctx.lineWidth = Math.max(1.5, size * 0.004);
  ctx.stroke();
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Failed to encode round logo PNG'));
    }, 'image/png');
  });

  const arrayBuffer = await blob.arrayBuffer();
  return {
    dataUrl,
    buffer: new Uint8Array(arrayBuffer),
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = (err) => reject(err);
    image.src = src;
  });
}
