<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'

const props = defineProps<{ host: string }>()
// Only known host types may supply a path to a local SVG.
const motifs = ['maya', 'blender', 'houdini', 'nuke', 'unreal', 'zbrush', '3dsmax', 'c4d']
const motif = computed(() => motifs.includes(props.host) ? withBase(`/brand/workflows/${props.host}.svg`) : '')
</script>

<template>
  <span class="workflow-mark" aria-hidden="true">
    <span v-if="motif" class="motif" :style="{ maskImage: `url('${motif}')` }" />
    <span v-else>{{ host.slice(0, 2).toUpperCase() }}</span>
  </span>
</template>

<style scoped>
.workflow-mark {
  display: grid;
  width: 1em;
  height: 1em;
  place-items: center;
  flex: none;
  color: var(--dcc-action);
}
.workflow-mark > span { font-size: .5em; font-weight: 600; line-height: 1; }
.motif {
  width: 100%;
  height: 100%;
  background: currentColor;
  mask-size: contain;
  mask-position: center;
  mask-repeat: no-repeat;
}
</style>
