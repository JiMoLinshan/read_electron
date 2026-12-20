<script setup lang="ts">
import { ref } from 'vue';

type ThemeName = 'paper' | 'sepia' | 'night';

interface ThemeOption {
  value: ThemeName;
  label: string;
  swatch: string;
}

const emit = defineEmits<{
  back: [];
}>();

const MIN_FONT_SIZE = 15;
const MAX_FONT_SIZE = 26;

const themes: ThemeOption[] = [
  { value: 'paper', label: '素纸', swatch: '#fbf8f1' },
  { value: 'sepia', label: '暖棕', swatch: '#f1dfc2' },
  { value: 'night', label: '夜读', swatch: '#20242b' },
];

const paragraphs = [
  '傍晚的光从窗边斜斜地落下来，落在摊开的书页上。屋子里很安静，只听得见纸页翻动时细小的沙沙声，像一阵从很远的地方吹来的风。',
  '她把书签夹在刚读过的那一页，起身给桌上的茶杯添了半杯温水。窗外的街道渐渐亮起灯，行人的脚步被玻璃隔成模糊的剪影，而故事里的人还在雪后的车站等待一封迟到的信。',
  '读小说最好的时刻，大概就是这样：不必赶路，也不必急着知道结局。一行一行地读下去，让陌生的名字慢慢变得熟悉，让别人的黄昏在自己的房间里多停留一会儿。',
  '夜色更深的时候，她合上书，把明天要读的章节记在心里。书页之间仿佛留下了一条细细的线，一端连着此刻的灯光，另一端牵着尚未抵达的远方。',
];

const theme = ref<ThemeName>('paper');
const fontSize = ref(18);

function changeFontSize(delta: number): void {
  fontSize.value = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, fontSize.value + delta));
}
</script>

<template>
  <section class="reader-view" aria-label="阅读页预览">
    <div class="reader-toolbar">
      <button class="back-link" type="button" @click="emit('back')">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M16 10H4M9 5l-5 5 5 5" />
        </svg>
        返回书架
      </button>

      <div class="reader-controls">
        <div class="theme-switcher" role="group" aria-label="阅读主题">
          <button
            v-for="item in themes"
            :key="item.value"
            class="theme-button"
            type="button"
            :class="{ 'is-active': theme === item.value }"
            :aria-pressed="theme === item.value"
            @click="theme = item.value"
          >
            <span class="theme-swatch" :style="{ backgroundColor: item.swatch }" aria-hidden="true"></span>
            {{ item.label }}
          </button>
        </div>

        <div class="font-stepper" role="group" aria-label="字号调整">
          <button
            type="button"
            aria-label="减小字号"
            :disabled="fontSize <= MIN_FONT_SIZE"
            @click="changeFontSize(-1)"
          >
            A−
          </button>
          <span class="font-value" aria-live="polite">{{ fontSize }} px</span>
          <button
            type="button"
            aria-label="增大字号"
            :disabled="fontSize >= MAX_FONT_SIZE"
            @click="changeFontSize(1)"
          >
            A+
          </button>
        </div>
      </div>
    </div>

    <article class="reader-page" :class="`theme-${theme}`" aria-labelledby="chapter-title">
      <header class="chapter-header">
        <p class="chapter-kicker">阅读页骨架 <span>·</span> 示例内容</p>
        <h1 id="chapter-title">第一章 窗边的书页</h1>
      </header>

      <div class="chapter-body" :style="{ fontSize: `${fontSize}px` }">
        <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
      </div>

      <footer class="chapter-footer">
        <span>示例文本仅用于展示排版</span>
        <span class="chapter-next">下一章（待接入）<span aria-hidden="true">→</span></span>
      </footer>
    </article>

    <p class="reader-hint">这里的主题和字号是本地状态演示；接入真实书籍后，会与阅读进度一起保存。</p>
  </section>
</template>

<style scoped>
.reader-view {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 100%;
  max-width: 980px;
  margin: 0 auto;
}

.reader-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 2px 4px;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 4px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink-soft);
  transition: color 0.18s ease;
}

.back-link svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.18s ease;
}

.back-link:hover {
  color: var(--color-accent-dark);
}

.back-link:hover svg {
  transform: translateX(-3px);
}

.reader-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.theme-switcher,
.font-stepper {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border: 1px solid rgba(203, 191, 173, 0.65);
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.62);
}

