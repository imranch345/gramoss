import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  signupSchema,
  createPostSchema,
  upsertNoteSchema,
  createHighlightSchema,
  formatCompactCount,
  extractHashtags,
  extractMentions,
} from "./index";

describe("@gramoss/shared validation", () => {
  it("accepts valid signup payload", () => {
    const res = signupSchema.safeParse({
      email: "user@example.com",
      username: "alex.studio",
      displayName: "Alex Rivera",
      password: "Password123",
    });
    assert.equal(res.success, true);
  });

  it("rejects weak password and invalid username", () => {
    const res = signupSchema.safeParse({
      email: "user@example.com",
      username: "Invalid User!",
      displayName: "Alex",
      password: "weak",
    });
    assert.equal(res.success, false);
  });

  it("enforces carousel item limit on posts", () => {
    const media = Array.from({ length: 11 }, (_, i) => ({
      url: `https://example.com/${i}.jpg`,
      type: "IMAGE" as const,
    }));
    const res = createPostSchema.safeParse({ caption: "Too many", media });
    assert.equal(res.success, false);
  });

  it("enforces 60-char note limit and highlight payload rules", () => {
    assert.equal(upsertNoteSchema.safeParse({ text: "Shipping v2" }).success, true);
    assert.equal(upsertNoteSchema.safeParse({ text: "x".repeat(61) }).success, false);
    assert.equal(
      createHighlightSchema.safeParse({ title: "Travel", storyIds: [] }).success,
      false
    );
  });
});

describe("@gramoss/shared formatting", () => {
  it("formats compact counts", () => {
    assert.equal(formatCompactCount(999), "999");
    assert.equal(formatCompactCount(1250), "1.3K");
    assert.equal(formatCompactCount(2500000), "2.5M");
  });

  it("extracts unique hashtags and mentions", () => {
    assert.deepEqual(extractHashtags("Hello #Tokyo #tokyo #Street"), ["tokyo", "street"]);
    assert.deepEqual(extractMentions("Shot with @maya.lens and @alex.studio"), [
      "maya.lens",
      "alex.studio",
    ]);
  });
});
