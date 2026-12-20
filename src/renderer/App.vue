<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { AppInfo } from '../shared/api';
import BookshelfView from './views/BookshelfView.vue';
import ReaderView from './views/ReaderView.vue';

type ViewName = 'bookshelf' | 'reader';

const view = ref<ViewName>('bookshelf');
const appInfo = ref<AppInfo | null>(null);
const infoError = ref('');

const platformLabel = computed(() => {
  if (!appInfo.value) return '';
  const labels: Record<string, string> = {
    win32: 'Windows',
    linux: 'Linux',
    darwin: 'macOS',
  };
  return labels[appInfo.value.platform] ?? appInfo.value.platform;
});

const runtimeTitle = computed(() => {
  if (infoError.value) return `IPC 调用失败：${infoError.value}`;
  if (!appInfo.value) return '正在通过 preload 向主进程读取运行环境';
  return [
    `版本 ${appInfo.value.appVersion}`,
    `Electron ${appInfo.value.electron}`,
    `Chromium ${appInfo.value.chrome}`,
    `Node.js ${appInfo.value.node}`,
    `${appInfo.value.platform} ${appInfo.value.arch}`,
  ].join(' · ');
});

onMounted(async () => {
  try {
    appInfo.value = await window.desktop.getAppInfo();
  } catch (error) {
    infoError.value = error instanceof Error ? error.message : String(error);
  }
});
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <div class="header-inner">
        <button class="brand" type="button" aria-label="回到书架" @click="view = 'bookshelf'">
          <span class="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M12 6.5C10.2 5.2 7.8 4.6 5 4.7v13c2.8-.1 5.2.5 7 1.8 1.8-1.3 4.2-1.9 7-1.8v-13c-2.8-.1-5.2.5-7 1.8Z" />
              <path d="M12 6.5v13" />
            </svg>
          </span>
          <span class="brand-copy">
            <strong>小说阅读器</strong>
            <small>本地 · 离线 · 安静阅读</small>
          </span>
        </button>

        <nav class="main-nav" aria-label="主导航">
          <button
            type="button"
            :class="{ 'is-active': view === 'bookshelf' }"
            :aria-current="view === 'bookshelf' ? 'page' : undefined"
            @click="view = 'bookshelf'"
          >
            书架
          </button>
          <button
            type="button"
            :class="{ 'is-active': view === 'reader' }"
            :aria-current="view === 'reader' ? 'page' : undefined"
            @click="view = 'reader'"
          >
            阅读页
          </button>
        </nav>

        <div class="runtime-pill" :class="{ 'has-error': infoError }" role="status" :title="runtimeTitle">
          <span class="runtime-dot" aria-hidden="true"></span>
          <span v-if="appInfo">{{ platformLabel }} · Electron {{ appInfo.electron }}</span>
          <span v-else-if="infoError">主进程连接失败</span>
          <span v-else>正在连接主进程…</span>
        </div>
      </div>
    </header>

    <main class="app-main">
      <Transition name="view" mode="out-in">
        <BookshelfView v-if="view === 'bookshelf'" key="bookshelf" @preview-reader="view = 'reader'" />
        <ReaderView v-else key="reader" @back="view = 'bookshelf'" />
      </Transition>
    </main>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  border-bottom: 1px solid rgba(201, 187, 166, 0.58);
  background: rgba(242, 237, 227, 0.88);
  backdrop-filter: blur(16px);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 18px;
  width: 100%;
  max-width: 1360px;
  height: 72px;
  margin: 0 auto;
  padding: 0 clamp(22px, 4vw, 52px);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  text-align: left;
  border-radius: 10px;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  flex: none;
  border-radius: 12px;
  color: #fdf8f0;
  background: linear-gradient(145deg, #ad6548, #7e3f2b);
  box-shadow: 0 6px 16px rgba(126, 63, 43, 0.24);
}

.brand-mark svg {
  width: 22px;
  height: 22px;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.brand-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.brand-copy strong {
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--color-ink);
  white-space: nowrap;
}

.brand-copy small {
  font-size: 11px;
  letter-spacing: 0.06em;
  color: var(--color-muted);
  white-space: nowrap;
}

.main-nav {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  padding: 4px;
  border: 1px solid rgba(203, 191, 173, 0.55);
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.5);
}

.main-nav button {
  padding: 7px 16px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-muted);
  white-space: nowrap;
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

.main-nav button:hover {
  color: var(--color-ink);
}

.main-nav button.is-active {
  color: var(--color-accent-dark);
  background: var(--color-surface-strong);
  box-shadow: 0 3px 12px rgba(82, 63, 44, 0.1);
}

.runtime-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 1px solid var(--color-line);
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.66);
  font-size: 12px;
  color: var(--color-ink-soft);
  white-space: nowrap;
  cursor: default;
}

.runtime-dot {
  width: 7px;
  height: 7px;
  flex: none;
  border-radius: 50%;
  background: #5e8b65;
  box-shadow: 0 0 0 3px rgba(94, 139, 101, 0.14);
}

.runtime-pill.has-error .runtime-dot {
  background: #b34a3c;
  box-shadow: 0 0 0 3px rgba(179, 74, 60, 0.14);
}

.app-main {
  flex: 1;
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: 0 clamp(22px, 4vw, 52px) 56px;
}

.view-enter-active,
.view-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.view-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.view-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 960px) {
  .brand-copy small {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .view-enter-active,
  .view-leave-active {
    transition: none;
  }
}
</style>
