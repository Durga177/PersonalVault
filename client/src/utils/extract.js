// Reusable document-processing service (browser side, JavaScript only):
//   PDF with a text layer -> PDF.js text extraction
//   Scanned PDF           -> PDF.js page render + Tesseract.js OCR
//   Image                 -> Tesseract.js OCR
// Libraries are loaded lazily so they don't bloat the main bundle.
const MAX_PDF_PAGES = 15;
const MAX_OCR_PAGES = 5;

async function ocr(imageLike, onProgress) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('eng', 1, { logger: (m) => m.status === 'recognizing text' && onProgress?.(Math.round(m.progress * 100)) });
  try {
    const { data } = await worker.recognize(imageLike);
    return data.text || '';
  } finally {
    await worker.terminate();
  }
}

export async function extractText(blob, mime, onStatus) {
  if (mime?.startsWith('image/')) {
    onStatus?.('Running OCR on image…');
    return { text: await ocr(blob, (p) => onStatus?.(`Running OCR… ${p}%`)), method: 'ocr' };
  }
  if (mime !== 'application/pdf') throw new Error('Unsupported file type for extraction');

  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const pages = Math.min(pdf.numPages, MAX_PDF_PAGES);

  onStatus?.('Reading PDF text…');
  let text = '';
  for (let i = 1; i <= pages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // rebuild lines using vertical position so headings/sections stay on their own lines
    let lastY = null;
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Math.round(item.transform[5]);
      text += (lastY !== null && Math.abs(y - lastY) > 3 ? '\n' : ' ') + item.str;
      lastY = y;
    }
    text += '\n';
  }
  if (text.replace(/\s/g, '').length >= 40 * Math.min(pages, 2)) return { text, method: 'pdf-text' };

  // Scanned PDF: render pages and OCR them
  let out = '';
  const ocrPages = Math.min(pdf.numPages, MAX_OCR_PAGES);
  for (let i = 1; i <= ocrPages; i++) {
    onStatus?.(`Scanned PDF - OCR page ${i}/${ocrPages}…`);
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    out += (await ocr(canvas, (p) => onStatus?.(`OCR page ${i}/${ocrPages}… ${p}%`))) + '\n';
  }
  return { text: out, method: 'ocr', truncated: pdf.numPages > ocrPages };
}
