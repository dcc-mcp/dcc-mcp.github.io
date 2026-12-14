// Guards the Stage 3 declaration-only batch: five adapters that cannot be
// validated in CI (commercial licence, human-only steps, or unpublished
// package) carry a legal capability grade and a one-line reason explaining why
// automatic verification is impossible. This batch adds declarations only; it
// must not add verification infrastructure or change CI.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { capabilityGrades, loadIntegrationCatalog } from './integration-catalog-reader.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const catalogPath = join(root, 'docs', '.vitepress', 'dcc-integrations.json')
const catalog = loadIntegrationCatalog(catalogPath)

// slug -> expected grade. Declaring "not verified" is itself the deliverable;
// the four grades are the complete legal value set from the Stage 1 schema.
const expected = new Map([
  ['gaea', 'host_limited'],
  ['speedtree', 'partial'],
  ['epic-games', 'host_limited'],
  ['marvelous-designer', 'untested'],
  ['material-maker', 'untested'],
])

const find = (slug) => catalog.find((entry) => entry.slug === slug)

for (const [slug, grade] of expected) {
  const entry = find(slug)
  assert.ok(entry, `catalog must contain the ${slug} integration`)
  assert.ok(capabilityGrades.includes(entry.capabilityGrade), `${slug} must carry a legal capabilityGrade`)
  assert.equal(entry.capabilityGrade, grade, `${slug} grade must match the measured classification`)

  for (const field of ['capabilityReasonEn', 'capabilityReasonZh']) {
    assert.ok(entry[field], `${slug} must carry a non-empty ${field}`)
    // Reasons stay within the strict parser's 4096-code-unit string limit.
    assert.ok(entry[field].length <= 4096, `${slug} ${field} exceeds the catalog string limit`)
  }
}

// Each reason must actually state why CI cannot verify the adapter, not merely
// restate the grade. Check a representative token per adapter in both locales.
const reasonEvidence = new Map([
  ['gaea', { en: 'commercial-licensed host', zh: '商业授权宿主' }],
  ['speedtree', { en: 'commercial-licensed host', zh: '商业授权宿主' }],
  ['epic-games', { en: 'human-owned', zh: '人工步骤' }],
  ['marvelous-designer', { en: 'PyPI', zh: 'PyPI' }],
  ['material-maker', { en: 'catalog_install_available=false', zh: 'catalog_install_available=false' }],
])
for (const [slug, tokens] of reasonEvidence) {
  const entry = find(slug)
  assert.ok(entry.capabilityReasonEn.includes(tokens.en), `${slug} English reason must state why automatic verification is impossible`)
  assert.ok(entry.capabilityReasonZh.includes(tokens.zh), `${slug} Chinese reason must state why automatic verification is impossible`)
}

// SpeedTree has the one recorded human live-host handoff; bind its evidence so
// the partial grade cannot drift into an unverified claim.
const speedtree = find('speedtree')
assert.ok(speedtree.capabilityReasonEn.includes('1,234.383705 cm'))
assert.ok(speedtree.capabilityReasonEn.includes('ST9'))
assert.ok(speedtree.capabilityReasonZh.includes('1,234.383705 cm'))

// material-maker is published (0.4.1 wheel/sdist + public Release v0.4.1), so its
// reason must NOT claim there is no package. It stays untested only because no
// live-host acceptance exists and the Core catalog has no pinned install entry;
// the historical failed publish run may be cited as history, never as "no package".
const materialMaker = find('material-maker')
assert.ok(!/no installable package exists|no package exists on PyPI/i.test(materialMaker.capabilityReasonEn), 'material-maker reason must not claim PyPI has no package')
assert.ok(materialMaker.capabilityReasonEn.includes('0.4.1'), 'material-maker reason must acknowledge the published 0.4.1 package')
assert.ok(materialMaker.capabilityReasonEn.includes('catalog_install_available=false'), 'material-maker reason must cite the missing pinned install entry')
const marvelous = find('marvelous-designer')
assert.ok(/404|pending publisher/i.test(marvelous.capabilityReasonEn), 'marvelous-designer reason must cite the unpublished package')

console.log('Declaration-batch capability contracts passed: 5 adapters carry legal grades and CI-limit reasons in EN/ZH.')
