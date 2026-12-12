<script setup lang="ts">
import WorkflowMark from './WorkflowMark.vue'
import { type SiteLocale, localePrefix, formatMessage } from '../../i18n/locales'
import { useHomeTranslations } from '../data/home-translations'
import { computed } from 'vue'
import { dccIntegrations, releasedIntegrations } from '../../dcc-integrations.mts'
const props = defineProps<{ locale: SiteLocale }>()
const translations = useHomeTranslations()
const localCopy = computed(() => translations?.value?.HomeIntegrations)
const prefix = computed(() => localePrefix(props.locale))
const copy = computed(() => localCopy.value ?? (props.locale === 'zh' ? {
  title: '你在用的工具，进入同一条工作流。', description: '从游戏引擎、三维与材质，到音频和后期。让 Agent 进入团队已经在用的工具。',
  catalog: `Core 0.20.39 的版本目录包含 ${releasedIntegrations.length} 个适配器标识；各集成的安装条件、独立发布状态与验证范围，请查看对应指南。`,
  all: `查看全部 ${dccIntegrations.length} 项集成指南`, directory: '找到我的软件', evidence: '查看版本目录',
} : {
  title: 'The tools you use, in one workflow.', description: 'Game engines, 3D, look development, audio, and post. Bring your agent into the tools already in production.',
  catalog: `The Core 0.20.39 catalog lists ${releasedIntegrations.length} adapter identifiers. Each guide explains installation requirements, independent releases, and verification limits.`,
  all: `Explore all ${dccIntegrations.length} integration guides`, directory: 'Find your tools', evidence: 'Read the versioned catalog',
}))
const featured = new Set([
  'maya', 'blender', 'houdini', 'unreal-engine', 'photoshop', 'unity', 'nuke', 'godot',
  '3ds-max', 'cinema-4d', 'zbrush',
])
const featuredApps = dccIntegrations.filter(app => featured.has(app.slug))
</script>
<template>
  <section class="home-section home-integrations" aria-labelledby="integrations-title">
    <div class="section-intro"><h2 id="integrations-title">{{ copy.title }}</h2><p>{{ copy.description }}</p></div>
    <div id="integration-marquee" class="integration-shortcuts">
      <a v-for="app in featuredApps" :key="app.slug" :href="`${prefix}/control/${app.slug}`">
        <WorkflowMark :host="app.dccType || app.slug" />{{ app.name }}
      </a>
    </div>
    <details class="integration-disclosure">
      <summary>{{ formatMessage(copy.all, { total: dccIntegrations.length }) }}</summary>
      <p class="integration-catalog-note">{{ formatMessage(copy.catalog, { released: releasedIntegrations.length }) }} <a href="/catalog/core-v0.20.39-dcc-types.json">{{ copy.evidence }}</a></p>
      <div class="integration-directory">
        <a v-for="app in dccIntegrations" :key="app.slug" :href="`${prefix}/control/${app.slug}`">
          <WorkflowMark :host="app.dccType || app.slug" />{{ app.name }} <span class="integration-arrow" aria-hidden="true">↗</span>
        </a>
      </div>
    </details>
    <a class="text-link" :href="`${prefix}/use-cases`">{{ copy.directory }} <span aria-hidden="true">→</span></a>
  </section>
</template>
