import { describe, expect, it } from "vitest";
import { readJsonBody } from "@/lib/request-body";
import { jsonRequest, rawRequest } from "../helpers/request";

describe("readJsonBody", () => {
  it("returns the parsed JSON body", async () => {
    expect(await readJsonBody(jsonRequest("/x", "POST", { a: 1 }))).toEqual({ a: 1 });
  });

  it("returns undefined for malformed JSON", async () => {
    expect(await readJsonBody(rawRequest("/x", "POST", "{not json"))).toBeUndefined();
  });
});
