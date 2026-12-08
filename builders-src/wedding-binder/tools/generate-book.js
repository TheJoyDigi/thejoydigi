/* Headless generator for the Wedding Day-Of Binder Builder.
   Loads the shipped app data files and renderer in a vm (no browser) and
   writes a PDF, plus the field-spot JSON the fillable build uses.
   Usage: node generate-book.js <appDir> <mode> <out.pdf> [theme] [cover]
   Modes: sample      SAMPLE_VALUES (Maya Chen and Jordan Ellis) binder, 54 pages
          itinerary   SAMPLE_VALUES phone itinerary, 8 pages
          fillin      every field empty: the 54 page fill-in edition (+ .spots.json)
          door        every field empty, pages 35 to 41 only (+ .spots.json)
          empty-itin  every field empty, phone itinerary
   theme: ivory | sage | noir     cover: arch | monogram */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const [APP, MODE, OUT, THEME, COVER] = process.argv.slice(2);
if (!APP || !MODE || !OUT) { console.error("usage: node generate-book.js <appDir> <mode> <out.pdf> [theme] [cover]"); process.exit(2); }

const sandbox = { console, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
for (const f of ["fonts.js", "book-data.js", "fields-data.js", "sample-data.js"]) {
  vm.runInContext(fs.readFileSync(path.join(APP, f), "utf8"), sandbox, { filename: f });
}
const { jsPDF } = require(path.resolve(APP, "jspdf.umd.min.js"));
sandbox.window.jspdf = { jsPDF };
vm.runInContext(fs.readFileSync(path.join(APP, "renderer.js"), "utf8"), sandbox, { filename: "renderer.js" });
const W = sandbox.window.WDB;

function empty() {
  const v = { theme: "ivory", cover: "arch" };
  for (const step of sandbox.window.FIELDS.steps) for (const f of step.fields) v[f.key] = f.type === "repeat" ? [] : "";
  return v;
}
let values = /^(fillin|door|empty-itin)$/.test(MODE) ? empty() : JSON.parse(JSON.stringify(sandbox.window.SAMPLE_VALUES));
if (THEME) values.theme = THEME;
if (COVER) values.cover = COVER;

let doc;
if (MODE === "itinerary" || MODE === "empty-itin") doc = W.generateItinerary(values);
else if (MODE === "door") doc = W.generateBook(values, { only: [35, 36, 37, 38, 39, 40, 41], title: "Timeline and emergency pack" });
else doc = W.generateBook(values);

fs.writeFileSync(OUT, Buffer.from(doc.output("arraybuffer")));
if (MODE === "fillin" || MODE === "door") {
  fs.writeFileSync(OUT.replace(/\.pdf$/, ".spots.json"), JSON.stringify({ theme: values.theme, c: W.THEMES.find((t) => t.id === values.theme).c, spots: doc.__spots }));
}
console.log("mode:", MODE, "theme:", values.theme, "cover:", values.cover, "pages:", doc.getNumberOfPages(),
  "spots:", (doc.__spots || []).length, "->", OUT);
