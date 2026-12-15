/**
 * Prints the page with `title` as the document title, which browsers use as the PDF file
 * name, and puts the old title back once the print dialog closes.
 */
export function printWithTitle(
  title: string,
  print: () => void = () => window.print()
) {
  const originalTitle = document.title;
  document.title = title;
  window.addEventListener(
    "afterprint",
    () => {
      document.title = originalTitle;
    },
    { once: true }
  );
  print();
}
