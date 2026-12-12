declare module "html2pdf.js" {
  type Html2PdfOptions = Record<string, unknown>;

  interface Html2PdfWorker {
    set: (options: Html2PdfOptions) => Html2PdfWorker;
    from: (element: HTMLElement | string) => Html2PdfWorker;
    save: () => Promise<void>;
    outputPdf: (type?: string) => Promise<unknown>;
  }

  interface Html2PdfStatic {
    (): Html2PdfWorker;
    set: (options: Html2PdfOptions) => Html2PdfWorker;
  }

  const html2pdf: Html2PdfStatic;
  export default html2pdf;
}
