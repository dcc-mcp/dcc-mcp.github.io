import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { parse, compileScript } from 'vue/compiler-sfc'
import { createRenderer, createSSRApp, nextTick } from 'vue'
import { renderToString } from 'vue/server-renderer'

const root = fileURLToPath(new URL('../', import.meta.url))
const assetRoot = join(root, 'docs/public/brand')
const manifest = JSON.parse(readFileSync(join(assetRoot, 'artwork.json'), 'utf8'))
for (const asset of manifest.files) {
  const bytes = readFileSync(join(root, asset.file))
  // Match repository bytes on Windows checkouts with automatic CRLF conversion.
  const content = /\.(css|svg)$/.test(asset.file) ? bytes.toString('utf8').replaceAll('\r\n', '\n') : bytes
  assert.equal(createHash('sha256').update(content).digest('hex'), asset.outputSha256 ?? asset.sha256, asset.file)
}
const ids = ['model', 'rig', 'skin', 'anim', 'param', 'lookdev', 'code']
const translations = JSON.parse(readFileSync(join(root, 'docs/.vitepress/theme/components/AgentCrew.content.json'), 'utf8'))
for (const locale of ['en', 'zh', 'ja', 'ko', 'de', 'fr', 'es', 'pt', 'ru']) {
  const copy = translations[locale] ?? JSON.parse(readFileSync(join(root, 'docs/.vitepress/i18n', locale, 'home.json'), 'utf8')).AgentCrew
  assert.deepEqual(copy.roles.map(role => role.id), ids)
  for (const role of copy.roles) {
    assert(role.href.startsWith(locale === 'en' ? '/' : '/' + locale + '/'))
    assert(role.task && role.name)
    const purpose = role.purpose.trim()
    assert(purpose && !ids.includes(purpose.toLowerCase()), `${locale}/${role.id}: expected a display subtitle`)
    if (locale !== 'en') {
      const english = translations.en.roles.find(item => item.id === role.id)
      assert.notEqual(purpose, english.purpose, `${locale}/${role.id}: missing subtitle translation`)
    }
    for (const pose of ['look', 'idle']) {
      assert(manifest.files.some(asset => asset.source === `studio/pets/${role.id}/${pose}.svg`))
    }
  }
}
const componentPath = join(root, 'docs/.vitepress/theme/components/AgentCrew.vue')
const directory = mkdtempSync(join(root, 'node_modules/.crew-test-'))
try {
  const { descriptor } = parse(readFileSync(componentPath, 'utf8'))
  const compiled = compileScript(descriptor, { id: 'agent-crew-test', inlineTemplate: true })
  const result = await build({
    stdin: { contents: compiled.content, loader: 'ts', resolveDir: join(root, 'docs/.vitepress/theme/components') },
    bundle: true, format: 'esm', platform: 'node', external: ['vue'], write: false,
    plugins: [{
      name: 'site-base-fixture',
      setup(builder) {
        builder.onResolve({ filter: /^vitepress$/ }, () => ({ path: 'vitepress', namespace: 'fixture' }))
        builder.onLoad({ filter: /.*/, namespace: 'fixture' }, () => ({ contents: 'export const withBase = path => path' }))
      },
    }],
  })
  const modulePath = join(directory, 'crew.mjs')
  writeFileSync(modulePath, result.outputFiles[0].text)
  const { default: AgentCrew } = await import(pathToFileURL(modulePath).href)
  for (const locale of ['en', 'zh']) {
    const html = await renderToString(createSSRApp(AgentCrew, { locale }))
    assert.equal((html.match(/class="crew-role"/g) ?? []).length, 7)
    assert(!html.includes('.gif'), 'Server rendering must not auto-load animations')
    assert(html.includes(locale === 'zh' ? '角色示意' : 'Illustrated roles'))
  }
  const listeners = new Set()
  const query = {
    matches: false,
    addEventListener: (_, callback) => listeners.add(callback),
    removeEventListener: (_, callback) => listeners.delete(callback),
  }
  globalThis.window = { matchMedia: () => query }
  const node = (type, text = '') => ({ type, text, props: {}, children: [], parent: null })
  const renderer = createRenderer({
    createElement: node, createText: (text) => node('text', text), createComment: (text) => node('comment', text),
    setText: (item, text) => { item.text = text },
    setElementText: (item, text) => { item.text = text; item.children = [] },
    patchProp: (item, key, _old, value) => { item.props[key] = value },
    insert(item, parent, anchor = null) {
      if (item.parent) item.parent.children.splice(item.parent.children.indexOf(item), 1)
      const index = anchor ? parent.children.indexOf(anchor) : -1
      parent.children.splice(index < 0 ? parent.children.length : index, 0, item)
      item.parent = parent
    },
    remove(item) { item.parent.children.splice(item.parent.children.indexOf(item), 1) },
    parentNode: (item) => item.parent,
    nextSibling: (item) => item.parent?.children[item.parent.children.indexOf(item) + 1] ?? null,
  })
  const tree = node('root')
  const app = renderer.createApp(AgentCrew, { locale: 'en' })
  app.mount(tree)
  const all = (item) => [item, ...item.children.flatMap(all)]
  const images = () => all(tree).filter((item) => item.type === 'img')
  const roles = () => all(tree).filter((item) => item.props.class === 'crew-role')
  const toggle = all(tree).find((item) => item.type === 'button')
  const animated = () => all(tree).some(item => item.props.class === 'crew-roles animated')
  assert.equal(animated(), false)
  assert.deepEqual(images().map(item => item.props.src), ids.map((id, index) =>
    `/brand/specialists/${id}/${index ? 'idle' : 'look'}.svg`))
  toggle.props.onClick()
  await nextTick()
  assert.equal(animated(), true)
  toggle.props.onClick()
  await nextTick()
  assert.equal(animated(), false)
  toggle.props.onClick()
  await nextTick()
  for (const [index, id] of ids.entries()) {
    roles()[index].props.onClick()
    await nextTick()
    assert.equal(roles()[index].props['aria-pressed'], true)
    assert.equal(images()[index].props.src, `/brand/specialists/${id}/look.svg`)
    assert.equal(images().filter(item => item.props.src.endsWith('/look.svg')).length, 1)
    assert(all(tree).some(item => item.text === translations.en.roles[index].task))
  }
  query.matches = true
  listeners.forEach((callback) => callback())
  await nextTick()
  assert.equal(toggle.props.disabled, true)
  assert.equal(animated(), false)
  query.matches = false
  listeners.forEach((callback) => callback())
  await nextTick()
  assert.equal(toggle.props.disabled, false)
  assert.equal(animated(), false, 'Preference changes must not restart animation')
  app.unmount()
  assert.equal(listeners.size, 0)
  delete globalThis.window
  console.log('Agent crew: bilingual SSR, static defaults, role switching, animation pause, reduced motion and cleanup passed.')
} finally {
  rmSync(directory, { recursive: true, force: true })
}
