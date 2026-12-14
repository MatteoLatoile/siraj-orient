import test from "node:test";
import assert from "node:assert/strict";
import { readLimitedBody, readLimitedJson } from "../src/lib/security/request-body.ts";
import { pickupToken } from "../src/lib/security/pickup-token.ts";

const token = "12345678-1234-4234-9234-123456789abc";
const json = body => new Request("https://www.siraj-orient.com", {
  method: "POST", headers: { "Content-Type": "application/json" }, body
});

test("valid JSON", async () => assert.deepEqual(await readLimitedJson(json('{"ok":true}')), { ok: true }));
test("malformed JSON", async () => assert.rejects(readLimitedJson(json("{")), { status: 400 }));
test("incorrect content type", async () => assert.rejects(readLimitedJson(new Request("https://www.siraj-orient.com", {method:"POST",body:"x"})), { status: 415 }));
test("excessive content length", async () => assert.rejects(readLimitedBody(new Request("https://www.siraj-orient.com", {method:"POST",headers:{"Content-Length":"999"},body:"abc"}), 10), {status:413}));
test("stream limit even without a content length", async () => assert.rejects(readLimitedBody(json("12345678901"),10), {status:413}));
test("raw webhook UTF-8 body is preserved", async () => assert.equal(await readLimitedBody(json('{"label":"é"}'),100),'{"label":"é"}'));
test("QR current and legacy", () => {
  assert.equal(pickupToken("#token="+token,""),token);
  assert.equal(pickupToken("","?code="+token),token);
  assert.equal(pickupToken("#"+token,""),token);
});
test("QR rejects ambiguous and embedded tokens", () => {
  assert.equal(pickupToken("#anything="+token,""),null);
  assert.equal(pickupToken("#token="+token,"?token=bad"),null);
  assert.equal(pickupToken("#token="+token+"xyz",""),null);
});
