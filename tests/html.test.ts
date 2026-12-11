import { describe, expect, it } from "vitest";
import { SafeHtml, escapeHtml, html, raw } from "../src/lib/html";
import { icons } from "../src/lib/icons";
import { formatWeightFa } from "../src/lib/weight";

describe("html template — XSS-safe by default, composable for trusted fragments", () => {
  it("escapes raw user strings", () => {
    const evil = '<script>alert("x")</script>';
    const out = html`<p>${evil}</p>`.toString();
    expect(out).toBe("<p>&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;</p>");
    expect(out).not.toContain("<script>");
  });

  it("escapes attribute breakouts", () => {
    const out = html`<a title="${'" onmouseover="alert(1)'}">x</a>`.toString();
    expect(out).not.toContain('onmouseover="');
  });

  it("does not double-escape nested SafeHtml fragments", () => {
    const inner = html`<span class="x">${"سلام"}</span>`;
    const outer = html`<div>${inner}</div>`;
    expect(outer.toString()).toBe('<div><span class="x">سلام</span></div>');
  });

  it("does not double-escape nested template results in arrays", () => {
    const list = [1, 2, 3].map((n) => html`<li>${n}</li>`);
    const out = html`<ul>${list}</ul>`.toString();
    expect(out).toBe("<ul><li>1</li><li>2</li><li>3</li></ul>");
  });

  it("renders icons as real SVG, never escaped", () => {
    const out = html`<button>${icons.plus}</button>`.toString();
    expect(out).toContain("<svg");
    expect(out).not.toContain("&lt;svg");
  });

  it("skips null and undefined", () => {
    expect(html`a${null}b${undefined}c`.toString()).toBe("abc");
  });

  it("still escapes strings passed through raw() is explicit only", () => {
    // raw() is an explicit escape hatch for trusted static markup (icons)
    expect(raw("<b>ok</b>").toString()).toBe("<b>ok</b>");
    expect(escapeHtml("<b>")).toBe("&lt;b&gt;");
  });

  it("keeps Persian weight text intact through the template", () => {
    const out = html`<span>${formatWeightFa(1750)}</span>`;
    expect(out.toString()).toBe("<span>۱ گرم و ۷۵۰ سوت</span>");
    expect(out).toBeInstanceOf(SafeHtml);
  });
});
