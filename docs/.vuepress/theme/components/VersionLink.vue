<script setup lang="ts">
import { useVersion } from '../useVersion'
import { previewBackground } from '../proBackground'

const props = defineProps<{ to: string, state?: Record<string, number> }>()
const { versionPath, needsReload, pro } = useVersion()
const events = { pointerenter: preview, focus: preview, pointerdown: preview }
function preview() {
  if (pro.value && props.to.startsWith('/knowledge/')) previewBackground(props.to)
}
</script>

<template>
  <a v-if="needsReload" v-on="events" :href="versionPath(to)"><slot /></a>
  <RouterLink v-else v-on="events" :to="state ? { path: versionPath(to), state } : versionPath(to)"><slot /></RouterLink>
</template>
