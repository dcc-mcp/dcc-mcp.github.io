import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expectedReleasedDccTypes } from './site-identity-contract.mjs'
import { loadIntegrationCatalog } from './integration-catalog-reader.mjs'
import { validateIntegrationIdentity } from './validate-integration-identity.mjs'
import { validateSpeedTreeShowcaseProvenance } from './showcase-provenance.mjs'
import { validateCollection, validateCollectionHtml } from './home-collection-contract.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dist = process.env.DCC_MCP_VALIDATED_DIST_PATH ?? join(root, 'docs', '.vitepress', 'dist')
const cloudEvidencePath = 'cloud-evidence/2026-10-01.json'
const installSopSchemaPath = 'schemas/adapter-install-sop-v1.schema.json'
const installSopSchemaUrl = `https://dcc-mcp.github.io/${installSopSchemaPath}`
const installSopSchemaHash = '3ca25788439917b4d4c0617230a762f9797756b5b54f45c8c4149f975b90f904'
const installSopSchemaSourceCommit = '9439d1191d729732517f5c023725de954dd211f8'
const installSopSchemaSourceUrl = `https://raw.githubusercontent.com/dcc-mcp/dcc-mcp-core/${installSopSchemaSourceCommit}/python/dcc_mcp_core/schemas/adapter-install-sop-v1.schema.json`
const integrations = validateIntegrationIdentity(
  loadIntegrationCatalog(
    process.env.DCC_MCP_VALIDATED_CATALOG_PATH
      ?? join(root, 'docs', '.vitepress', 'dcc-integrations.json'),
  ),
)
const releasedIntegrationCount = expectedReleasedDccTypes.length
validateSpeedTreeShowcaseProvenance(
  JSON.parse(readFileSync(
    join(root, 'docs', 'public', 'showcase-media', 'speedtree-to-unreal-engine-provenance.json'),
    'utf8',
  )),
  readFileSync(join(root, 'docs', 'public', 'showcase-media', 'speedtree-to-unreal-engine.webp')),
)
const mayaIntegration = integrations.find((integration) => integration.slug === 'maya')
if (!mayaIntegration) throw new Error('Maya integration is missing')
for (const [field, requiredTerms] of Object.entries({
  summaryEn: ['AssetSync v2', 'Arnold'],
  summaryZh: ['AssetSync v2', 'Arnold'],
  availabilityEn: ['Core 0.20.39', '0.9.22', '0.9.26', 'PR #486'],
  availabilityZh: ['Core 0.20.39', '0.9.22', '0.9.26', 'PR #486'],
})) {
  for (const term of requiredTerms) {
    if (!mayaIntegration[field].includes(term)) {
      throw new Error(`Maya ${field} must expose the merged ${term} capability`)
    }
  }
}

const parseStructuredData = (html, label) => {
  const scripts = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
  if (scripts.length !== 1) {
    throw new Error(`${label} must render exactly one JSON-LD document, found ${scripts.length}`)
  }
  try {
    return JSON.parse(scripts[0][1])
  } catch (error) {
    throw new Error(`${label} rendered invalid JSON-LD: ${error.message}`)
  }
}

const graphEntities = (document, label) => {
  if (document?.['@context'] !== 'https://schema.org' || !Array.isArray(document['@graph'])) {
    throw new Error(`${label} JSON-LD must contain one schema.org @graph`)
  }
  return document['@graph']
}

const oneEntity = (entities, type, label) => {
  const matches = entities.filter((entity) => entity?.['@type'] === type)
  if (matches.length !== 1) throw new Error(`${label} must contain exactly one ${type}, found ${matches.length}`)
  return matches[0]
}

const dccRepositoryPrefix = 'https://github.com/dcc-mcp/'

const collectDccRepositoryReferences = (value, path = '$', matches = []) => {
  if (typeof value === 'string') {
    if (value.includes(dccRepositoryPrefix)) matches.push({ kind: 'value', path, value })
    return matches
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => collectDccRepositoryReferences(item, `${path}[${index}]`, matches))
  } else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => {
      if (key.includes(dccRepositoryPrefix)) matches.push({ kind: 'key', path: `${path}{key}`, value: key })
      collectDccRepositoryReferences(item, `${path}.${key}`, matches)
    })
  }
  return matches
}

const collectGraphDccRepositoryReferences = (entities) => entities.flatMap((entity) => {
  const entityId = typeof entity?.['@id'] === 'string' ? entity['@id'] : null
  const entityType = typeof entity?.['@type'] === 'string' ? entity['@type'] : null
  return collectDccRepositoryReferences(entity).map((reference) => ({
    ...reference,
    entityId,
    entityType,
  }))
})

const mutateStructuredData = (html, label, mutate) => {
  const pattern = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/
  const match = pattern.exec(html)
  if (!match) throw new Error(`${label} has no JSON-LD document to mutate`)
  const document = JSON.parse(match[1])
  mutate(document)
  return `${html.slice(0, match.index)}${match[0].replace(match[1], JSON.stringify(document))}${html.slice(match.index + match[0].length)}`
}

const expectValidationFailure = (label, expectedMessage, validate) => {
  try {
    validate()
  } catch (error) {
    if (error instanceof Error && error.message === expectedMessage) return
    throw error
  }
  throw new Error(`${label} mutation was accepted`)
}

const validateHomeEntities = (html, language) => {
  const label = language === 'en' ? 'English home' : 'Chinese home'
  const routePrefix = language === 'en' ? '/control/' : '/zh/control/'
  const entities = graphEntities(parseStructuredData(html, label), label)
  for (const type of ['Organization', 'WebSite', 'SoftwareApplication', 'ItemList']) oneEntity(entities, type, label)
  const itemList = oneEntity(entities, 'ItemList', label)
  if (itemList.numberOfItems !== releasedIntegrationCount || itemList.itemListElement?.length !== releasedIntegrationCount) {
    throw new Error(`${label} ItemList has the wrong released integration count`)
  }
  for (const integration of integrations.filter(({ dccType }) => dccType)) {
    const expectedUrl = `https://dcc-mcp.github.io${routePrefix}${integration.slug}`
    const expectedRepository = `https://github.com/dcc-mcp/${integration.repository}`
    const expectedName = language === 'en' ? `${integration.name} MCP adapter` : `${integration.name} MCP 适配器`
    const item = itemList.itemListElement.find(({ name }) => name === expectedName)
    const repositoryReferences = item ? collectDccRepositoryReferences(item) : []
    if (!item
        || item.url !== expectedUrl
        || item.sameAs !== expectedRepository
        || repositoryReferences.length !== 1
        || repositoryReferences[0].path !== '$.sameAs'
        || repositoryReferences[0].value !== expectedRepository) {
      throw new Error(`${label} ItemList has the wrong page/repository relationship for ${integration.name}`)
    }
    if (item.url === expectedRepository) throw new Error(`${label} ItemList uses a repository as the canonical item URL`)
  }
}

