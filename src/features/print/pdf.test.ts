import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  print: vi.fn(async () => {}),
  toFile: vi.fn(async () => ({ uri: 'file:///print/x.pdf', numberOfPages: 1 })),
  captureError: vi.fn(),
}));
vi.mock('expo-print', () => ({ printAsync: mocks.print, printToFileAsync: mocks.toFile }));
vi.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  deleteAsync: vi.fn(async () => {}),
  moveAsync: vi.fn(async () => {}),
}));
vi.mock('@/lib/telemetry', () => ({ captureError: mocks.captureError }));

const { PAPER_TEXT_ZOOM, printDocument, writePdf } = await import('./pdf');

describe('printDocument', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads a closed dialog as an answer', async () => {
    mocks.print.mockRejectedValueOnce(new Error('Printing did not complete'));
    expect(await printDocument('<p/>')).toBe('dismissed');
    mocks.print.mockRejectedValueOnce(new Error('Printer picker has been cancelled'));
    expect(await printDocument('<p/>')).toBe('dismissed');
    expect(mocks.captureError).not.toHaveBeenCalled();
  });

  it('reports a print that could not happen', async () => {
    mocks.print.mockRejectedValueOnce(new Error('PdfNotRendered'));
    expect(await printDocument('<p/>')).toBe('failed');
    expect(mocks.captureError).toHaveBeenCalledTimes(1);
    expect(await printDocument('<p/>')).toBe('printed');
  });
});

// Android's WebView scaled the paper's text by the phone's font size: at 130 % the names and
// prescriptions ran onto extra lines and the body report went from two pages to five.
describe('paper text size', () => {
  beforeEach(() => vi.clearAllMocks());

  it('holds the text at its own size, whatever the phone font', async () => {
    expect(PAPER_TEXT_ZOOM).toBe(100);
    await printDocument('<p/>');
    expect(mocks.print).toHaveBeenCalledWith({ html: '<p/>', textZoom: 100 });
    expect(await writePdf('<p/>', 'metri-x.pdf')).toBe('file:///cache/metri-x.pdf');
    expect(mocks.toFile).toHaveBeenCalledWith({ html: '<p/>', textZoom: 100 });
  });
});
