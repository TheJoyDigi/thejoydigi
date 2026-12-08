/* Live validate-code contract checks for the wedding gate.
   Codes are derived in memory from the private ledger secret and are
   NEVER printed. Only statuses and error names are reported.
   Usage: node test-validate-contract.mjs [assignedIndex] */
import { readFileSync } from "node:fs";
const { deriveCode } = await import("../../supabase-codes/scripts/generate-pool.mjs");
const ledger = readFileSync(new URL("../../../hidden_files/codes-ledger-private.md", import.meta.url), "utf8");
const SECRET = ledger.match(/POOL_SECRET: ([0-9a-f]{64})/)[1];
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmemJmdXZqc2t3cXR0b2Rvbmd1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4MTM5MzIsImV4cCI6MjExMTM4OTkzMn0.I3dvwQUZuRWoOf9AN0D_L7xJl3W22Any1XOJNrFc4Dk";
const ENDPOINT = "https://qfzbfuvjskwqttodongu.supabase.co/functions/v1/validate-code";

async function check(label, idx, expectStatus, expectError) {
  const code = deriveCode(SECRET, idx);
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: ANON, Authorization: "Bearer " + ANON },
    body: JSON.stringify({ code }),
  });
  const body = await res.json().catch(() => ({}));
  let pass = res.status === expectStatus;
  if (expectError) pass = pass && body.error === expectError;
  if (expectStatus === 200) pass = pass && typeof body.token === "string" && body.token.split(".").length === 3 && typeof body.expires_at === "number";
  console.log(`${pass ? "  ok  " : "FAIL  "}${label}: HTTP ${res.status}${body.error ? " error=" + body.error : ""}${expectStatus === 200 ? " token=jwt3part expires_at=" + body.expires_at : ""}`);
  return pass;
}

let all = true;
all = await check("unused pool code (index 199)", 199, 401, "invalid_code") && all;
all = await check("revoked deploy-test code (index 0)", 0, 401, "code_revoked") && all;
const assignedIdx = process.argv[2] ? Number(process.argv[2]) : null;
if (assignedIdx !== null) {
  all = await check(`assigned test code (index ${assignedIdx})`, assignedIdx, 200, null) && all;
}
console.log(all ? "ALL CONTRACT CHECKS PASS" : "SOME CHECKS FAILED");
process.exit(all ? 0 : 1);
