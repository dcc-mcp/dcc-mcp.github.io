<script setup lang="ts">
import { type SiteLocale, localePrefix } from '../../i18n/locales'
import { useHomeTranslations } from '../data/home-translations'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ locale: SiteLocale }>()
const translations = useHomeTranslations()
const localCopy = computed(() => translations?.value?.HomeHero)
const apps = [
  { name: 'Maya', logo: 'maya.svg' },
  { name: 'Blender', logo: 'blender.svg' },
  { name: 'Houdini', logo: 'houdini.svg' },
  { name: 'Unreal', logo: 'unreal.svg', invert: true },
  { name: 'Photoshop', logo: 'photoshop.png' },
  { name: '3ds Max', logo: '3dsmax.png' },
] as const
const active = ref(0)
const currentApp = computed(() => apps[active.value])
let timer: ReturnType<typeof setInterval> | undefined

function stopRotation() {
  clearInterval(timer)
  timer = undefined
}

function syncRotation() {
  stopRotation()
  if (document.hidden) return
  timer = setInterval(() => { active.value = (active.value + 1) % apps.length }, 3200)
}

onMounted(() => {
  document.addEventListener('visibilitychange', syncRotation)
  syncRotation()
})

onBeforeUnmount(() => {
  stopRotation()
  document.removeEventListener('visibilitychange', syncRotation)
})

const copy = computed(() => localCopy.value ?? (props.locale === 'zh' ? {
  eyebrow: '连接你已经在用的工具', title: '让工作流', appPrefix: '连接', punctuation: '等软件。',
  accessibleTitle: '让工作流连接 Maya、Blender、Houdini 等软件，由 Agent 协调制作、检查与交付。',
  description: '给 Agent 一个目标。DCC-MCP 通过经过验证的工具，把制作、检查和交付串起来；团队继续使用熟悉的软件、脚本和服务。',
  start: '接入你的工作流', explore: '浏览真实案例', note: '开源 · 本地运行 · 基于现有工具', prefix: '/zh',
} : {
  eyebrow: 'CONNECT THE TOOLS YOU ALREADY USE', title: 'Connect your pipeline', appPrefix: 'to', punctuation: '.',
  accessibleTitle: 'Connect your existing pipeline to Maya, Blender, Houdini, and the creative applications your team already uses.',
  description: 'Give your agent a goal. DCC-MCP connects verified tools across production, review, and delivery, so your team can keep its software, scripts, and handoffs.',
  start: 'Connect your pipeline', explore: 'See real workflows', note: 'Open source · Runs locally · Works with your tools', prefix: '',
}))
</script>

<template>
  <header class="home-hero" aria-labelledby="home-title">
    <p class="home-eyebrow">{{ copy.eyebrow }}</p>
    <h1 id="home-title" :aria-label="copy.accessibleTitle">
      <span class="hero-title-static" aria-hidden="true">{{ copy.title }}</span>
      <span class="hero-app-line" aria-hidden="true">
        <span v-if="copy.appPrefix" class="hero-app-prefix">{{ copy.appPrefix }}</span>
        <span class="hero-app-rotator">
          <Transition name="hero-app" mode="out-in">
            <span :key="currentApp.name" class="hero-app-name">
              <img :src="`/dcc-logos/${currentApp.logo}`" alt="" :class="{ 'dcc-logo-invert-dark': 'invert' in currentApp && currentApp.invert }" width="48" height="48">
              <span>{{ currentApp.name }}</span>
            </span>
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
    <div class="home-hero-voxy-stage">
      <a class="home-hero-voxy-card" href="https://github.com/dcc-mcp/dcc-buddy" target="_blank" rel="noreferrer">
        <img
          src="/dcc-mcp-voxy-banner.gif"
          :alt="locale === 'zh' ? 'Voxy 观察 Blender、Houdini 和 Unreal Engine，把任务分派给 Rig、Param 和 Lookdev 专员，并逐项校验结果' : 'Voxy observes Blender, Houdini and Unreal Engine, hands tasks to Rig, Param and Lookdev specialists, and verifies each result'"
          width="2172"
          height="724"
          loading="eager"
        >
        <span class="home-hero-voxy-caption">
          <span class="home-hero-voxy-dot" aria-hidden="true"></span>
          <span>{{ locale === 'zh' ? 'Voxy 实时协作演示 · 观察 → 规划 → 执行 → 校验' : 'Voxy live orchestration · Observe → Plan → Act → Verify' }}</span>
        </span>
      </a>
    </div>
  </header>
</template>

<style scoped>
.home-hero-voxy-stage {
  margin-top: 36px;
}

.home-hero-voxy-card {
  display: block;
  position: relative;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider, rgba(60, 60, 67, 0.14));
  background: #f6f9fd;
  box-shadow: 0 12px 36px rgba(15, 23, 42, 0.08);
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s ease;
  text-decoration: none;
}

.home-hero-voxy-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 44px rgba(22, 185, 230, 0.16);
  border-color: rgba(22, 185, 230, 0.45);
}

.home-hero-voxy-card img {
  display: block;
  width: 100%;
  height: auto;
}

.home-hero-voxy-caption {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  font-size: 12px;
  color: var(--dcc-muted, #64748b);
  border-top: 1px solid var(--vp-c-divider, rgba(60, 60, 67, 0.1));
  background: var(--vp-c-bg-soft, rgba(255, 255, 255, 0.85));
}

.home-hero-voxy-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #16b9e6;
  box-shadow: 0 0 0 0 rgba(22, 185, 230, 0.55);
  animation: voxyPulse 2.2s ease-out infinite;
  flex-shrink: 0;
}

@keyframes voxyPulse {
  0% { box-shadow: 0 0 0 0 rgba(22, 185, 230, 0.55); }
  70% { box-shadow: 0 0 0 7px rgba(22, 185, 230, 0); }
  100% { box-shadow: 0 0 0 0 rgba(22, 185, 230, 0); }
}

@media (max-width: 640px) {
  .home-hero-voxy-stage {
    margin-top: 24px;
  }
  .home-hero-voxy-card {
    border-radius: 12px;
  }
}
</style>
