// Guards the Stage 4 CI-evidence backfill: openscreen and tracy carry a
// `partial` capability grade whose reasons bind a green live-host CI run to a
// verified bounded subset. Each reason must cite its own run URL and name the
// live test that produced the evidence, so a stale or swapped citation fails.
import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadIntegrationCatalog } from './integration-catalog-reader.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const catalogPath = join(root, 'docs', '.vitepress', 'dcc-integrations.json')
const catalog = loadIntegrationCatalog(catalogPath)

const expected = new Map([
  ['openscreen', {
    enTokens: ['Partial', 'verified', 'Windows', 'record', 'export', 'test_live_recording.py', 'window selection', 'dcc-cua'],
    zhTokens: ['部分验证', '已由连续两次绿色 CI run', 'Windows', '录制', '导出', 'test_live_recording.py', '窗口选择', 'dcc-cua'],
  }],
  ['tracy', {
    enTokens: ['Partial', 'verified', 'instrumented', 'capture', 'export', 'test_live_capture.py', 'uninstrumented'],
    zhTokens: ['部分验证', '已由连续两次绿色 CI run', '插桩', '采集', '导出', 'test_live_capture.py', '未插桩'],
  }],
])

for (const [slug, tokens] of expected) {
  const entry = catalog.find((item) => item.slug === slug)
  assert.ok(entry, `catalog must contain the ${slug} integration`)
  assert.equal(entry.capabilityGrade, 'partial', `${slug} grade must be partial after live CI evidence landed`)

  for (const field of ['capabilityReasonEn', 'capabilityReasonZh']) {
    assert.ok(entry[field], `${slug} must carry a non-empty ${field}`)
    assert.ok(entry[field].length <= 4096, `${slug} ${field} exceeds the catalog string limit`)
    // Every reason must cite two live-host CI run URLs from the owning repo.
    // Two consecutive green runs guard against flaky evidence backing a claim.
    const repo = slug === 'openscreen' ? 'dcc-mcp-openscreen' : 'dcc-mcp-tracy'
    const runUrls = entry[field].match(
      new RegExp(`https://github\\.com/dcc-mcp/${repo}/actions/runs/\\d+`, 'g'),
    ) || []
    assert.ok(runUrls.length >= 2, `${slug} ${field} must cite two green CI run URLs from ${repo}`)
    assert.ok(
      /both green|连续两次绿色/.test(entry[field]),
      `${slug} ${field} must state that both cited runs are green`,
    )
  }

  for (const token of tokens.enTokens) {
    assert.ok(entry.capabilityReasonEn.includes(token), `${slug} English reason missing token: ${token}`)
  }
  for (const token of tokens.zhTokens) {
    assert.ok(entry.capabilityReasonZh.includes(token), `${slug} Chinese reason missing token: ${token}`)
  }
}

console.log('Stage 4 CI-evidence contracts passed: openscreen and tracy are partial with run URLs and live-test names.')
