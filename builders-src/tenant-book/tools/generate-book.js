/* Headless book generator for the Tenant Welcome Book Builder launch app.
   Loads the app data files and renderer in a vm and generates a book.
   Usage: node generate-book.js <appDir> <mode> <out.pdf>
   Modes: sample        SAMPLE_VALUES as shipped (Homestead, Heritage Door)
          sample-noir   SAMPLE_VALUES with the City Slate theme + Minimal Luxe cover
          sample-photo  SAMPLE_VALUES plus the test property photo in tools/test-photo.txt
          fillin        every field empty (the $19 tenant guide fill-in PDF) */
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
  values = { cover: "editorial", theme: "heritage" };
  for (const step of sandbox.window.FIELDS.steps) for (const f of step.fields) values[f.key] = "";
} else {
  values = JSON.parse(JSON.stringify(sandbox.window.SAMPLE_VALUES));
  if (MODE === "sample-noir") { values.theme = "noir"; values.cover = "luxe"; }
  if (MODE === "sample-photo") {
    values.property_photo = fs.readFileSync(path.join(__dirname, "test-photo.txt"), "utf8").trim();
  }
}
const doc = sandbox.window.LBB.generateBook(values);
fs.writeFileSync(out, Buffer.from(doc.output("arraybuffer")));
console.log("mode:", MODE, "pages:", doc.getNumberOfPages(), "->", out);