const validateControlEntities = (html, language, integration) => {
  const label = `${language === 'en' ? 'English' : 'Chinese'} ${integration.name} guide`
  const routePrefix = language === 'en' ? '/control/' : '/zh/control/'
  const expectedLanguage = language === 'en' ? 'en' : 'zh-CN'
  const pageUrl = `https://dcc-mcp.github.io${routePrefix}${integration.slug}`
  const repositoryUrl = `https://github.com/dcc-mcp/${integration.repository}`
  const entities = graphEntities(parseStructuredData(html, label), label)
  if (entities.some(({ '@type': type }) => ['Organization', 'WebSite', 'ItemList'].includes(type))) {
    throw new Error(`${label} repeats homepage-level structured entities`)
  }
  const webPage = oneEntity(entities, 'WebPage', label)
  const application = oneEntity(entities, 'SoftwareApplication', label)
  const expectedWebPageId = `${pageUrl}#webpage`
  const expectedApplicationId = `${pageUrl}#application`
  if (webPage['@id'] !== expectedWebPageId
      || webPage.url !== pageUrl
      || webPage.inLanguage !== expectedLanguage) {
    throw new Error(`${label} WebPage has the wrong identity, canonical URL, or language`)
  }
  if (application['@id'] !== expectedApplicationId
      || application.url !== pageUrl
      || application.inLanguage !== expectedLanguage) {
    throw new Error(`${label} SoftwareApplication has the wrong canonical URL or language`)
  }
  if (webPage.mainEntity?.['@id'] !== expectedApplicationId) {
    throw new Error(`${label} does not connect WebPage.mainEntity to its application entity`)
  }
  if (application.sameAs !== repositoryUrl) {
    throw new Error(`${label} does not link its owning repository through sameAs`)
  }
  const repositoryReferences = collectGraphDccRepositoryReferences(entities)
  if (repositoryReferences.length !== 1
      || repositoryReferences[0].kind !== 'value'
      || repositoryReferences[0].entityId !== expectedApplicationId
      || repositoryReferences[0].entityType !== 'SoftwareApplication'
      || repositoryReferences[0].path !== '$.sameAs'
      || repositoryReferences[0].value !== repositoryUrl) {
    throw new Error(`${label} has the wrong graph-wide repository relationship`)
  }
  const expectedIdentifier = integration.dccType ?? integration.coreApplicationRoute ?? integration.marketplacePackage ?? integration.repository
  const expectedIdentifierKind = integration.dccType
    ? 'DCC-MCP catalog adapter identifier'
    : integration.coreApplicationRoute
      ? 'DCC-MCP Core application route'
    : integration.marketplacePackage
      ? 'DCC-MCP Marketplace package'
      : 'Independent integration repository'
  if (!expectedIdentifier
      || application.identifier?.['@type'] !== 'PropertyValue'
      || application.identifier.propertyID !== expectedIdentifierKind
      || application.identifier.value !== expectedIdentifier) {
    throw new Error(`${label} has the wrong host or package identifier`)
  }
  for (const forbidden of ['aggregateRating', 'offers', 'brand', 'manufacturer']) {
    if (forbidden in application) throw new Error(`${label} must not publish ${forbidden}`)
  }
}
const cloudAgentPages = [
  {
    file: 'cloud-agents.html',
    route: '/cloud-agents',
    language: 'en',
    title: 'Cloud agents and DCC-MCP',
    description: 'Choose a cloud or workstation workflow for DCC-MCP using dated software tests, platform interfaces, installation prerequisites, and deployment limits.',
  },
  {
    file: 'zh/cloud-agents.html',
    route: '/zh/cloud-agents',
    language: 'zh-CN',
    title: '云 Agent 与 DCC-MCP',
    description: '根据软件实测、平台接口、安装前提与部署限制，选择 DCC-MCP 的云电脑或工作站工作流。',
  },
]

const decodeHtmlText = (value) => value
  .replace(/&(?:amp|lt|gt|quot|apos|#39|nbsp);/g, (entity) => ({
    '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&nbsp;': ' ',
  })[entity])
  .replace(/&#(?:x([0-9a-f]+)|(\d+));/gi, (_entity, hex, decimal) => String.fromCodePoint(parseInt(hex ?? decimal, hex ? 16 : 10)))

const visibleHtmlText = (html) => decodeHtmlText(html
  .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '')
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ').trim()

const tagAttributes = (tag) => Object.fromEntries(
  [...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, name, value]) => [name, decodeHtmlText(value)]),
)

const pageMain = (html, label) => {
  const match = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)
  if (!match) throw new Error(`${label} is missing a rendered main element`)
  return match
}

const validateCloudAgentPage = (html, page) => {
  const label = page.title
  const canonicalUrl = `https://dcc-mcp.github.io${page.route}`
  const main = pageMain(html, label)[1]
  const text = visibleHtmlText(main)
  const headings = [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)]
  if (headings.length !== 1 || !visibleHtmlText(headings[0][1]).includes(page.title) || !text.includes(page.description)) {
    throw new Error(`${label} must render its title and description in visible main content`)
  }
  for (const id of ['evidence-levels', 'platform-interfaces', 'cloud-software-inventory', 'cloud-mcp-tests', 'choose-a-connection', 'prerequisites', 'verified-workflow', 'faq']) {
    if (!main.includes(`id="${id}"`)) throw new Error(`${label} is missing the localized section: ${id}`)
  }
  for (const entity of ['DCC-MCP', 'dots', 'Grok Bot', 'Muse', 'Cue', 'MCP', 'CLI', 'TLS']) {
    if (!text.includes(entity)) throw new Error(`${label} is missing the visible workflow entity: ${entity}`)
  }
  if (!main.includes(`href="/${cloudEvidencePath}"`)) {
    throw new Error(`${label} is missing its visible frozen cloud evidence link`)
  }
  if (tagAttributes(html.match(/<html\b[^>]*>/)?.[0] ?? '').lang !== page.language) {
    throw new Error(`${label} has the wrong document language`)
  }
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tagAttributes(tag))
  const canonicals = links.filter(({ rel }) => rel === 'canonical')
  if (canonicals.length !== 1 || canonicals[0].href !== canonicalUrl) {
    throw new Error(`${label} has the wrong canonical URL`)
  }
  for (const [language, href] of [
    ['en', 'https://dcc-mcp.github.io/cloud-agents'],
    ['zh-CN', 'https://dcc-mcp.github.io/zh/cloud-agents'],
    ['x-default', 'https://dcc-mcp.github.io/cloud-agents'],
  ]) {
    const alternates = links.filter(({ rel, hreflang }) => rel === 'alternate' && hreflang === language)
    if (alternates.length !== 1 || alternates[0].href !== href) {
      throw new Error(`${label} has the wrong ${language} language alternate`)
    }
  }
  const metas = [...html.matchAll(/<meta\b[^>]*>/g)].map(([tag]) => tagAttributes(tag))
  if (!metas.some(({ name, content }) => name === 'description' && content === page.description)
      || !metas.some(({ property, content }) => property === 'og:url' && content === canonicalUrl)) {
    throw new Error(`${label} has the wrong description or social canonical metadata`)
  }
  const entities = graphEntities(parseStructuredData(html, label), label)
  const webPage = oneEntity(entities, 'WebPage', label)
  const allowedKeys = ['@type', '@id', 'url', 'name', 'description', 'inLanguage', 'isPartOf']
  if (entities.length !== 1 || Object.keys(webPage).some((key) => !allowedKeys.includes(key))
      || webPage['@id'] !== `${canonicalUrl}#webpage` || webPage.url !== canonicalUrl
      || webPage.name !== page.title || webPage.description !== page.description
      || webPage.inLanguage !== page.language
      || JSON.stringify(webPage.isPartOf) !== JSON.stringify({ '@id': 'https://dcc-mcp.github.io/#website' })) {
    throw new Error(`${label} JSON-LD must describe only the visible page identity and description`)
  }
}

