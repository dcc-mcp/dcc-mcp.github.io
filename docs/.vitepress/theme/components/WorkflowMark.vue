<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const props = defineProps<{ host: string }>()
const { isDark } = useData()
const icons = import.meta.glob<string>('../adapters/*/*.svg', { eager: true, import: 'default' })
const motif = computed(() => {
  const id = props.host.trim().toLowerCase()
  const host = id === 'roblox-studio' ? 'roblox' : id === 'epic-games' ? 'epic' : id
  return icons[`../adapters/${host}/${isDark.value ? 'dark' : 'light'}.svg`]
})
</script>

<template>
  <span class="workflow-mark" aria-hidden="true">
    <img v-if="motif" :src="motif" alt="" width="32" height="32" loading="lazy">
    <span v-else>{{ host.slice(0, 2).toUpperCase() }}</span>
  </span>
</template>

<style scoped>
.workflow-mark { display: grid; width: 1em; height: 1em; place-items: center; flex: none; color: var(--dcc-action); }
.workflow-mark > span { font-size: .5em; font-weight: 600; line-height: 1; }
.workflow-mark > img { width: 100%; height: 100%; object-fit: contain; }
</style>
