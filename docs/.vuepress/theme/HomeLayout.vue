<script setup lang="ts">
import VersionLink from './components/VersionLink.vue'
import { computed } from 'vue'
import { useBackground } from './useBackground'
import { useVersion } from './useVersion'
import { withBase } from 'vuepress/client'
import { domains } from '../navbar'
import { requestDirectory } from './useKnowledgeMenu'
import SiteHeader from './components/SiteHeader.vue'
const image = useBackground(computed(() => withBase('/home.png')))
const { pro } = useVersion()
</script>

<template>
  <div class="site-shell">
    <SiteHeader />
    <main class="home">
      <div v-if="image" class="panorama" :class="{ original: pro }" aria-hidden="true"
           :style="{ backgroundImage: 'url(' + image + ')' }" />
      <nav aria-label="知识库入口">
        <VersionLink v-for="item in domains" :key="item.path" :to="item.path"
                     @click.left.exact="requestDirectory(item.path)">
          {{ item.name }}
        </VersionLink>
      </nav>
    </main>
    <footer>
      <a href="https://github.com/Zhao2441010">个人 GitHub</a>
      <a href="https://github.com/Zhao2441010/Zhao2441010.github.io">网站源码</a>
      <a href="https://github.com/pengzhanbo/vuepress-theme-plume">主题来源</a>
    </footer>
  </div>
</template>

<style scoped>
.home {
  flex: 1;
  display: grid;
  place-items: center;
  position: relative;
  isolation: isolate;
  padding: 24px 12px;
}

.home .panorama { background-position: left bottom; }
.home .original { position: absolute; }

nav {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(132px, 1fr));
  gap: clamp(12px, 2vw, 32px);
  width: min(100%, 720px);
}

nav a {
  display: grid;
  place-items: center;
  min-height: clamp(60px, 10vh, 96px);
  background: color-mix(in srgb, var(--vp-c-bg) 62%, transparent);
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  font-size: 18px;
  font-weight: 500;
}

nav a:first-child, nav a:last-child {
  grid-column: 1 / -1;
  width: min(164px, 100%);
  justify-self: center;
}

footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0 1.5rem;
  padding: 12px;
  font-size: 14px;
}

@media (max-aspect-ratio: 5/4) {
  .home { align-items: start; padding-top: 6svh; }
  nav a { min-height: clamp(48px, 7svh, 72px); }
}

@media (max-width: 900px) {
  .home { align-items: center; padding-block: 12px; }
  nav { width: min(58vw, 280px); grid-template-columns: repeat(2, 1fr); gap: 12px; }
  nav a { min-height: 46px; }
  nav a:first-child, nav a:last-child { width: calc(50% - 6px); }
}

@media (max-width: 560px) {
  .home .panorama { background-position: 14% bottom; }
  nav a { font-size: 15px; }
}
</style>
