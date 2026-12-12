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

const isZh = props.language === 'zh'
const prefix = localePrefix(props.language)

const graded = dccIntegrations.filter((entry) => (
  entry.capabilityGrade
  && (isZh ? entry.capabilityReasonZh : entry.capabilityReasonEn)
  && (!props.slug || entry.slug === props.slug)
)).map((entry) => {
  const grade = entry.capabilityGrade as string
  return {
    slug: entry.slug,
    name: entry.name,
    grade,
    label: gradeLabels[grade]?.[props.language] ?? gradeLabels[grade]?.en ?? grade,
    reason: (isZh ? entry.capabilityReasonZh : entry.capabilityReasonEn) as string,
    guideLink: `${prefix}/control/${entry.slug}`,
  }
})
</script>

<template>
  <ul v-if="graded.length" class="capability-caveats">
    <li v-for="item in graded" :key="item.slug" class="capability-caveat" :data-capability-grade="item.grade">
      <strong>{{ item.name }}</strong>
      — {{ isZh ? '能力分级' : 'Capability grade' }}:
      <span class="capability-grade-label">{{ item.label }}</span>
      <code>{{ item.grade }}</code>.
      {{ item.reason }}
      <a :href="item.guideLink">{{ isZh ? '查看操作指南' : 'Read the control guide' }}</a>.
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
