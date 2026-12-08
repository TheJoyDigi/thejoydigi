/* Headless suite generator for the Wedding Stationery Builder app.
   Loads the app data files and renderer in a vm and generates a suite.
   Usage: node generate-book.js <appDir> <mode> <out.pdf>
   Modes: sample        SAMPLE_VALUES as shipped (Ivory Script theme,
                        Script Welcome sign, no photo, monogram path)
          sample-garden SAMPLE_VALUES with the Garden Botanical theme
                        and the Garden Welcome sign
          sample-photo  SAMPLE_VALUES plus the test couple photograph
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
  values = { cover: "script", theme: "ivory" };
  for (const step of sandbox.window.FIELDS.steps) for (const f of step.fields) values[f.key] = "";
} else {
  values = JSON.parse(JSON.stringify(sandbox.window.SAMPLE_VALUES));
  if (MODE === "sample-garden") { values.theme = "botanical"; values.cover = "garden"; }
  if (MODE === "sample-photo") {
    values.couple_photo = fs.readFileSync(path.join(__dirname, "test-photo.txt"), "utf8").trim();
  }
}
const doc = sandbox.window.WSB.generateBook(values);
fs.writeFileSync(out, Buffer.from(doc.output("arraybuffer")));
console.log("mode:", MODE, "pages:", doc.getNumberOfPages(), "->", out);
