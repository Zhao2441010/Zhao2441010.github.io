<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useDarkMode } from 'vuepress-theme-plume/composables'

const dark = useDarkMode()
const mounted = ref(false)
onMounted(() => { mounted.value = true })
const label = computed(() => mounted.value && dark.value ? '切换到浅色模式' : '切换到深色模式')
</script>

<template>
  <button type="button" class="theme-toggle" :aria-label="label" :title="label" @click="dark = !dark">
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"
         fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
      <path class="moon" d="M21 12.8A9 9 0 1 1 11.2 3A7.3 7.3 0 0 0 21 12.8Z" />
      <g class="sun">
        <circle cx="12" cy="12" r="4.25" />
        <path d="M12 1.8v2.4 M12 19.8v2.4 M1.8 12h2.4 M19.8 12h2.4 M4.8 4.8l1.7 1.7 M17.5 17.5l1.7 1.7 M4.8 19.2l1.7-1.7 M17.5 6.5l1.7-1.7" />
      </g>
    </svg>
  </button>
</template>

<style scoped>
.theme-toggle { width: 44px; height: 44px; }
.theme-toggle svg { display: block; margin: auto; }
.theme-toggle:hover { color: var(--ink); }
.sun, [data-theme="dark"] .moon { display: none; }
[data-theme="dark"] .sun { display: inline; }
.drawer .theme-toggle svg { margin-left: 0; }
</style>
