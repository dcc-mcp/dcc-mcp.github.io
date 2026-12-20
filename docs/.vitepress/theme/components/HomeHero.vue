<script setup lang="ts">
import { type SiteLocale, localePrefix } from '../../i18n/locales'
import { useHomeTranslations } from '../data/home-translations'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ locale: SiteLocale }>()
const translations = useHomeTranslations()
const localCopy = computed(() => translations?.value?.HomeHero)
const apps = ['Maya', 'Blender', 'Houdini', 'Unreal', 'Photoshop', '3ds Max'] as const
const active = ref(0)
const currentApp = computed(() => apps[active.value])
let motionPreference: MediaQueryList | undefined
let timer: ReturnType<typeof setInterval> | undefined

function stopRotation() {
  clearInterval(timer)
  timer = undefined
}

function syncRotation() {
  stopRotation()
  if (document.hidden || motionPreference?.matches) return
  timer = setInterval(() => { active.value = (active.value + 1) % apps.length }, 3200)
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
  motionPreference.addEventListener('change', syncRotation)
  document.addEventListener('visibilitychange', syncRotation)
  syncRotation()
})

onBeforeUnmount(() => {
  motionPreference?.removeEventListener('change', syncRotation)
  stopRotation()
  document.removeEventListener('visibilitychange', syncRotation)
})

const copy = computed(() => localCopy.value ?? (props.locale === 'zh' ? {
  voxyAlt: '小L、小X和小C在纸鹤工作室', voxyLink: '认识三位搭档',
  eyebrow: '连接你已经在用的工具', title: '让工作流', appPrefix: '连接', punctuation: '等软件。',
  accessibleTitle: '让工作流连接 Maya、Blender、Houdini 等软件，由 Agent 协调制作、检查与交付。',
  description: '给 Agent 一个目标。DCC-MCP 通过经过验证的工具，把制作、检查和交付串起来；团队继续使用熟悉的软件、脚本和服务。',
  start: '接入你的工作流', explore: '浏览真实案例', note: '开源 · 本地运行 · 基于现有工具', prefix: '/zh',
} : {
  voxyAlt: 'Xiao L, Xiao X and Xiao C in the paper crane studio', voxyLink: 'Meet the team',
  eyebrow: 'CONNECT THE TOOLS YOU ALREADY USE', title: 'Connect your pipeline', appPrefix: 'to', punctuation: '.',
  accessibleTitle: 'Connect your existing pipeline to Maya, Blender, Houdini, and the creative applications your team already uses.',
  description: 'Give your agent a goal. DCC-MCP connects verified tools across production, review, and delivery, so your team can keep its software, scripts, and handoffs.',
  start: 'Connect your pipeline', explore: 'See real workflows', note: 'Open source · Runs locally · Works with your tools', prefix: '',
}))
</script>

<template>
  <header class="home-hero" aria-labelledby="home-title">
    <div class="home-hero-copy">
      <p class="home-eyebrow">{{ copy.eyebrow }}</p>
      <h1 id="home-title" :aria-label="copy.accessibleTitle">
        <span class="hero-title-static" aria-hidden="true">{{ copy.title }}</span>
        <span class="hero-app-line" aria-hidden="true">
          <span v-if="copy.appPrefix" class="hero-app-prefix">{{ copy.appPrefix }}</span>
          <span class="hero-app-rotator">
            <Transition name="hero-app" mode="out-in">
              <span :key="currentApp" class="hero-app-name">{{ currentApp }}</span>
            </Transition>
          </span>
          <span v-if="copy.punctuation" class="hero-app-punctuation">{{ copy.punctuation }}</span>
        </span>
      </h1>
      <p class="home-hero-description">{{ copy.description }}</p>
      <div class="home-actions">
        <a class="site-button primary" :href="`${localePrefix(locale)}/#install-prompt`">{{ copy.start }} <span aria-hidden="true">↗</span></a>
        <a class="site-button secondary" :href="`https://dcc-mcp.github.io/showcase/${locale === 'zh' ? 'zh/' : ''}`" target="_self">{{ copy.explore }} <span aria-hidden="true">→</span></a>
      </div>
      <p class="home-hero-note">{{ copy.note }}</p>
    </div>
    <a class="home-hero-voxy" href="https://github.com/dcc-mcp/agent-buddy" target="_blank" rel="noreferrer">
      <img src="/brand/studio.webp" :alt="copy.voxyAlt" width="1672" height="941" fetchpriority="high">
      <span>
        <img src="/brand/dcc-buddy-light.svg" class="buddy-logo light" width="421" height="96" alt="DCC Buddy">
        <img src="/brand/dcc-buddy-dark.svg" class="buddy-logo dark" width="421" height="96" alt="DCC Buddy">
        <span>{{ copy.voxyLink }} <span aria-hidden="true">↗</span></span>
      </span>
    </a>
  </header>
</template>
