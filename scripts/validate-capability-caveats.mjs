// Validates that capability caveats in built ecosystem HTML were generated from
// the shared integration catalog fields rather than maintained as prose.
//
// The checks are deliberately element-scoped: a caveat must carry the grade and
// the localized reason belonging to the same integration. A page-wide presence
// check would let two integrations' grades be swapped without detection.

const ENTITIES = Object.freeze({ '&': '&amp;', '"': '&quot;', "'": '&#39;', '<': '&lt;', '>': '&gt;' })

// Vue 3 SSR text interpolation escapes these five characters. Compare reasons
// in the same representation as the rendered HTML so a literal ampersand in a
// valid reason does not cause a false rejection.
export const escapeHtmlText = (value) => String(value).replace(/[&"'<>]/g, (char) => ENTITIES[char])

// Extract each rendered caveat <li> so grade and reason can be associated with
// the same integration. The guide link uses the stable /<locale>/control/<slug>
// route emitted by CapabilityCaveat.vue.
const caveatPattern = /<li\b[^>]*class="capability-caveat"[^>]*data-capability-grade="([^"]*)"[^>]*>([\s\S]*?)<\/li>/g

const parseCaveats = (html) => {
  const caveats = []
  for (const match of html.matchAll(caveatPattern)) {
    const [, grade, body] = match
    const link = body.match(/href="([^"]*\/control\/[^"]*)"/)
    caveats.push({ grade, body, guideLink: link ? link[1] : null })
  }
  return caveats
}

/**
 * @param {Array<{slug: string, capabilityGrade?: string, capabilityReasonEn?: string, capabilityReasonZh?: string}>} integrations
 * @param {string} englishHtml rendered English ecosystem HTML
 * @param {string} chineseHtml rendered Chinese ecosystem HTML
 * @returns {string[]} diagnostics; empty when every graded integration renders correctly
 */
export function validateCapabilityCaveats(integrations, englishHtml, chineseHtml) {
  const errors = []
  const englishCaveats = parseCaveats(englishHtml)
  const chineseCaveats = parseCaveats(chineseHtml)

  for (const integration of integrations) {
    if (!integration.capabilityGrade) continue
    const { slug, capabilityGrade: grade, capabilityReasonEn: reasonEn, capabilityReasonZh: reasonZh } = integration
    if (!reasonEn) {
      errors.push(`${slug} has a capabilityGrade without capabilityReasonEn`)
      continue
    }
    if (!reasonZh) {
      errors.push(`${slug} has a capabilityGrade without capabilityReasonZh`)
      continue
    }

    // Locate the integration's caveat by its stable guide link.
    const guideSuffix = `/control/${slug}`
    const matches = (caveat) => caveat.grade === grade
      && caveat.guideLink !== null
      && caveat.guideLink.endsWith(guideSuffix)
      && caveat.body.includes(escapeHtmlText(reasonEn))

    if (!englishCaveats.some(matches)) {
      errors.push(`${slug} English capability caveat does not bind grade ${grade} and its reason to the same integration`)
    }
    if (!chineseCaveats.some((caveat) => caveat.grade === grade
      && caveat.guideLink !== null
      && caveat.guideLink.endsWith(guideSuffix)
      && caveat.body.includes(escapeHtmlText(reasonZh)))) {
      errors.push(`${slug} Chinese capability caveat does not bind grade ${grade} and its reason to the same integration`)
    }
  }

  return errors
}
