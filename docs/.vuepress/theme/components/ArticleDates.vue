<script setup lang="ts">
defineProps<{ created: string, updated: string }>()
const time = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <div class="metadata">
    <time :datetime="created">创建于 {{ time.format(new Date(created)) }}</time>
    <time :datetime="updated">更新于 {{ time.format(new Date(updated)) }}</time>
  </div>
</template>
