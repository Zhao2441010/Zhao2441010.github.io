<script setup lang="ts">
import { useVersion } from '../useVersion'

defineProps<{ to: string }>()
const { versionPath, needsReload } = useVersion()
</script>

<template>
  <a v-if="needsReload" :href="versionPath(to)"><slot /></a>
  <RouterLink v-else :to="versionPath(to)"><slot /></RouterLink>
</template>
