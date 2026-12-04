import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { accessRequestError } from "./access-request-errors";

describe("access request password errors", () => {
  test("weak passwords have dedicated guidance", () => {
    assert.notEqual(accessRequestError({ code: "weak_password" }),
      accessRequestError({ code: "unexpected_failure" }),
    );
  });
  test("legacy weak-password errors receive the same guidance", () => {
    assert.equal(accessRequestError({ name: "AuthWeakPasswordError" }),
      accessRequestError({ code: "weak_password" }),
    );
  });
  test("account-related errors stay generic", () => {
    assert.equal(accessRequestError({ code: "user_already_exists" }),
      accessRequestError({ code: "unexpected_failure" }),
    );
  });
});