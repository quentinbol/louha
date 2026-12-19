import { describe, expect, test } from "bun:test";
import { checkSendAt } from "./outgoing.service";
import { deliveryFor, isLiveRecipient, testMailbox } from "./recipients";

describe("recipients of the emails written in the chat", () => {
  test("a customer is replaced by our test mailbox, our own domain is not", () => {
    expect(deliveryFor(["chef@resto.fr", "contact@louha.fr"], ["b@resto.fr"], [])).toEqual({
      to: ["demo@louha.fr", "contact@louha.fr"],
      cc: [],
    });
  });

  test("allowed addresses and domains are reached", () => {
    const allowed = ["me@exemple.fr", "@equipe.fr"];
    expect(isLiveRecipient("Me@Exemple.fr", allowed)).toBe(true);
    expect(isLiveRecipient("anyone@equipe.fr", allowed)).toBe(true);
    expect(isLiveRecipient("other@exemple.fr", allowed)).toBe(false);
    expect(isLiveRecipient("x@louha.fr.evil.com", allowed)).toBe(false);
    expect(isLiveRecipient("x@notequipe.fr", allowed)).toBe(false);
  });

  test('"*" reaches everyone', () => {
    expect(testMailbox(["*"])).toBeNull();
    expect(deliveryFor(["chef@resto.fr"], ["b@resto.fr"], ["*"])).toEqual({
      to: ["chef@resto.fr"],
      cc: ["b@resto.fr"],
    });
  });
});

describe("date of a scheduled email", () => {
  const now = new Date("2026-12-19T15:30:00Z"); // 16:30 in Paris

  test("is read as Paris time", () => {
    expect(checkSendAt("2026-12-19T16:31", now)).toBe("2026-12-19T16:31");
    expect(() => checkSendAt("2026-12-19T16:30", now)).toThrow("past");
  });

  test("must exist and be within a year", () => {
    expect(() => checkSendAt("2027-02-30T09:00", now)).toThrow("Invalid");
    expect(() => checkSendAt("demain", now)).toThrow("Invalid");
    expect(() => checkSendAt("2028-12-19T09:00", now)).toThrow("far");
  });
});
