import assert from "node:assert/strict";
import { test } from "node:test";
import { CATALOG } from "../lib/catalog";
import { applyFilters } from "../components/Finder";

const filters = { brands: [], twoNvme: false, pcie: false, secondNic: false, ram64: false, media: "any", vendor: "any", sort: "drives" } as const;
const ranked = (secondNic: boolean) => applyFilters(CATALOG, { ...filters, brands: [], secondNic }).map(m => m.slug);

test("Finder ranks three simultaneous drives above mutually exclusive connectors", () => {
  const list = ranked(false);
  assert.equal(list.length, CATALOG.length);
  const m920x = list.indexOf("lenovo-thinkcentre-m920x");
  assert.ok(m920x >= 0);
  for (const slug of ["dell-optiplex-7080-micro", "hp-elitedesk-800-g4-mini", "hp-elitedesk-800-g5-mini", "hp-elitedesk-800-g6-mini"]) {
    assert.ok(list.indexOf(slug) > m920x, slug);
  }
});

test("Finder drive order reflects the second NIC displacing a SATA bay", () => {
  const list = ranked(true);
  // Both have the network option. The HP G5 keeps two drives, the M720q only one.
  const two = list.indexOf("hp-elitedesk-800-g5-mini");
  const one = list.indexOf("lenovo-thinkcentre-m720q");
  assert.ok(two >= 0 && one > two);
  const models = applyFilters(CATALOG, { ...filters, brands: [], secondNic: true });
  const counts = models.map(m => Math.min(m.storage.documentedSimultaneousDriveLimit ?? m.totalDrives, m.storage.internalNicReplacesSataBay ? m.storage.m2Nvme : m.totalDrives));
  assert.deepEqual(counts, [...counts].sort((a,b) => b-a));
  assert.equal(counts[one], 1);
});

test("Finder filters by drives usable together, including a second NIC when requested", () => {
  const sample = CATALOG.filter(m => ["M90q Gen 1", "M920x", "M720q", "OptiPlex 7080 Micro", "Elite Mini 800 G9"].includes(m.shortName));
  assert.equal(sample.length, 5);
  const names = (drives: "2" | "3" | "any", secondNic = false) =>
    applyFilters(sample, { ...filters, brands: [], drives, secondNic }).map(m => m.shortName);
  assert.deepEqual(names("any"), names("2"));
  assert.deepEqual(names("3").sort(), ["M90q Gen 1", "M920x"]);
  assert.deepEqual(names("3", true), []);
  assert.ok(names("2", true).includes("M920x"));
  assert.ok(!names("2", true).includes("M720q"));
});

test("Finder keeps only drives that fit alongside a requested PCIe card", () => {
  const names = (drives: "any" | "2" | "3", secondNic = false) =>
    applyFilters(CATALOG, { ...filters, brands: [], drives, pcie: true, secondNic }).map(m => m.shortName);
  assert.deepEqual(names("3"), []);
  assert.deepEqual(names("2").sort(), ["M90q Gen 1", "M920x", "OptiPlex 7080 Micro"]);
  assert.deepEqual(names("any").slice(0, 3), names("2"));
  assert.deepEqual(names("any").slice(3).sort(), ["M720q", "M920q"]);
  assert.deepEqual(names("2", true), names("2"));
});
