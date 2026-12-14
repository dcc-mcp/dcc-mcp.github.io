// Guards the localized capability caveat contract: field-driven reasons exist
// only in English and Chinese. The other configured editions must not display
// the English reason; they keep a localized explanation in the ecosystem bullet.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const component = readFileSync(
  join(root, 'docs', '.vitepress', 'theme', 'components', 'CapabilityCaveat.vue'),
  'utf8',
)

// English and Chinese are the two catalog locales with field-driven reasons.
assert.match(component, /const reasonLocales = new Set\(\['en', 'zh'\]\)/)
// The reason is only interpolated when the locale is in that set.
assert.match(component, /reason: showsReason \?/)

const localizedEditions = ['de', 'es', 'fr', 'ja', 'ko', 'pt', 'ru']

// The localized notice for each edition must be present in the component, so
// readers never see an English sentence where a localized one is expected.
const noticeByLocale = {
  de: 'Die lokalisierte Erklärung',
  es: 'La explicación localizada',
  fr: 'L’explication localisée',
  ja: 'ローカライズされた説明',
  ko: '현지화된 설명',
  pt: 'A explicação localizada',
  ru: 'Локализованное объяснение',
}
for (const locale of localizedEditions) {
  assert.ok(component.includes(noticeByLocale[locale]), `${locale} localized reason notice is missing`)
}

// Each localized ecosystem page keeps its own Kdenlive caveat in the project
// bullet rather than pointing readers at the English explanation above.
const stalePointers = {
  de: 'Die Fähigkeitsstufe ist oben aufgeführt',
  es: 'El nivel de capacidad figura más arriba',
  fr: 'Le niveau de capacité figure ci-dessus',
  ja: '機能レベルは上記を参照してください',
  ko: '기능 등급은 위를 참조하십시오',
  pt: 'O nível de capacidade está indicado acima',
  ru: 'Уровень возможностей указан выше',
}
// Each localized page now reflects the backfilled grade: bounded MLT render is
// verified by the green CI run, while editor UI and the native bridge remain
// untested. Guard both halves so the stale "render not verified" prose cannot
// creep back into any edition.
const kdenliveWarnings = {
  de: 'grünen CI-Lauf',
  es: 'ejecución de CI correcta',
  fr: 'exécution CI réussie',
  ja: '成功したCI実行',
  ko: '성공한 CI 실행',
  pt: 'execução de CI bem-sucedida',
  ru: 'успешным запуском CI',
}
const kdenliveUntested = {
  de: 'Editor-UI und die experimentelle native Brücke bleiben ungeprüft',
  es: 'la interfaz del editor y el puente nativo experimental siguen sin probarse',
  fr: 'l’interface de l’éditeur et le pont natif expérimental restent non vérifiés',
  ja: 'エディターUIと実験的なネイティブブリッジは未検証',
  ko: '편집기 UI와 실험적 네이티브 브리지는 여전히 검증되지 않았습니다',
  pt: 'a interface do editor e a ponte nativa experimental permanecem não testadas',
  ru: 'интерфейс редактора и экспериментальный нативный мост остаются непроверенными',
}

for (const locale of localizedEditions) {
  const page = readFileSync(join(root, 'docs', locale, 'ecosystem.md'), 'utf8')
  assert.ok(!page.includes(stalePointers[locale]), `${locale} still points readers to the English grade section`)
  assert.ok(page.includes(kdenliveWarnings[locale]), `${locale} lost its localized Kdenlive render evidence`)
  assert.ok(page.includes(kdenliveUntested[locale]), `${locale} lost its localized Kdenlive editor/native-bridge caveat`)
}

console.log('Capability caveat localization contracts passed: no English reasons in non-catalog locales, backfilled render evidence and untested warnings retained.')
