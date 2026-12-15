import { describe, expect, it } from "bun:test";

import { printWithTitle } from "../print";

describe("printWithTitle", () => {
  it("prints under the given title and restores the old one after printing", () => {
    document.title = "Invoice preview";
    const titlesWhilePrinting: Array<string> = [];

    printWithTitle("INV-2026-001-Acme-Globex", () => {
      titlesWhilePrinting.push(document.title);
    });

    expect(titlesWhilePrinting).toEqual(["INV-2026-001-Acme-Globex"]);
    expect(document.title).toBe("INV-2026-001-Acme-Globex");

    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Invoice preview");
  });

  it("restores the title only once", () => {
    document.title = "Quotation preview";
    printWithTitle("QUO-2026-001", () => undefined);
    window.dispatchEvent(new Event("afterprint"));

    document.title = "Something else";
    window.dispatchEvent(new Event("afterprint"));
    expect(document.title).toBe("Something else");
  });
});
