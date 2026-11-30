import { PDFDocument } from 'pdf-lib';

const SIZES = { a4: [595.28, 841.89], letter: [612, 792] };

const loadImage = (blob) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read an image')); };
    img.src = url;
  });

// Rotate pixels with a canvas (robust for any rotation) and return PNG bytes.
async function rotatedPngBytes(blob, deg) {
  const img = await loadImage(blob);
  const swap = deg % 180 !== 0;
  const c = document.createElement('canvas');
  c.width = swap ? img.height : img.width;
  c.height = swap ? img.width : img.height;
  const ctx = c.getContext('2d');
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  const out = await new Promise((r) => c.toBlob(r, 'image/png'));
  return new Uint8Array(await out.arrayBuffer());
}

/** items: [{ file: File|Blob, rotation: 0|90|180|270 }]; pageSize: 'a4' | 'letter' | 'fit'. Runs fully in the browser. */
export async function imagesToPdf(items, { pageSize = 'a4', margin = 24 } = {}) {
  const pdf = await PDFDocument.create();
  for (const { file, rotation = 0 } of items) {
    const isPng = file.type === 'image/png';
    let bytes = new Uint8Array(await file.arrayBuffer());
    let img;
    if (rotation) img = await pdf.embedPng(await rotatedPngBytes(file, rotation));
    else img = isPng ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    if (pageSize === 'fit') {
      const page = pdf.addPage([img.width, img.height]);
      page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      continue;
    }
    let [pw, ph] = SIZES[pageSize] || SIZES.a4;
    if (img.width > img.height) [pw, ph] = [ph, pw]; // landscape images get landscape pages
    const page = pdf.addPage([pw, ph]);
    const scale = Math.min((pw - margin * 2) / img.width, (ph - margin * 2) / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  }
  return new Blob([await pdf.save()], { type: 'application/pdf' });
}
