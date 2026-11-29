import * as pdf from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdf.GlobalWorkerOptions.workerSrc = worker;
export async function readPdf(file: File) {
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  const document = await task.promise;
  try {
    if (document.numPages > 20)
      throw new Error('Please choose a PDF with 20 pages or fewer.');
    const pages: string[] = [];
    for (let i = 1; i <= document.numPages; i++) {
      const content = await (await document.getPage(i)).getTextContent();
      pages.push(
        content.items
          .map((item) =>
            'str' in item
              ? item.str + ('hasEOL' in item && item.hasEOL ? '\n' : ' ')
              : '',
          )
          .join(''),
      );
    }
    const text = pages.join('\n\n');
    if (text.trim().length < 20)
      throw new Error(
        'This PDF has no usable text layer. Use a text PDF or paste its text. Image transcription is not available in this build.',
      );
    return text;
  } finally {
    await task.destroy();
  }
}
