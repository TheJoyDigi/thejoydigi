/* Headless book generator for the Memorial Program Builder launch app.
   Loads the app data files and renderer in a vm and generates a program.
   Usage: node generate-book.js <appDir> <mode> <out.pdf>
   Modes: sample        SAMPLE_VALUES as shipped (Garden Light, Portrait cover)
          sample-ivory  SAMPLE_VALUES with the Classic Ivory theme + Garden cover
          sample-photo  SAMPLE_VALUES plus the illustration test photos
                        (cover portrait + four memory photographs)
          fillin        every field empty (the $19 fill-in PDF) */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const APP = process.argv[2];
const MODE = process.argv[3] || "sample";
const out = process.argv[4];
if (!APP || !out) { console.error("usage: node generate-book.js <appDir> <mode> <out.pdf>"); process.exit(2); }

const sandbox = { console, setTimeout, clearTimeout };
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
for (const f of ["fonts.js", "book-data.js", "fields-data.js", "sample-data.js"]) {
  vm.runInContext(fs.readFileSync(path.join(APP, f), "utf8"), sandbox, { filename: f });
}
const { jsPDF } = require(path.join(APP, "jspdf.umd.min.js"));
sandbox.window.jspdf = { jsPDF };
vm.runInContext(fs.readFileSync(path.join(APP, "renderer.js"), "utf8"), sandbox, { filename: "renderer.js" });

let values;
if (MODE === "fillin") {
  values = { cover: "portrait", theme: "garden" };
  for (const step of sandbox.window.FIELDS.steps) for (const f of step.fields) values[f.key] = "";
} else {
  values = JSON.parse(JSON.stringify(sandbox.window.SAMPLE_VALUES));
  if (MODE === "sample-ivory") { values.theme = "ivory"; values.cover = "garden"; }
  if (MODE === "sample-photo") {
    values.cover_photo = fs.readFileSync(path.join(__dirname, "test-portrait.txt"), "utf8").trim();
    values.photo_1 = fs.readFileSync(path.join(__dirname, "test-memory-1.txt"), "utf8").trim();
    values.photo_2 = fs.readFileSync(path.join(__dirname, "test-memory-2.txt"), "utf8").trim();
    values.photo_3 = fs.readFileSync(path.join(__dirname, "test-memory-3.txt"), "utf8").trim();
    values.photo_4 = fs.readFileSync(path.join(__dirname, "test-memory-4.txt"), "utf8").trim();
  }
}
const doc = sandbox.window.MPB.generateBook(values);
fs.writeFileSync(out, Buffer.from(doc.output("arraybuffer")));
console.log("mode:", MODE, "pages:", doc.getNumberOfPages(), "->", out);
