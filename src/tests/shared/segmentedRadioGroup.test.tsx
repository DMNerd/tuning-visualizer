import test from "node:test";
import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";

import SegmentedRadioGroup from "@shared/ui/SegmentedRadioGroup";
import "@shared/i18n";

void test("segmented group marks disabled options", () => {
  const markup = renderToStaticMarkup(
    <SegmentedRadioGroup
      label="Neck filter"
      name="neck-filter"
      value="enabled"
      onChange={() => {}}
      options={[
        { value: "enabled", label: "Enabled" },
        { value: "disabled", label: "Disabled", disabled: true },
      ]}
    />,
  );

  assert.match(markup, /role="radiogroup"/);
  assert.match(markup, /aria-disabled="true"/);
  assert.match(markup, /disabled=""[^>]*value="disabled"/);
});
