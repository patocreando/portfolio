// Static invariants for the live Pato Creando portfolio. No network or dependencies.
// Rewritten on 2026-12-20: the previous version asserted sections and copy that no longer exist.
import fs from "node:fs";
import assert from "node:assert/strict";

const html = fs.readFileSync("index.html", "utf8");
const liveHtml = html.replace(/<!--[\s\S]*?-->/g, "");
const player = fs.readFileSync("assets/unified-player.js", "utf8");
const reveal = fs.readFileSync("assets/scroll-reveal.js", "utf8");
const hero3d = fs.readFileSync("hero-3d.js", "utf8");
const interactions = fs.readFileSync("assets/interactions.css", "utf8");
const count = (text, needle) => text.split(needle).length - 1;

// Structure
const sectionIds = [...liveHtml.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]);
assert.deepEqual(sectionIds, ["top", "agencias", "projects", "caseMyWay", "services", "launchOffer", "method", "contact"], "section order");
assert.equal(count(html, 'id="portfolioHeader"'), 1, "single main navigation");
assert.ok(html.includes('href="#main-content"'), "skip link");

// Brand: live stylesheets and fonts
for (const sheet of ["assets/site.css", "assets/premium-lab.css", "assets/lote-02.css", "assets/interactions.css"]) {
  assert.ok(html.includes(`href="./${sheet}?v=`), `stylesheet linked: ${sheet}`);
  assert.ok(fs.existsSync(sheet), `stylesheet exists: ${sheet}`);
}
assert.ok(html.includes("family=Inter") && html.includes("Plus+Jakarta+Sans"), "brand fonts");
assert.ok(interactions.includes("#CFE65A"), "interactions use lime brand");
assert.ok(interactions.includes("prefers-reduced-motion: no-preference"), "motion gated by reduced motion");

// CSP: scripts are same-origin only
assert.ok(html.includes("script-src 'self'"), "CSP keeps script-src self");
for (const m of liveHtml.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)) {
  assert.ok(!/^https?:/.test(m[1]), `no external script: ${m[1]}`);
}

// Every local media referenced exists
for (const m of liveHtml.matchAll(/(?:src|data-src|data-poster|data-opening-src|data-opening-poster)="\.\/([^"?]+)/g)) {
  assert.ok(fs.existsSync(m[1]), `missing local asset: ${m[1]}`);
}

// Hero
assert.ok(liveHtml.includes('data-src="./assets/videos/hero-patocreando.mp4"'), "hero showreel slot");
assert.ok(hero3d.includes("(max-width: 767px), (hover: none) and (pointer: coarse)"), "3D skipped on mobile");
assert.ok(hero3d.includes("Ver showreel 2026"), "desktop 3D keeps showreel button");
assert.ok(hero3d.includes("otherVideoActive()"), "texture never resumes over another video");

// Player: one video, off-screen stop, previews, openings
assert.ok(player.includes("stopAll(slot)"), "single active video");
assert.ok(player.includes("viewportObserver"), "off-screen stop");
assert.ok(player.includes("PREVIEW_SECONDS = 3"), "3 s hover preview");
assert.ok(player.includes("saveData") && player.includes("prefers-reduced-motion: reduce"), "preview respects data saver and reduced motion");
assert.ok(player.includes("bindOpenings"), "opening switcher");

// SILO openings
const openings = liveHtml.match(/<div class="case-openings" data-openings[\s\S]*?<\/div>/);
assert.ok(openings, "SILO openings group");
assert.equal(count(openings[0], "data-opening-src"), 2, "SILO has A and B");
assert.ok(openings[0].includes("Apertura A") && openings[0].includes("Apertura B"), "opening labels");

// Reveal targets
for (const sel of ["#projects .editorial-gallery-divider", "#caseMyWay .club-workflow-side"]) {
  assert.ok(reveal.includes(sel), `reveal target: ${sel}`);
}

console.log("Portfolio smoke checks passed.");
