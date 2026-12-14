import assert from 'node:assert/strict'
import { escapeHtmlText, validateCapabilityCaveats } from './validate-capability-caveats.mjs'

// Render a caveat whose body text is `reason`. The validator only inspects the
// grade attribute, the body text and the guide link, so one helper serves both
// English and Chinese pages.
const caveat = ({ slug, grade, reason, prefix = '' }) => `
  <li class="capability-caveat" data-capability-grade="${grade}">
    <strong>Name</strong> — Capability grade: <code>${grade}</code>.
    ${escapeHtmlText(reason)}
    <a href="${prefix}/control/${slug}">Read the control guide</a>.
  </li>`
const page = (caveats) => `<ul class="capability-caveats">${caveats.join('')}</ul>`

const integrations = [
  { slug: 'alpha', capabilityGrade: 'partial', capabilityReasonEn: 'Alpha reason', capabilityReasonZh: '甲理由' },
  { slug: 'beta', capabilityGrade: 'verified', capabilityReasonEn: 'Beta reason', capabilityReasonZh: '乙理由' },
]

const goodEn = page([
  caveat({ slug: 'alpha', grade: 'partial', reason: 'Alpha reason' }),
  caveat({ slug: 'beta', grade: 'verified', reason: 'Beta reason' }),
])
const goodZh = page([
  caveat({ slug: 'alpha', grade: 'partial', reason: '甲理由', prefix: '/zh' }),
  caveat({ slug: 'beta', grade: 'verified', reason: '乙理由', prefix: '/zh' }),
])

// A correctly rendered pair passes.
assert.deepEqual(validateCapabilityCaveats(integrations, goodEn, goodZh), [])

// Literal ampersand in a reason must compare against the HTML-escaped output.
assert.equal(escapeHtmlText('MLT & editor support'), 'MLT &amp; editor support')
assert.deepEqual(validateCapabilityCaveats(
  [{ slug: 'alpha', capabilityGrade: 'partial', capabilityReasonEn: 'MLT & editor support', capabilityReasonZh: 'MLT & 编辑器' }],
  page([caveat({ slug: 'alpha', grade: 'partial', reason: 'MLT & editor support' })]),
  page([caveat({ slug: 'alpha', grade: 'partial', reason: 'MLT & 编辑器', prefix: '/zh' })]),
), [])

// Swapped grades with reasons left in place must be rejected (element-scoped check).
const swapped = page([
  caveat({ slug: 'alpha', grade: 'verified', reason: 'Alpha reason' }),
  caveat({ slug: 'beta', grade: 'partial', reason: 'Beta reason' }),
])
assert.match(validateCapabilityCaveats(integrations, swapped, goodZh).join('\n'), /alpha English capability caveat does not bind grade partial/)

// A reason moved to the wrong integration's caveat must be rejected even when
// both grades stay present somewhere on the page.
const wrongReason = page([
  caveat({ slug: 'alpha', grade: 'partial', reason: 'Beta reason' }),
  caveat({ slug: 'beta', grade: 'verified', reason: 'Alpha reason' }),
])
assert.match(validateCapabilityCaveats(integrations, wrongReason, goodZh).join('\n'), /alpha English capability caveat does not bind grade partial/)

// Missing localized reason must be reported.
assert.match(validateCapabilityCaveats(
  [{ slug: 'alpha', capabilityGrade: 'partial', capabilityReasonEn: 'Alpha reason' }],
  goodEn,
  goodZh,
).join('\n'), /alpha has a capabilityGrade without capabilityReasonZh/)

// Caveats without a matching guide link must fail.
const wrongLink = page([caveat({ slug: 'not-alpha', grade: 'partial', reason: 'Alpha reason' })])
assert.match(validateCapabilityCaveats(
  [{ slug: 'alpha', capabilityGrade: 'partial', capabilityReasonEn: 'Alpha reason', capabilityReasonZh: '甲理由' }],
  wrongLink,
  goodZh,
).join('\n'), /alpha English capability caveat does not bind grade partial/)

console.log('Capability caveat validation contracts passed: element-scoped grade binding, HTML-escaped reasons, missing fields, guide-link association.')
