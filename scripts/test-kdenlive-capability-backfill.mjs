// Guards the kdenlive capability backfill: the adapter grade stays `partial`,
// its reason binds the green render CI run to a `verified` bounded-render
// subset, and the editor UI / native bridge remain explicitly `untested`.
// This is the pilot of the capability-grade adoption batch.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadIntegrationCatalog } from './integration-catalog-reader.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const catalogPath = join(root, 'docs', '.vitepress', 'dcc-integrations.json')
const kdenlive = loadIntegrationCatalog(catalogPath).find((entry) => entry.slug === 'kdenlive')

assert.ok(kdenlive, 'catalog must contain the kdenlive integration')
assert.equal(kdenlive.capabilityGrade, 'partial')

const EN_GRADE = 'verified'
const ZH_GRADE = '已验证'
const RUN_URL = 'https://github.com/dcc-mcp/dcc-mcp-kdenlive/actions/runs/37424847433'

assert.ok(kdenlive.capabilityReasonEn, 'kdenlive must carry capabilityReasonEn')
assert.ok(kdenlive.capabilityReasonZh, 'kdenlive must carry capabilityReasonZh')

// English reason: render subset verified against the exact run, editor/native
// bridge untested. Match the grade words so a stale "no render acceptance"
// reason fails fast.
assert.match(kdenlive.capabilityReasonEn, /verified/i)
assert.ok(kdenlive.capabilityReasonEn.includes(RUN_URL), 'English reason must cite the green render CI run URL')
assert.ok(/test_live\.py/.test(kdenlive.capabilityReasonEn), 'English reason must name the live render test')
assert.match(kdenlive.capabilityReasonEn, /untested/i)
assert.match(kdenlive.capabilityReasonEn, /editor UI/i)
assert.match(kdenlive.capabilityReasonEn, /native bridge/i)
assert.ok(!/no render acceptance/i.test(kdenlive.capabilityReasonEn), 'stale "no render acceptance" prose must stay gone')

// Chinese reason mirrors the same split.
assert.ok(kdenlive.capabilityReasonZh.includes(ZH_GRADE))
assert.ok(kdenlive.capabilityReasonZh.includes(RUN_URL), 'Chinese reason must cite the green render CI run URL')
assert.ok(kdenlive.capabilityReasonZh.includes('渲染'))
assert.ok(kdenlive.capabilityReasonZh.includes('未测试'))
assert.ok(kdenlive.capabilityReasonZh.includes('编辑器'))

// No other locale edition should hand-write the old "render not verified" claim.
const localizedEditions = ['de', 'es', 'fr', 'ja', 'ko', 'pt', 'ru']
const staleRenderClaim = {
  de: 'Rendering-Status durch',
  es: 'aceptación del editor o la renderización',
  fr: 'le rendu fonctionnaient',
  ja: 'レンダリングの検証は行われていません',
  ko: '렌더링 기능을 확인하지 않았습니다',
  pt: 'aceitação do editor ou da renderização',
  ru: 'процесса отображения',
}
for (const locale of localizedEditions) {
  const page = readFileSync(join(root, 'docs', locale, 'ecosystem.md'), 'utf8')
  assert.ok(!page.includes(staleRenderClaim[locale]), `${locale} still claims render was never verified`)
}

console.log('Kdenlive capability backfill contracts passed: partial grade, verified render subset bound to CI run 37424847433, untested editor/native bridge.')