const requiredFiles = [
  'index.html',
  'agents.html',
  'cloud-agents.html',
  'developers.html',
  'ecosystem.html',
  'marketplace.html',
  'examples.html',
  'examples/wwise.html',
  'use-cases.html',
  'why-dcc-mcp.html',
  'zh/index.html',
  'zh/agents.html',
  'zh/cloud-agents.html',
  'zh/developers.html',
  'zh/ecosystem.html',
  'zh/marketplace.html',
  'zh/examples.html',
  'zh/examples/wwise.html',
  'zh/use-cases.html',
  'zh/why-dcc-mcp.html',
  'llms.txt',
  'llms-full.txt',
  'zh/llms.txt',
  'zh/llms-full.txt',
  cloudEvidencePath,
  installSopSchemaPath,
  'brand/dcc-mcp-logo-admin-light.png',
  'brand/dcc-mcp-logo-admin-dark.png',
  'brand/dcc-mcp-wwise.svg',
  'brand/dcc-mcp-wwise-dark.svg',
  'dcc-logos/wwise.png',
  'dcc-logos/cinema4d.png',
  'dcc-logos/comfyui.svg',
  'dcc-logos/freecad.png',
  'dcc-logos/illustrator.svg',
  'dcc-logos/mari.svg',
  'dcc-logos/openscad.png',
  'dcc-logos/sketchup.svg',
  'dcc-logos/shogun.svg',
  'dcc-logos/touchdesigner-reference.svg',
  'showcase-media/cinema4d-typed-scene.webp',
  'showcase-media/cache-inspection-workflow.webp',
  'showcase-media/comfyui-typed-workflow.webp',
  'showcase-media/freecad-game-ready-pipeline.webp',
  'showcase-media/illustrator-typed-vector-workflow.webp',
  'showcase-media/openscad-parametric-pipeline.webp',
  'showcase-media/sketchup-typed-modeling.webp',
  'showcase-media/shogun-typed-mocap-workflow.webp',
  'showcase-media/touchdesigner-typed-operator-workflow.webp',
  'showcase-media/tiled-typed-map-workflow.webp',
  'showcase-media/material-maker-typed-material-workflow.webp',
  'showcase-media/speedtree-to-unreal-engine.webp',
  'showcase-media/speedtree-to-unreal-engine-provenance.json',
  'showcase-media/krita-typed-paint-workflow.webp',
  'showcase-media/gimp-typed-image-workflow.webp',
  'showcase-media/katana-typed-lookdev-workflow.webp',
  'showcase-media/premiere-typed-edit-workflow.webp',
  'showcase-media/wwise/ui-confirm.wav',
  'showcase-media/wwise/sci-fi-impact.wav',
  'showcase-media/wwise/neon-circuit-bgm.wav',
]

for (const file of requiredFiles) {
  if (!existsSync(join(dist, file))) throw new Error(`Missing generated file: ${file}`)
}

const cloudEvidenceSource = readFileSync(join(root, 'docs', 'public', cloudEvidencePath))
const cloudEvidenceDist = readFileSync(join(dist, cloudEvidencePath))
if (!cloudEvidenceSource.equals(cloudEvidenceDist)) {
  throw new Error('Generated cloud evidence snapshot differs from its public source')
}
const cloudEvidence = JSON.parse(cloudEvidenceDist.toString('utf8'))
if (cloudEvidence.schema !== 'dcc-mcp-cloud-workflow-evidence.v1'
    || cloudEvidence.observed_date !== '2026-10-01'
    || cloudEvidence.environment?.platform !== 'OpenAI dots'
    || cloudEvidence.environment?.core_version !== '0.20.39'
    || !Array.isArray(cloudEvidence.workflows)
    || cloudEvidence.workflows.map(({ application }) => application).sort().join(',') !== 'Blender,FreeCAD,Inkscape,OpenSCAD') {
  throw new Error('Cloud evidence snapshot must identify the frozen environment and four unique workflows')
}
for (const application of ['FreeCAD', 'OpenSCAD']) {
  const workflow = cloudEvidence.workflows.find((item) => item.application === application)
  if (workflow.adapter_state !== 'unpublished local patch'
      || workflow.public_patch_or_pr !== null
      || !/^[a-f0-9]{40}$/.test(workflow.source_commit ?? '')) {
    throw new Error(`${application} cloud evidence must retain its unpublished local patch identity`)
  }
}
const blenderCloudEvidence = cloudEvidence.workflows.find(({ application }) => application === 'Blender')
const inkscapeCloudEvidence = cloudEvidence.workflows.find(({ application }) => application === 'Inkscape')
if (blenderCloudEvidence.adapter_state !== 'published' || blenderCloudEvidence.adapter_version !== '0.2.12'
    || inkscapeCloudEvidence.result !== 'blocked by provenance validation'
    || inkscapeCloudEvidence.evidence_level !== 'MCP production workflow incomplete') {
  throw new Error('Cloud evidence must preserve the published Blender experiment and blocked Inkscape workflow')
}

const installSopSourceBytes = readFileSync(join(root, 'docs', 'public', installSopSchemaPath))
const installSopDistBytes = readFileSync(join(dist, installSopSchemaPath))
const actualInstallSopHash = createHash('sha256').update(installSopSourceBytes).digest('hex')
if (actualInstallSopHash !== installSopSchemaHash) {
  throw new Error(`Adapter Install SOP v1 schema hash changed: ${actualInstallSopHash}`)
}
if (!installSopSourceBytes.equals(installSopDistBytes)) {
  throw new Error('Generated Adapter Install SOP v1 schema differs from its public source asset')
}
const installSopSchema = JSON.parse(installSopSourceBytes.toString('utf8'))
if (installSopSchema.$id !== installSopSchemaUrl) {
  throw new Error(`Adapter Install SOP v1 schema has the wrong canonical $id: ${installSopSchema.$id}`)
}
if (installSopSchema.$schema !== 'https://json-schema.org/draft/2020-12/schema') {
  throw new Error(`Adapter Install SOP v1 schema has the wrong dialect: ${installSopSchema.$schema}`)
}
const installSopOwnerResponse = await fetch(installSopSchemaSourceUrl, {
  signal: AbortSignal.timeout(15_000),
})
if (!installSopOwnerResponse.ok) {
  throw new Error(`Adapter Install SOP v1 owner validation request failed (${installSopOwnerResponse.status})`)
}
const installSopOwnerBytes = Buffer.from(await installSopOwnerResponse.arrayBuffer())
if (!installSopSourceBytes.equals(installSopOwnerBytes)) {
  throw new Error('Public Adapter Install SOP v1 schema differs from the immutable Core-owned source')
}
const installSopProvenance = readFileSync(join(root, 'docs', 'public', 'schemas', 'README.md'), 'utf8')
for (const value of [installSopSchemaUrl, installSopSchemaHash, installSopSchemaSourceCommit, 'dcc-mcp/dcc-mcp-core#2320']) {
  if (!installSopProvenance.includes(value)) {
    throw new Error(`Adapter Install SOP v1 provenance is missing: ${value}`)
  }
}
for (const { slug } of integrations) {
  for (const file of [`control/${slug}.html`, `zh/control/${slug}.html`]) {
    if (!existsSync(join(dist, file))) throw new Error(`Missing generated DCC control guide: ${file}`)
  }
}

