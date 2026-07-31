// Minimal but genuinely valid file bytes for each type, so file-type's
// magic-byte sniffing detects them the same way it would a real upload —
// no mocked/fake detection, only mocked Cloudinary network calls.

export const MINIMAL_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a4944415478da6360000002000155a5f76000000000049454e44ae426082',
  'hex'
);

export const MINIMAL_JPEG_BUFFER = Buffer.from('ffd8ffe000104a46494600010100000100010000ffdb004300ffd9', 'hex');

export const MINIMAL_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF'
);

export const MINIMAL_SVG_BUFFER = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

export const MINIMAL_HTML_BUFFER = Buffer.from('<html><body><script>alert(1)</script></body></html>');

export const buildTestFile = (buffer, { originalname, mimetype }) => ({
  buffer,
  originalname,
  mimetype,
  size: buffer.length,
});

export const buildPngUploadFile = (overrides = {}) =>
  buildTestFile(MINIMAL_PNG_BUFFER, { originalname: 'photo.png', mimetype: 'image/png', ...overrides });

export const buildJpegUploadFile = (overrides = {}) =>
  buildTestFile(MINIMAL_JPEG_BUFFER, { originalname: 'photo.jpg', mimetype: 'image/jpeg', ...overrides });

export const buildPdfUploadFile = (overrides = {}) =>
  buildTestFile(MINIMAL_PDF_BUFFER, { originalname: 'document.pdf', mimetype: 'application/pdf', ...overrides });

export const buildSvgUploadFile = (overrides = {}) =>
  buildTestFile(MINIMAL_SVG_BUFFER, { originalname: 'image.svg', mimetype: 'image/svg+xml', ...overrides });

export const buildOversizedPngUploadFile = (sizeBytes) => {
  const padding = Buffer.alloc(sizeBytes - MINIMAL_PNG_BUFFER.length, 0);
  return buildTestFile(Buffer.concat([MINIMAL_PNG_BUFFER, padding]), {
    originalname: 'huge.png',
    mimetype: 'image/png',
  });
};

export const buildMismatchedFile = () =>
  // Declares image/png but the actual bytes are a PDF — magic-byte
  // validation must catch this even though Multer's own fileFilter would
  // have let it through based on the declared MIME type alone.
  buildTestFile(MINIMAL_PDF_BUFFER, { originalname: 'fake.png', mimetype: 'image/png' });
