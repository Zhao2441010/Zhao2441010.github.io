<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import VersionLink from './VersionLink.vue'
import { parentKeys, type Domain } from '../knowledge'
import { read, save } from '../useReading'

const props = defineProps<{ domain: Domain, active?: string, expanded: Set<string> }>()
const emit = defineEmits<{ toggle: [key: string] }>()
const panel = ref<HTMLElement>()
const visible = computed(() => props.domain.rows.filter(row =>
  parentKeys(row.parents).every(key => props.expanded.has(key)),
))

function saveScroll() {
  if (panel.value?.clientHeight)
    save('tree:' + props.domain.slug, String(panel.value.scrollTop), 'sessionStorage')
}
async function locate(folder?: string) {
  await nextTick()
  const el = panel.value
  if (!el?.clientHeight) return
  el.scrollTop = Number(read('tree:' + props.domain.slug, 'sessionStorage')) || 0
  const target = folder ? el.querySelector<HTMLElement>('[data-folder="' + CSS.escape(folder) + '"]')
    : el.querySelector<HTMLElement>('[aria-current=page]')
  if (folder) target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'nearest' })
}
onMounted(() => locate())
defineExpose({ locate })
</script>

<template>
  <div ref="panel" class="knowledge-directory" @scroll.passive="saveScroll">
    <VersionLink class="domain-root" :to="domain.path">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9v6"/>
      </svg>
      {{ domain.name }}
    </VersionLink>
    <template v-for="row in visible" :key="'key' in row ? 'dir:' + row.key : row.id">
      <button v-if="'key' in row" class="directory-entry folder" :data-folder="row.key"
              :style="{ '--depth': row.parents.length }" :disabled="row.empty"
              :aria-expanded="row.empty ? undefined : expanded.has(row.key)" @click="emit('toggle', row.key)">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path v-if="row.empty" d="M1.5 3h5l2 2h6v8h-13z" stroke-linejoin="round"/>
          <path v-else d="M6 3l5 5-5 5"/>
        </svg>
        {{ row.title }}
      </button>
      <VersionLink v-else class="directory-entry" :to="row.path" :style="{ '--depth': row.parents.length }"
                   :aria-current="active === row.id ? 'page' : undefined">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 1.5h6l4 4v9H3zM9 1.5v4h4M5.5 8.5h5M5.5 11h4"/>
        </svg>
        {{ row.title }}
      </VersionLink>
    </template>
  </div>
</template>

<style>
.knowledge-directory { overflow: auto; overscroll-behavior: contain; max-height: 100%; }
.drawer .knowledge-directory { max-height: calc(100dvh - 122px); }
.site-shell .knowledge-directory :is(a, button) {
  display: flex; align-items: center; gap: 9px; line-height: 1.65; white-space: normal;
  text-align: left; overflow-wrap: anywhere; width: 100%;
}
.knowledge-directory svg { flex: none; }
.knowledge-directory .domain-root {
  font: 600 22px "STKaiti", "KaiTi", serif;
  letter-spacing: .12em;
  padding: 0 10px 14px;
  margin-bottom: 10px;
  border-bottom: 1px solid var(--vp-c-divider);
}
.knowledge-directory .directory-entry {
  font-size: 15px; padding: 10px 6px 10px calc(7px + var(--depth) * 13px); border-radius: 6px;
}
.knowledge-directory .folder { font-weight: 550; }
.knowledge-directory .folder[aria-expanded=true] svg { transform: rotate(90deg); }
.site-shell .knowledge-directory :disabled { color: var(--vp-c-text-2); cursor: default; text-decoration: none; }
.site-shell .knowledge-directory .directory-entry:not(:disabled):is(:hover,[aria-current=page]) {
  background: color-mix(in srgb, var(--ink) 10%, transparent);
  color: var(--ink);
  text-decoration: none;
}
.drawer-tabs { display: flex; gap: 26px; margin-bottom: 22px; }
.drawer-tabs [aria-pressed=true] { color: var(--ink); border-bottom: 2px solid; }
</style>
