<script setup lang="ts">
import { dccIntegrations } from '../../dcc-integrations.mts'
import { localePrefix, type SiteLocale } from '../../i18n/locales'

const props = defineProps<{
  language: SiteLocale
  slug?: string
}>()

const gradeLabels: Record<string, Record<string, string>> = {
  verified: {
    en: 'Verified', zh: '已验证', de: 'Verifiziert', es: 'Verificado', fr: 'Vérifié',
    ja: '検証済み', ko: '검증됨', pt: 'Verificado', ru: 'Проверено',
  },
  partial: {
    en: 'Partial', zh: '部分验证', de: 'Teilweise', es: 'Parcial', fr: 'Partiel',
    ja: '一部検証済み', ko: '부분 검증', pt: 'Parcial', ru: 'Частично',
  },
  host_limited: {
    en: 'Host limited', zh: '受宿主限制', de: 'Host-begrenzt', es: 'Limitado por el host',
    fr: 'Limité par l’hôte', ja: 'ホスト制限', ko: '호스트 제한', pt: 'Limitado pelo host',
    ru: 'Ограничено хостом',
  },
  untested: {
    en: 'Untested', zh: '未测试', de: 'Ungetestet', es: 'Sin probar', fr: 'Non testé',
    ja: '未検証', ko: '미검증', pt: 'Não testado', ru: 'Не проверено',
  },
}

// Only English and Chinese carry field-driven reasons in the catalog. Other
// editions keep their own localized explanation in the ecosystem bullet, so
// showing the English reason there would mix languages (and drop that prose).
const reasonLocales = new Set(['en', 'zh'])
const gradeHeadings: Record<string, string> = {
  en: 'Capability grade:', zh: '能力分级：', de: 'Fähigkeitsstufe:', es: 'Nivel de capacidad:',
  fr: 'Niveau de capacité :', ja: '機能レベル：', ko: '기능 등급:', pt: 'Nível de capacidade:',
  ru: 'Уровень возможностей:',
}
const guideLabels: Record<string, string> = {
  en: 'Read the control guide', zh: '查看操作指南', de: 'Kontrollhandbuch lesen',
  es: 'Consultar la guía de control', fr: 'Consulter le guide de contrôle',
  ja: '操作ガイドを読む', ko: '제어 가이드 읽기', pt: 'Ler o guia de controle',
  ru: 'Читать руководство по управлению',
}
const localizedReasonNotices: Record<string, string> = {
  de: 'Die lokalisierte Erklärung steht im Eintrag unten',
  es: 'La explicación localizada está en la entrada siguiente',
  fr: 'L’explication localisée figure dans l’entrée ci-dessous',
  ja: 'ローカライズされた説明は下の項目に記載',
  ko: '현지화된 설명은 아래 항목에 표기',
  pt: 'A explicação localizada está na entrada abaixo',
  ru: 'Локализованное объяснение приведено в записи ниже',
}

const language = props.language
const isZh = language === 'zh'
const showsReason = reasonLocales.has(language)
const reasonField = isZh ? 'capabilityReasonZh' : 'capabilityReasonEn'
const gradeHeading = gradeHeadings[language] ?? gradeHeadings.en
const guideLabel = guideLabels[language] ?? guideLabels.en
const localizedReasonNotice = localizedReasonNotices[language] ?? ''
const prefix = localePrefix(language)

const graded = dccIntegrations.filter((entry) => (
  entry.capabilityGrade
  && (!showsReason || entry[reasonField])
  && (!props.slug || entry.slug === props.slug)
)).map((entry) => {
  const grade = entry.capabilityGrade as string
  return {
    slug: entry.slug,
    name: entry.name,
    grade,
    label: gradeLabels[grade]?.[language] ?? gradeLabels[grade]?.en ?? grade,
    reason: showsReason ? (entry[reasonField] as string) : '',
    guideLink: `${prefix}/control/${entry.slug}`,
  }
})
</script>

<template>
  <ul v-if="graded.length" class="capability-caveats">
    <li v-for="item in graded" :key="item.slug" class="capability-caveat" :data-capability-grade="item.grade">
      <strong>{{ item.name }}</strong>
      — {{ gradeHeading }}
      <span class="capability-grade-label">{{ item.label }}</span>
      <code>{{ item.grade }}</code>.
      <template v-if="item.reason">{{ item.reason }}</template>
      <template v-else>{{ localizedReasonNotice }}.</template>
      <a :href="item.guideLink">{{ guideLabel }}</a>.
    </li>
  </ul>
</template>

<style scoped>
.capability-caveats {
  list-style: none;
  margin: 16px 0 24px;
  padding: 0;
  display: grid;
  gap: 10px;
}
.capability-caveat {
  margin: 0;
  padding: 12px 16px;
  border: 1px solid var(--vp-c-divider);
  border-left: 3px solid var(--vp-c-brand-1);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 0.94em;
  line-height: 1.6;
}
.capability-grade-label {
  font-weight: 600;
}
.capability-caveat code {
  font-size: 0.9em;
  color: var(--vp-c-text-2);
}
</style>
