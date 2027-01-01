<script setup lang="ts">
import { useVersion } from '../useVersion'

defineProps<{ to: string, state?: Record<string, number> }>()
const { versionPath, needsReload } = useVersion()
</script>

<template>
  <a v-if="needsReload" :href="versionPath(to)"><slot /></a>
  <RouterLink v-else :to="state ? { path: versionPath(to), state } : versionPath(to)"><slot /></RouterLink>
</template>