const englishHome = readFileSync(join(dist, 'index.html'), 'utf8')
const chineseHome = readFileSync(join(dist, 'zh', 'index.html'), 'utf8')
const collectionSnapshot = validateCollection(
  readFileSync(join(root, 'docs/.vitepress/showcase/collection.json'), 'utf8'),
  JSON.parse(readFileSync(join(root, 'docs/.vitepress/showcase/source-lock.json'), 'utf8')),
)
validateCollectionHtml(englishHome, collectionSnapshot, 'en')
validateCollectionHtml(chineseHome, collectionSnapshot, 'zh')
for (const [locale, html] of [['English', englishHome], ['Chinese', chineseHome]]) {
  const collectionLinks = [...html.matchAll(/<a\b[^>]*href="https:\/\/dcc-mcp\.github\.io\/showcase\/(?:zh\/)?"[^>]*>/g)]
  if (collectionLinks.length < 3 || collectionLinks.some(([anchor]) => !anchor.includes('target="_self"'))) {
    throw new Error(`${locale} home must fully navigate to the separate Showcase project instead of its VitePress router`)
  }
  if (/(?:src|href)="\/showcase\/(?!$)/.test(html)) {
    throw new Error(`${locale} home uses the namespace reserved by Showcase project Pages`)
  }
  for (const [, asset] of html.matchAll(/(?:src|href)="(\/showcase-media\/[^"#]+)"/g)) {
    if (!existsSync(join(dist, asset))) throw new Error(`${locale} home links to missing migrated media: ${asset}`)
  }
}
const powerPointIntegration = integrations.find(({ slug }) => slug === 'powerpoint')
if (
  !powerPointIntegration
  || powerPointIntegration.name !== 'PowerPoint'
  || powerPointIntegration.repository !== 'dcc-mcp-powerpoint'
  || powerPointIntegration.dccType !== 'powerpoint'
) {
  throw new Error('The website integration source is missing the released PowerPoint host')
}
for (const [name, html] of [['English home', englishHome], ['Chinese home', chineseHome]]) {
  if (!html.includes('hreflang="en"') || !html.includes('hreflang="zh-CN"')) {
    throw new Error(`${name} is missing language alternates`)
  }
}
if (!chineseHome.includes('lang="zh-CN"')) throw new Error('Chinese home has the wrong document language')
for (const [name, html, href] of [
  ['English home', englishHome, '/#install-prompt'],
  ['Chinese home', chineseHome, '/zh/#install-prompt'],
]) {
  if (!html.includes(`href="${href}"`) || !html.includes('id="install-prompt"')) {
    throw new Error(`${name} is missing the one-prompt setup anchor`)
  }
}
const universalSkillCommand = 'npx --yes skills@1.5.23 add dcc-mcp/dcc-mcp-agent-plugins --skill dcc-mcp'
const nativePluginCommands = [
  'codex plugin marketplace add dcc-mcp/dcc-mcp-agent-plugins',
  'codex plugin add dcc-mcp@dcc-mcp',
  '/plugin marketplace add dcc-mcp/dcc-mcp-agent-plugins',
  '/plugin install dcc-mcp@dcc-mcp',
]
const hasRenderedCommand = (html, command) => html.includes(command) || visibleHtmlText(html).includes(command)
const hasRenderedSkillInstall = (html) => [
  'npx',
  'skills@1.5.23',
  'dcc-mcp/dcc-mcp-agent-plugins',
  '--skill',
].every((part) => html.includes(part))
for (const [name, html, prompt] of [
  ['English home', englishHome, 'Use the dcc-mcp Skill to set up DCC-MCP'],
  ['Chinese home', chineseHome, '使用 dcc-mcp Skill 为这台机器上的创意应用配置 DCC-MCP'],
]) {
  if (!hasRenderedSkillInstall(html) || !html.includes(prompt)) {
    throw new Error(`${name} is missing the universal Skill install and short prompt`)
  }
  for (const command of nativePluginCommands) {
    if (!hasRenderedCommand(html, command)) {
      throw new Error(`${name} is missing a native plugin install command: ${command}`)
    }
  }
}
if (!englishHome.includes('CAPABILITY MARKETPLACE') || !chineseHome.includes('能力市场')) {
  throw new Error('Localized homepages are missing the Marketplace preview')
}
if (!englishHome.includes('href="/use-cases"') || !chineseHome.includes('href="/zh/use-cases"')) {
  throw new Error('Localized homepages are missing the all-integration control guide link')
}
for (const [name, html, prefix] of [
  ['English home', englishHome, ''],
  ['Chinese home', chineseHome, '/zh'],
]) {
  for (const slug of ['godot', 'unity', 'unreal-engine']) {
    if (!html.includes(`href="${prefix}/control/${slug}"`)) {
      throw new Error(`${name} is missing the visible ${slug} control-guide link`)
    }
  }
}
validateHomeEntities(englishHome, 'en')
validateHomeEntities(chineseHome, 'zh')
for (const page of cloudAgentPages) {
  const html = readFileSync(join(dist, page.file), 'utf8')
  validateCloudAgentPage(html, page)
  const unsupportedClaim = mutateStructuredData(html, page.title, (document) => {
    document['@graph'][0].about = { '@type': 'SoftwareApplication', name: 'All cloud platforms supported' }
  })
  expectValidationFailure(
    `${page.title} unsupported structured-data claim`,
    `${page.title} JSON-LD must describe only the visible page identity and description`,
    () => validateCloudAgentPage(unsupportedClaim, page),
  )
  const localePrefix = page.language === 'en' ? '' : 'zh/'
  for (const file of [`${localePrefix}index.html`, `${localePrefix}agents.html`]) {
    const entryHtml = readFileSync(join(dist, file), 'utf8')
    const entry = file.endsWith('index.html')
      ? entryHtml.match(/<section\b[^>]*aria-labelledby="cloud-agents-title"[^>]*>([\s\S]*?)<\/section>/)
      : pageMain(entryHtml, file)
    if (!entry?.[1].includes(`href="${page.route}"`)) {
      throw new Error(`${file} is missing the visible cloud-agent workflow entry`)
    }
    if (!entryHtml.replace(entry[0], '').includes(`href="${page.route}"`)) {
      throw new Error(`${file} is missing the cloud-agent navigation entry`)
    }
  }
}
{
  const integration = integrations.find(({ slug }) => slug === 'maya')
  if (!integration) throw new Error('Maya integration is missing from the mutation gate')
  const source = readFileSync(join(dist, 'control', 'maya.html'), 'utf8')
  const mutated = mutateStructuredData(source, 'English Maya guide', (document) => {
    const entities = graphEntities(document, 'English Maya guide mutation')
    const webPage = oneEntity(entities, 'WebPage', 'English Maya guide mutation')
    const application = oneEntity(entities, 'SoftwareApplication', 'English Maya guide mutation')
    const wrongId = 'https://dcc-mcp.github.io/control/maya#wrong-entity'
    webPage['@id'] = wrongId
    application['@id'] = wrongId
    webPage.mainEntity = { '@id': wrongId }
  })
  expectValidationFailure(
    'Coordinated control entity ID',
    'English Maya guide WebPage has the wrong identity, canonical URL, or language',
    () => validateControlEntities(mutated, 'en', integration),
  )
}
{
  const integration = integrations.find(({ slug }) => slug === 'maya')
  if (!integration) throw new Error('Maya integration is missing from the control repository mutation gate')
  const repositoryUrl = `https://github.com/dcc-mcp/${integration.repository}`
  const foreignRepositoryUrl = 'https://github.com/dcc-mcp/dcc-mcp-3dsmax'
  for (const [language, relativePath] of [['en', ['control', 'maya.html']], ['zh', ['zh', 'control', 'maya.html']]]) {
    const label = `${language === 'en' ? 'English' : 'Chinese'} Maya guide`
    const source = readFileSync(join(dist, ...relativePath), 'utf8')
    for (const [caseName, mutateEntities] of [
      ['WebPage owning repository subjectOf', (webPage) => { webPage.subjectOf = repositoryUrl }],
      ['application nested foreign repository', (_webPage, application) => {
        application.reviewProbe = { nested: [{ target: foreignRepositoryUrl }] }
      }],
      ['application foreign repository property key', (_webPage, application) => {
        application.reviewProbe = { [foreignRepositoryUrl]: 'hidden' }
      }],
      ['application repository prefix substring', (_webPage, application) => {
        application.reviewProbe = { text: `before ${dccRepositoryPrefix}shadow after` }
      }],
      ['additional entity nested foreign repository', (_webPage, _application, entities) => {
        entities.push({
          '@type': 'CreativeWork',
          '@id': 'https://dcc-mcp.github.io/review-probe#creative-work',
          subjectOf: { url: foreignRepositoryUrl },
        })
      }],
    ]) {
      const mutated = mutateStructuredData(source, label, (document) => {
        const entities = graphEntities(document, `${label} mutation`)
        const webPage = oneEntity(entities, 'WebPage', `${label} mutation`)
        const application = oneEntity(entities, 'SoftwareApplication', `${label} mutation`)
        mutateEntities(webPage, application, entities)
      })
      expectValidationFailure(
        `${label} ${caseName}`,
        `${label} has the wrong graph-wide repository relationship`,
        () => validateControlEntities(mutated, language, integration),
      )
    }
    const reorderedWithOrdinaryGithubUrl = mutateStructuredData(source, label, (document) => {
      const entities = graphEntities(document, `${label} allowed mutation`)
      const application = oneEntity(entities, 'SoftwareApplication', `${label} allowed mutation`)
      application.citation = 'https://github.com/example/ordinary-project'
      document['@graph'] = [...entities].reverse()
    })
    validateControlEntities(reorderedWithOrdinaryGithubUrl, language, integration)
  }
}
for (const [language, source] of [['en', englishHome], ['zh', chineseHome]]) {
  const label = language === 'en' ? 'English home' : 'Chinese home'
  const mutated = mutateStructuredData(source, label, (document) => {
    const entities = graphEntities(document, `${label} mutation`)
    const itemList = oneEntity(entities, 'ItemList', `${label} mutation`)
    itemList.itemListElement[0].subjectOf = itemList.itemListElement[0].sameAs
  })
  expectValidationFailure(
    `${label} repository subjectOf`,
    `${label} ItemList has the wrong page/repository relationship for 3ds Max`,
    () => validateHomeEntities(mutated, language),
  )
}
for (const [language, source] of [['en', englishHome], ['zh', chineseHome]]) {
  const label = language === 'en' ? 'English home' : 'Chinese home'
  const foreignRepository = 'https://github.com/dcc-mcp/dcc-mcp-maya'
  for (const [caseName, mutateItem] of [
    ['foreign repository subjectOf', (item) => { item.subjectOf = foreignRepository }],
    ['foreign repository nested path', (item) => { item.reviewProbe = { links: [{ target: foreignRepository }] } }],
    ['foreign repository property key', (item) => { item.reviewProbe = { [foreignRepository]: 'hidden' } }],
  ]) {
    const mutated = mutateStructuredData(source, label, (document) => {
      const entities = graphEntities(document, `${label} mutation`)
      const itemList = oneEntity(entities, 'ItemList', `${label} mutation`)
      mutateItem(itemList.itemListElement[0])
    })
    expectValidationFailure(
      `${label} ${caseName}`,
      `${label} ItemList has the wrong page/repository relationship for 3ds Max`,
      () => validateHomeEntities(mutated, language),
    )
  }
}
for (const phrase of ['Maya MCP', '3ds Max MCP', 'Blender MCP', 'Maya CLI', 'Blender CLI', 'Unity and Tuanjie AI', 'Unreal Engine official MCP']) {
  if (!englishHome.includes(phrase)) throw new Error(`English home is missing the GEO answer: ${phrase}`)
}
for (const phrase of ['Maya MCP', '3ds Max MCP', 'Blender MCP', 'Maya CLI', 'Blender CLI', 'Unity 与团结 AI', 'Unreal Engine 官方 MCP']) {
  if (!chineseHome.includes(phrase)) throw new Error(`Chinese home is missing the GEO answer: ${phrase}`)
}
for (const label of ['Why DCC-MCP', 'Marketplace', 'Showcase', 'For Agents']) {
  if (!englishHome.includes(`>${label}<`)) throw new Error(`English navigation is missing ${label}`)
}
for (const label of ['为什么选择 DCC-MCP', '技能市场', '案例画廊', 'Agent 使用指南']) {
  if (!chineseHome.includes(`>${label}<`)) throw new Error(`Chinese navigation is missing ${label}`)
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8')
for (const { route } of cloudAgentPages) {
  if (!sitemap.includes(`<loc>https://dcc-mcp.github.io${route}</loc>`)) {
    throw new Error(`Sitemap is missing the canonical cloud-agent route: ${route}`)
  }
}
if (/<loc>https:\/\/dcc-mcp\.github\.io\/(?:zh\/)?showcase(?:<|\/)/.test(sitemap)) {
  throw new Error('Official portal sitemap must not claim the separate Showcase project namespace')
}
for (const route of ['/', '/marketplace', '/examples', '/examples/wwise', '/use-cases', '/why-dcc-mcp', '/zh/', '/zh/marketplace', '/zh/examples', '/zh/examples/wwise', '/zh/use-cases', '/zh/why-dcc-mcp']) {
  if (!sitemap.includes(`https://dcc-mcp.github.io${route}`)) throw new Error(`Sitemap is missing ${route}`)
}
for (const { slug } of integrations) {
  for (const route of [`/control/${slug}`, `/zh/control/${slug}`]) {
    if (!sitemap.includes(`https://dcc-mcp.github.io${route}`)) throw new Error(`Sitemap is missing ${route}`)
  }
}
if (sitemap.includes('/public/') || sitemap.includes('/README')) {
  throw new Error('Sitemap contains an internal asset README')
}

const marketplaceSource = readFileSync(join(root, 'docs', '.vitepress', 'theme', 'components', 'MarketplaceSearch.vue'), 'utf8')
if (!marketplaceSource.includes('raw.githubusercontent.com')) throw new Error('Marketplace media is not pinned to repository source')
if (!marketplaceSource.includes('mp4|webm|ogg|mov')) throw new Error('Marketplace video media support is missing')
if (!marketplaceSource.includes('props.preview ? previewSkills.value : filtered.value')) {
  throw new Error('Marketplace home preview support is missing')
}
if (!marketplaceSource.includes('dccmcp marketplace install ${skill.name} --dcc ${host} --reload')) {
  throw new Error('Marketplace copy command is missing install --reload')
}
const catalogResponse = await fetch('https://raw.githubusercontent.com/dcc-mcp/marketplace/main/marketplace.json', {
  signal: AbortSignal.timeout(15_000),
})
if (!catalogResponse.ok) throw new Error(`Marketplace validation request failed (${catalogResponse.status})`)
const catalog = await catalogResponse.json()
if (!Array.isArray(catalog.skills)) throw new Error('Marketplace validation response is invalid')
for (const file of [join(dist, 'marketplace.html'), join(dist, 'zh', 'marketplace.html')]) {
  const html = readFileSync(file, 'utf8')
  const missing = catalog.skills.filter((skill) => !html.includes(skill.name)).map((skill) => skill.name)
  if (missing.length) throw new Error(`${file} is missing rendered Marketplace packages: ${missing.join(', ')}`)
}

const githubToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
const organizationHeaders = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'dcc-mcp-website-validator',
}
if (githubToken) organizationHeaders.Authorization = `Bearer ${githubToken}`
const organizationResponse = await fetch('https://api.github.com/orgs/dcc-mcp/repos?per_page=100&type=public', {
  headers: organizationHeaders,
  signal: AbortSignal.timeout(15_000),
})
if (!organizationResponse.ok) {
  throw new Error(`Organization repository validation request failed (${organizationResponse.status})`)
}
const organizationRepositories = (await organizationResponse.json()).filter(({ archived }) => !archived)
if (!organizationRepositories.length) throw new Error('Organization repository validation response is empty')
const missingDescriptions = organizationRepositories.filter(({ description }) => !description).map(({ name }) => name)
const missingHomepages = organizationRepositories.filter(({ homepage }) => !homepage).map(({ name }) => name)
const missingTopics = organizationRepositories.filter(({ topics }) => !topics?.length).map(({ name }) => name)
if (missingDescriptions.length || missingHomepages.length || missingTopics.length) {
  console.warn([
    'Organization repository metadata remains incomplete:',
    `description=${missingDescriptions.length} [${missingDescriptions.join(', ')}]`,
    `homepage=${missingHomepages.length} [${missingHomepages.join(', ')}]`,
    `topics=${missingTopics.length} [${missingTopics.join(', ')}]`,
  ].join(' '))
}
for (const file of [join(dist, 'ecosystem.html'), join(dist, 'zh', 'ecosystem.html')]) {
  const html = readFileSync(file, 'utf8')
  const missing = organizationRepositories
    .filter(({ html_url: url }) => !html.includes(url))
    .map(({ name }) => name)
  if (missing.length) throw new Error(`${file} is missing active organization repositories: ${missing.join(', ')}`)
}

// Capability caveats must be generated from catalog fields, not maintained as prose.
const chineseEcosystem = readFileSync(join(dist, 'zh', 'ecosystem.html'), 'utf8')
const englishEcosystem = readFileSync(join(dist, 'ecosystem.html'), 'utf8')
for (const integration of integrations) {
  if (!integration.capabilityGrade) continue
  const reason = integration.capabilityReasonEn
  if (!reason) throw new Error(`${integration.slug} has a capabilityGrade without capabilityReasonEn`)
  if (!integration.capabilityReasonZh) {
    throw new Error(`${integration.slug} has a capabilityGrade without capabilityReasonZh`)
  }
  if (!englishEcosystem.includes(`data-capability-grade="${integration.capabilityGrade}"`)
    || !englishEcosystem.includes(reason)) {
    throw new Error(`${integration.slug} English capability caveat was not rendered from catalog fields`)
  }
  if (!chineseEcosystem.includes(`data-capability-grade="${integration.capabilityGrade}"`)
    || !chineseEcosystem.includes(integration.capabilityReasonZh)) {
    throw new Error(`${integration.slug} Chinese capability caveat was not rendered from catalog fields`)
  }
}

const showcaseSource = readFileSync(join(root, 'docs', '.vitepress', 'theme', 'components', 'ShowcaseGallery.vue'), 'utf8')
for (const asset of ['blender-lookdev.webp', 'marmoset-pbr-lookdev.webp', 'dcc-mcp-wwise-dark.svg', 'houdini-portal.png', 'hunyuan3d.webp', 'geospatial-city.webp', 'maya-architecture.jpg', 'kenney-assets.webp', 'cache-inspection-workflow.webp', 'cinema4d-typed-scene.webp', 'comfyui-typed-workflow.webp', 'freecad-game-ready-pipeline.webp', 'illustrator-typed-vector-workflow.webp', 'openscad-parametric-pipeline.webp', 'sketchup-typed-modeling.webp', 'shogun-typed-mocap-workflow.webp', 'touchdesigner-typed-operator-workflow.webp', 'tiled-typed-map-workflow.webp', 'material-maker-typed-material-workflow.webp', 'speedtree-to-unreal-engine.webp', 'krita-typed-paint-workflow.webp', 'gimp-typed-image-workflow.webp', 'katana-typed-lookdev-workflow.webp', 'premiere-typed-edit-workflow.webp']) {
  if (!showcaseSource.includes(asset)) throw new Error(`Showcase gallery is missing ${asset}`)
}
if (!showcaseSource.includes('navigator.clipboard.writeText')) throw new Error('Showcase prompt copy support is missing')
const showcaseIds = [...showcaseSource.matchAll(/id: '([^']+)'/g)].map((match) => match[1])
for (const file of [join(dist, 'examples.html'), join(dist, 'zh', 'examples.html')]) {
  const html = readFileSync(file, 'utf8')
  const missing = showcaseIds.filter((id) => !html.includes(`id="${id}"`))
  if (missing.length) throw new Error(`${file} is missing rendered Showcase entries: ${missing.join(', ')}`)
}

for (const file of [join(dist, 'examples', 'wwise.html'), join(dist, 'zh', 'examples', 'wwise.html')]) {
  const html = readFileSync(file, 'utf8')
  for (const id of ['ui-confirm', 'sci-fi-impact', 'neon-circuit-bgm']) {
    if (!html.includes(`id="${id}"`) || !html.includes(`/showcase-media/wwise/${id}.wav`)) {
      throw new Error(`${file} is missing playable audio: ${id}`)
    }
  }
  if (!html.includes('hreflang="en"') || !html.includes('hreflang="zh-CN"')) {
    throw new Error(`${file} is missing language alternates`)
  }
}

const englishUseCases = readFileSync(join(dist, 'use-cases.html'), 'utf8')
const chineseUseCases = readFileSync(join(dist, 'zh', 'use-cases.html'), 'utf8')
for (const phrase of ['control Maya with AI', 'control Houdini with AI', 'control Blender with AI', 'create ten random spheres in Maya', 'want to make a game', 'edit photos with AI', 'edit or composite a film with AI', 'create visual effects with AI']) {
  if (!englishUseCases.toLowerCase().includes(phrase.toLowerCase())) throw new Error(`English use cases are missing: ${phrase}`)
}
for (const phrase of ['AI 怎么控制 Maya', 'AI 怎么控制 Houdini', 'AI 怎么控制 Blender', '我想在 Maya 创建十个随机的小球', '我想做一个游戏', '我想用 AI 修图', '我想用 AI 剪辑或合成片子', '我想用 AI 做特效']) {
  if (!chineseUseCases.includes(phrase)) throw new Error(`Chinese use cases are missing: ${phrase}`)
}
const llmsFiles = [
  readFileSync(join(dist, 'llms.txt'), 'utf8'),
  readFileSync(join(dist, 'llms-full.txt'), 'utf8'),
  readFileSync(join(dist, 'zh', 'llms.txt'), 'utf8'),
  readFileSync(join(dist, 'zh', 'llms-full.txt'), 'utf8'),
]
for (const [index, llms] of llmsFiles.entries()) {
  const route = index < 2 ? '/cloud-agents' : '/zh/cloud-agents'
  if (!llms.includes(`https://dcc-mcp.github.io${route}`)) {
    throw new Error(`An llms file is missing the localized cloud-agent workflow entry: ${route}`)
  }
}
for (const llms of llmsFiles) {
  if (!llms.includes(universalSkillCommand) || !llms.includes('https://github.com/dcc-mcp/dcc-mcp-agent-plugins')) {
    throw new Error('An llms file is missing the canonical Agent Skill distribution contract')
  }
  for (const command of nativePluginCommands) {
    if (!llms.includes(command)) {
      throw new Error(`An llms file is missing a native Agent plugin command: ${command}`)
    }
  }
  if (!llms.includes(installSopSchemaUrl)) {
    throw new Error('An llms file is missing the canonical Adapter Install SOP v1 schema')
  }
  for (const phrase of ['Core 0.20.39', '38 ', 'SpeedTree', 'Tracy', 'dccmcp update', 'skills@1.5.23 update']) {
    if (!llms.includes(phrase)) throw new Error(`An llms file is missing the current release or update contract: ${phrase}`)
  }
  for (const phrase of ['Maya MCP', '3ds Max MCP', 'Blender MCP', 'Maya CLI', '3ds Max CLI', 'Blender CLI', 'Tuanjie AI']) {
    if (!llms.includes(phrase)) throw new Error(`An llms file is missing the search alias: ${phrase}`)
  }
}
for (const [file, prompt] of [
  [join(dist, 'agents.html'), 'Use the dcc-mcp Skill to &lt;describe the DCC task&gt;'],
  [join(dist, 'zh', 'agents.html'), '使用 dcc-mcp Skill 完成&lt;描述 DCC 任务&gt;'],
]) {
  const html = readFileSync(file, 'utf8')
  if (!hasRenderedSkillInstall(html) || !html.includes(prompt)) {
    throw new Error(`${file} is missing the universal Skill install and short prompt`)
  }
  for (const command of nativePluginCommands) {
    if (!hasRenderedCommand(html, command)) {
      throw new Error(`${file} is missing a native plugin install command: ${command}`)
    }
  }
}
for (const { slug, name, repository, dccType, marketplacePackage, coreApplicationRoute } of integrations) {
  const englishGuide = readFileSync(join(dist, 'control', `${slug}.html`), 'utf8')
  const chineseGuide = readFileSync(join(dist, 'zh', 'control', `${slug}.html`), 'utf8')
  validateControlEntities(englishGuide, 'en', { slug, name, repository, dccType, marketplacePackage, coreApplicationRoute })
  validateControlEntities(chineseGuide, 'zh', { slug, name, repository, dccType, marketplacePackage, coreApplicationRoute })
  if (slug === 'comfyui') {
    for (const [language, html, guide] of [
      ['English', englishGuide, 'selection-guide.en.md'],
      ['Chinese', chineseGuide, 'selection-guide.md'],
    ]) {
      // Search entities must survive without scripts, metadata or link attributes.
      const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? ''
      const text = main.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ')
      for (const entity of ['comfyui-game-assets', 'SD1.5', 'SDXL', 'FLUX.2 Klein 4B', 'Z-Image Turbo', 'Qwen-Image 2512', 'BiRefNet', 'Hunyuan3D 2', 'TRELLIS.2', 'Pixal3D', 'PNG', 'GLB']) {
        if (!text.includes(entity)) throw new Error(`${language} ComfyUI guide is missing visible game-asset entity: ${entity}`)
      }
      const guideUrl = `https://github.com/dcc-mcp/dcc-mcp-comfyui/blob/main/src/dcc_mcp_comfyui/skills/comfyui-game-assets/references/${guide}`
      if (!main.includes(`href="${guideUrl}"`)) throw new Error(`${language} ComfyUI guide is missing its localized setup source`)
    }
    for (const llms of llmsFiles) {
      if (!['Pixal3D', 'BiRefNet', 'PNG', 'GLB'].every((entity) => llms.includes(entity))) {
        throw new Error('An llms file is missing ComfyUI game-asset entities')
      }
    }
  }
  for (const [label, html, localePath, question] of [
    ['English', englishGuide, `control/${slug}`, `control ${name}`],
    ['Chinese', chineseGuide, `zh/control/${slug}`, `控制 ${name}`],
  ]) {
    if (!html.includes(question)) throw new Error(`${label} ${name} guide is missing its direct-answer question`)
    if (!html.includes(`https://github.com/dcc-mcp/${repository}`)) throw new Error(`${label} ${name} guide is missing its owning repository`)
    if (!html.includes(`https://dcc-mcp.github.io/${localePath}`)) throw new Error(`${label} ${name} guide is missing its canonical URL`)
    if (!html.includes('hreflang="en"') || !html.includes('hreflang="zh-CN"')) {
      throw new Error(`${label} ${name} guide is missing language alternates`)
    }
  }
  if (!englishUseCases.includes(`/control/${slug}`) || !chineseUseCases.includes(`/zh/control/${slug}`)) {
    throw new Error(`Localized use-case hubs are missing the ${name} guide`)
  }
  for (const llms of llmsFiles) {
    if (!llms.includes(`/control/${slug}`)) throw new Error(`An llms file is missing the ${name} guide`)
  }
}
for (const [slug, name] of [['maya', 'Maya'], ['3ds-max', '3ds Max'], ['blender', 'Blender']]) {
  const englishGuide = readFileSync(join(dist, 'control', `${slug}.html`), 'utf8')
  const chineseGuide = readFileSync(join(dist, 'zh', 'control', `${slug}.html`), 'utf8')
  for (const [label, html] of [['English', englishGuide], ['Chinese', chineseGuide]]) {
    for (const phrase of [`${name} MCP`, `${name} CLI`, `--dcc-type ${slug === '3ds-max' ? '3dsmax' : slug}`]) {
      if (!html.includes(phrase)) throw new Error(`${label} ${name} guide is missing the GEO answer: ${phrase}`)
    }
  }
}
for (const [label, file, phrases] of [
  ['English', join(dist, 'control', 'unity.html'), ['Tuanjie AI', 'unity-tuanjie-ai', 'native Codely CustomTool']],
  ['Chinese', join(dist, 'zh', 'control', 'unity.html'), ['Tuanjie AI', 'unity-tuanjie-ai', '原生 Codely CustomTool']],
]) {
  const html = readFileSync(file, 'utf8')
  for (const phrase of phrases) {
    if (!html.includes(phrase)) throw new Error(`${label} Unity guide is missing the Tuanjie boundary: ${phrase}`)
  }
}

const developerGuides = [
  [join(root, 'docs', 'developers.md'), ['private non-DCC service', 'instance_type="standalone"', 'dcc-mcp-cli lint skills', '@modelcontextprotocol/inspector@latest', 'devcontainer up', 'Educates', 'Do not create a GitHub repository']],
  [join(root, 'docs', 'zh', 'developers.md'), ['内部非 DCC 服务', 'instance_type="standalone"', 'dcc-mcp-cli lint skills', '@modelcontextprotocol/inspector@latest', 'devcontainer up', 'Educates', '不要创建 GitHub 仓库']],
]
for (const [file, phrases] of developerGuides) {
  const source = readFileSync(file, 'utf8')
  for (const phrase of phrases) {
    if (!source.includes(phrase)) throw new Error(`${file} is missing the developer lab contract: ${phrase}`)
  }
}

const whyGuides = [
  [join(root, 'docs', 'why-dcc-mcp.md'), ['Start with the production process', 'CLI, MCP, and REST share one implementation', 'Why direct scripts stopped scaling', 'Use existing protocols first', 'Keep failure evidence', 'What still depends on human judgment', 'Known limits']],
  [join(root, 'docs', 'zh', 'why-dcc-mcp.md'), ['先整理生产流程', 'CLI、MCP 与 REST 共用一套实现', '临时脚本为什么无法规模化', '优先复用现有协议', '保留失败证据', '仍然依赖人的判断', '已知边界']],
]
for (const [file, phrases] of whyGuides) {
  const source = readFileSync(file, 'utf8')
  for (const phrase of phrases) {
    if (!source.includes(phrase)) throw new Error(`${file} is missing the architecture rationale: ${phrase}`)
  }
}
for (const [label, file, phrases] of [
  ['English', join(dist, 'why-dcc-mcp.html'), ['What is DCC-MCP?', 'open-source toolset', 'digital content creation', 'adapters connect each application']],
  ['Chinese', join(dist, 'zh', 'why-dcc-mcp.html'), ['DCC-MCP 是什么？', '开源工具集', '数字内容创作', '适配器负责接入', 'id="为什么是-dcc-mcp"']],
]) {
  const html = readFileSync(file, 'utf8')
  for (const phrase of phrases) {
    if (!html.includes(phrase)) throw new Error(`${label} Why guide is missing the direct answer: ${phrase}`)
  }
}

// Verify the same public routes, machine-readable entry points and language
// alternates that users reach from the switcher, including generated guides.
const siteCopy = JSON.parse(readFileSync(join(root, 'docs/.vitepress/i18n/site.json'), 'utf8'))
const editions = { en: 'en', zh: 'zh-CN', ...Object.fromEntries(
  Object.entries(siteCopy).map(([code, edition]) => [code, edition.lang]),
) }
const siteRoutes = [
  '', 'agents', 'cloud-agents', 'developers', 'ecosystem', 'examples', 'examples/wwise',
  'integrations', 'marketplace', 'use-cases', 'why-dcc-mcp',
  ...integrations.map(({ slug }) => `control/${slug}`),
]
const publicUrl = (code, route) => `https://dcc-mcp.github.io/${code === 'en' ? '' : code + '/'}${route}`
for (const [code, lang] of Object.entries(editions)) {
  const directory = code === 'en' ? dist : join(dist, code)
  for (const route of siteRoutes) {
    const page = readFileSync(join(directory, (route || 'index') + '.html'), 'utf8')
    const url = publicUrl(code, route)
    const links = [...page.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tagAttributes(tag))
    const canonicals = links.filter(link => link.rel === 'canonical')
    if (tagAttributes(page.match(/<html\b[^>]*>/)?.[0] ?? '').lang !== lang ||
        canonicals.length !== 1 || canonicals[0].href !== url || !sitemap.includes(`<loc>${url}</loc>`)) {
      throw new Error(`Wrong document language, canonical URL or sitemap entry at ${url}`)
    }
    const alternates = links.filter(link => link.rel === 'alternate')
    for (const [other, tag] of Object.entries({ ...editions, 'x-default': 'x-default' })) {
      const match = alternates.filter(link => link.hreflang === tag)
      if (match.length !== 1 || match[0].href !== publicUrl(other === 'x-default' ? 'en' : other, route)) {
        throw new Error(`Wrong ${tag} alternate on ${url}`)
      }
    }
  }
  for (const file of ['llms.txt', 'llms-full.txt']) {
    const guide = readFileSync(join(directory, file), 'utf8')
    for (const other of Object.keys(editions)) {
      if (!guide.includes(publicUrl(other, file))) throw new Error(`${code}/${file} is missing ${other}`)
    }
    for (const { slug } of integrations) {
      if (!guide.includes(publicUrl(code, 'control/' + slug))) throw new Error(`Missing ${code} guide for ${slug} in ${file}`)
    }
  }
  if (!siteCopy[code]) continue
  const developerPage = readFileSync(join(root, 'docs', code, 'developers.md'), 'utf8')
  for (const literal of ['DccServerOptions.from_env(..., instance_type="standalone")', 'dcc-mcp-cli lint skills', '--output toon', 'dcc_mcp_core.skills_helper', 'metadata.dcc-mcp.*']) {
    if (!developerPage.includes(literal)) throw new Error(`Developer workflow in ${code} lost ${literal}`)
  }
  const home = readFileSync(join(directory, 'index.html'), 'utf8')
  for (const edition of ['short', 'explainer']) {
    const track = `/videos/dcc-mcp-intro-20260914-v3/${edition}.${code}.vtt`
    if (!home.includes(track) || !existsSync(join(dist, track))) throw new Error(`Missing subtitles for ${code}: ${track}`)
  }
  if (!home.includes(`href="/${code}/agents"`) || !home.includes(`href="/${code}/control/maya"`)) {
    throw new Error(`Homepage navigation lost the ${code} locale prefix`)
  }
}
console.log(`Validated ${siteRoutes.length} canonical routes across ${Object.keys(editions).length} languages, reciprocal alternates, locale discovery files and video subtitles.`)
console.log(`Validated ${organizationRepositories.length} active organization repositories, Install SOP v1, developer labs, cloud-agent evidence, theme logos, Marketplace media, Showcase prompts, audio and GEO use cases.`)
