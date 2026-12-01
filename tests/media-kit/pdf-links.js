// Lists every link in a PDF with Apple PDFKit (the engine behind macOS Preview and iOS/iPadOS):
// page, destination URL, and the visible text the clickable area covers.
//   osascript -l JavaScript tests/media-kit/pdf-links.js /path/to/media-kit.pdf
// Prints JSON: [{ page, url, text, w, h }]
ObjC.import('PDFKit');
function run(argv) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(argv[0]));
  const out = [];
  for (let p = 0; p < doc.pageCount; p++) {
    const page = doc.pageAtIndex(p);
    const anns = page.annotations;
    for (let i = 0; i < anns.count; i++) {
      const a = anns.objectAtIndex(i);
      const url = a.URL;
      if (!url || url.isNil()) continue;
      const b = a.bounds;
      const sel = page.selectionForRect(b);
      const text = sel && !sel.isNil() ? ObjC.unwrap(sel.string) : '';
      out.push({ page: p + 1, url: ObjC.unwrap(url.absoluteString), text: (text || '').replace(/\s+/g, ' ').trim(),
                 w: Math.round(b.size.width), h: Math.round(b.size.height) });
    }
  }
  return JSON.stringify(out);
}