.theme-button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-muted);
  transition:
    color 0.18s ease,
    background-color 0.18s ease,
    box-shadow 0.18s ease;
}

.theme-button:hover {
  color: var(--color-ink);
}

.theme-button.is-active {
  color: var(--color-ink);
  background: #fffdf8;
  box-shadow: 0 3px 10px rgba(74, 55, 36, 0.12);
}

.theme-swatch {
  width: 10px;
  height: 10px;
  flex: none;
  border: 1px solid rgba(76, 59, 40, 0.22);
  border-radius: 50%;
}

.font-stepper button {
  min-width: 34px;
  height: 28px;
  padding: 0 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  color: var(--color-ink-soft);
  transition:
    color 0.18s ease,
    background-color 0.18s ease;
}

.font-stepper button:hover:not(:disabled) {
  color: var(--color-accent-dark);
  background: #fffdf8;
}

.font-stepper button:disabled {
  opacity: 0.35;
}

.font-value {
  min-width: 46px;
  font-size: 11px;
  text-align: center;
  color: var(--color-muted);
  font-variant-numeric: tabular-nums;
}

.reader-page {
  --page-bg: #fbf8f1;
  --page-ink: #2d2822;
  --page-soft: #7a7064;
  --page-line: #e7ded0;
  --page-accent: #98563d;
  position: relative;
  overflow: hidden;
  padding: clamp(34px, 5.2vw, 64px) clamp(28px, 7vw, 82px) clamp(28px, 4vw, 42px);
  border: 1px solid rgba(207, 193, 172, 0.66);
  border-radius: 10px 10px 18px 18px;
  color: var(--page-ink);
  background: var(--page-bg);
  box-shadow:
    0 22px 50px rgba(65, 46, 28, 0.13),
    inset 0 2px 0 rgba(255, 255, 255, 0.65);
  transition:
    color 0.25s ease,
    background-color 0.25s ease,
    border-color 0.25s ease,
    box-shadow 0.25s ease;
}

.reader-page::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 4px;
  background: linear-gradient(90deg, transparent, var(--page-accent), transparent);
  opacity: 0.65;
}

.reader-page.theme-sepia {
  --page-bg: #f1dfc2;
  --page-ink: #3b2d1e;
  --page-soft: #806b52;
  --page-line: #dcc5a2;
  --page-accent: #9a5b2f;
  border-color: rgba(190, 162, 119, 0.7);
  box-shadow: 0 22px 50px rgba(83, 53, 21, 0.16);
}

.reader-page.theme-night {
  --page-bg: #20242b;
  --page-ink: #d6d0c4;
  --page-soft: #908d87;
  --page-line: #343a44;
  --page-accent: #c48a63;
  border-color: rgba(74, 82, 94, 0.8);
  box-shadow:
    0 24px 55px rgba(10, 13, 18, 0.35),
    inset 0 2px 0 rgba(255, 255, 255, 0.04);
}

.chapter-header {
  margin-bottom: 32px;
  text-align: center;
}

.chapter-kicker {
  margin-bottom: 14px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--page-accent);
}

.chapter-kicker span {
  margin: 0 5px;
  opacity: 0.6;
}

.chapter-header h1 {
  font-family: var(--font-serif);
  font-size: clamp(26px, 3.4vw, 36px);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: 0.04em;
  color: var(--page-ink);
}

.chapter-body {
  font-family: var(--font-serif);
  line-height: 2;
  letter-spacing: 0.03em;
  transition: font-size 0.16s ease;
}

.chapter-body p {
  margin: 0 0 1.05em;
  text-align: justify;
  text-indent: 2em;
}

.chapter-body p:last-child {
  margin-bottom: 0;
}

.chapter-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 38px;
  padding-top: 18px;
  border-top: 1px solid var(--page-line);
  font-size: 12px;
  letter-spacing: 0.02em;
  color: var(--page-soft);
}

.chapter-next {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--page-accent);
}

.reader-hint {
  font-size: 11px;
  line-height: 1.7;
  text-align: center;
  color: var(--color-muted);
}

@media (prefers-reduced-motion: reduce) {
  .back-link,
  .back-link svg,
  .theme-button,
  .font-stepper button,
  .reader-page,
  .chapter-body {
    transition: none;
  }
}
</style>
