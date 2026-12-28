import test from "node:test";
import assert from "node:assert/strict";
import {toolShareUrl} from "../dist/share-tool.mjs";
test("links are canonical, localized and exclude any personal input",()=>{
  assert.equal(toolShareUrl("https://preview.pages.dev/da/ftp-calculator.html?ftp=310#result"),"https://cyclingsetup.com/da/ftp-calculator");
  assert.equal(toolShareUrl("/de/bike-gear-ratio-calculator"),"https://cyclingsetup.com/de/bike-gear-ratio-calculator");
  assert.equal(toolShareUrl("/es/watts-per-kilogram-calculator?weight=80"),"https://cyclingsetup.com/es/watts-per-kilogram-calculator");
  assert.equal(toolShareUrl("/ftp-calculator"),"https://cyclingsetup.com/ftp-calculator");
  assert.equal(toolShareUrl("/"),null);
});
