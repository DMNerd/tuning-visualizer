import test from "node:test";
import assert from "node:assert/strict";
import { commitNumberField } from "@shared/hooks/useNumberField";

// Runs commitNumberField and captures everything it reported.
function runCommit({
  textValue,
  min,
  max,
}: {
  textValue: string;
  min: number;
  max: number;
}) {
  const result: {
    error: string;
    text: string;
    submitted: number | null;
    ok?: boolean;
  } = { error: "", text: "", submitted: null };
  result.ok = commitNumberField({
    textValue,
    min,
    max,
    setError: (value) => {
      result.error = value;
    },
    setText: (value) => {
      result.text = value;
    },
    onSubmit: (value) => {
      result.submitted = value;
    },
  });
  return result;
}

void test("commitNumberField submits valid in-range values", () => {
  const { ok, submitted, text, error } = runCommit({
    textValue: "42",
    min: 20,
    max: 300,
  });

  assert.equal(ok, true);
  assert.equal(submitted, 42);
  assert.equal(text, "42");
  assert.equal(error, "");
});

void test("commitNumberField rejects invalid numeric input", () => {
  const { ok, submitted, error } = runCommit({
    textValue: "abc",
    min: 1,
    max: 10,
  });

  assert.equal(ok, false);
  assert.equal(submitted, null);
  assert.equal(error, "Please enter a number between 1 and 10.");
});

void test("commitNumberField clamps out-of-range values and reports adjustment", () => {
  const { ok, submitted, text, error } = runCommit({
    textValue: "500",
    min: 20,
    max: 300,
  });

  assert.equal(ok, true);
  assert.equal(submitted, 300);
  assert.equal(text, "300");
  assert.equal(error, "Allowed range is 20–300. Adjusted to 300.");
});

void test("commitNumberField accepts rawOverride for keyed commits", () => {
  let submitted: number | null = null;

  const ok = commitNumberField({
    rawOverride: 9,
    textValue: "1",
    min: 1,
    max: 12,
    setError: () => {},
    setText: () => {},
    onSubmit: (value) => {
      submitted = value;
    },
  });

  assert.equal(ok, true);
  assert.equal(submitted, 9);
});
