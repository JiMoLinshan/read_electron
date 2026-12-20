<template>
  <section class="bookshelf-view">
    <section class="">
      <div class="hero-copy">
        <p class="eyebrow">LIBRARY · {{ books.length }}本藏书</p>
        <h1>我的书架
          <div style="float: right;">
            <button class="ghost-button" @click="emit('preview-reader')">
              最近阅读
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </button>
            <button class="primary-button" :disabled="importing" @click="importBookShelf">
              <el-icon><Plus /></el-icon>{{ importing ? '导入中…' : '导入书籍' }}
            </button>
          </div>
        </h1>
        <p class="hero-lead">
          把想读的故事，放在一个安静的地方。。
        </p>
      </div>
  
    </section>

      <aside class="check-card" aria-label="骨架状态">
        <div class="check-card-head">
          <span class="card-mark" aria-hidden="true">
            <svg viewBox="0 0 20 20">
              <path d="m5 10.5 3.2 3.2L15 7" />
            </svg>
          </span>
          <div>
            <p class="card-kicker">开发骨架</p>
            <h2>已经跑通的部分</h2>
          </div>
        </div>
        <ul class="check-list">
          <li>
            <span class="item-number">01</span>
            <span class="check-copy">
              <strong>Electron Forge + Vite</strong>
              <small>主进程与页面由 Vite 构建，保留 Forge 打包配置</small>
            </span>
            <svg class="check-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.2 2.7 2.7 6.3-6" /></svg>
          </li>
          <li>
            <span class="item-number">02</span>
            <span class="check-copy">
              <strong>Vue 3 单文件组件</strong>
              <small>书架、阅读页与导航已经是响应式 Vue 组件</small>
            </span>
            <svg class="check-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.2 2.7 2.7 6.3-6" /></svg>
          </li>
          <li>
            <span class="item-number">03</span>
            <span class="check-copy">
              <strong>TypeScript 严格模式</strong>
              <small>页面、主进程与 preload 都由 vue-tsc 检查</small>
            </span>
            <svg class="check-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.2 2.7 2.7 6.3-6" /></svg>
          </li>
          <li>
            <span class="item-number">04</span>
            <span class="check-copy">
              <strong>类型化 IPC</strong>
              <small>通过 preload 安全暴露 window.desktop</small>
            </span>
            <svg class="check-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.2 2.7 2.7 6.3-6" /></svg>
          </li>
        </ul>
      </aside>
    <section class="shelf-panel" aria-labelledby="shelf-title">
      <header class="panel-header">
        <div>
          <p class="panel-kicker">Library</p>
          <h2 id="shelf-title">全部书籍</h2>
        </div>
        <span class="count-badge">{{ books.length }} 本</span>
      </header>

      <div v-if="books.length === 0" class="empty-state">
        <div class="empty-illustration" aria-hidden="true">
          <span class="empty-book"></span>
          <span class="empty-book"></span>
          <span class="empty-book"></span>
          <span class="empty-book"></span>
        </div>
        <h3>书架还是空的</h3>
        <p>
          点击右上角「导入书籍」，选择本地的 TXT 文件。书籍副本会保存到应用数据目录，原文件移动或删除都不影响书架。
        </p>
      </div>

      <div v-else class="book-grid">
        <article v-for="book in books" :key="book.id" class="book-card">
          <div class="book-cover" aria-hidden="true">{{ coverChar(book.title) }}</div>
          <div class="book-meta">
            <h3 :title="book.title">{{ book.title }}</h3>
            <p>
              <template v-if="book.author">{{ book.author }} · </template>
              {{ book.format.toUpperCase() }} · {{ book.encoding }}
            </p>
            <p class="book-date">导入于 {{ formatDate(book.addedAt) }}</p>
          </div>
        </article>
      </div>

      <div class="next-steps" aria-label="下一阶段计划">
        <span class="next-label">接下来</span>
        <span>章节切分</span>
        <i aria-hidden="true">→</i>
        <span>阅读进度</span>
        <i aria-hidden="true">→</i>
        <span>书籍删除与重命名</span>
        <i aria-hidden="true">→</i>
        <span>支持 EPUB</span>
      </div>
    </section>
  </section>







</template>

<script setup lang="ts">
import { ArrowDown, Plus } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { onMounted, ref } from 'vue';
import type { Book } from '../../shared/api';

const emit = defineEmits<{
  'preview-reader': [];
}>();

const books = ref<Book[]>([]);
const importing = ref(false);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function loadBooks() {
  try {
    books.value = await window.desktop.listBooks();
  } catch (error) {
    ElMessage.error(`读取书架失败：${errorMessage(error)}`);
  }
}

async function importBookShelf() {
  if (importing.value) return;
  importing.value = true;
  try {
    const result = await window.desktop.importBooks();
    if (result.canceled) return;

    if (result.imported.length > 0) {
      await loadBooks();
      ElMessage.success(`已导入 ${result.imported.length} 本书`);
    }
    if (result.duplicates.length > 0) {
      const names = result.duplicates.map((book) => `《${book.title}》`).join('、');
      ElMessage.info(`${names} 已在书架中，已跳过`);
    }
    for (const item of result.errors) {
      ElMessage.error(`${item.fileName} 导入失败：${item.message}`);
    }
    if (
      result.imported.length === 0 &&
      result.duplicates.length === 0 &&
      result.errors.length === 0
    ) {
      ElMessage.info('没有可导入的书籍');
    }
  } catch (error) {
    ElMessage.error(`导入失败：${errorMessage(error)}`);
  } finally {
    importing.value = false;
  }
}

function coverChar(title: string): string {
  return Array.from(title.trim())[0] ?? '书';
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString('zh-CN');
}

onMounted(loadBooks);

</script>


<style scoped>
.bookshelf-view {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.8fr);
  gap: clamp(28px, 5vw, 64px);
  align-items: center;
  padding: 8px 4px 4px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--color-accent);
}

.eyebrow::before {
  content: '';
  width: 26px;
  height: 1px;
  background: currentColor;
}

.hero h1 {
  margin-bottom: 20px;
  font-family: var(--font-serif);
  font-size: clamp(34px, 4.1vw, 52px);
  font-weight: 700;
  line-height: 1.27;
  letter-spacing: -0.02em;
  color: #2a211a;
}

.hero-lead {
  max-width: 590px;
  font-size: 15px;
  line-height: 1.9;
  color: var(--color-ink-soft);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
}

.primary-button,
.ghost-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease,
    background-color 0.18s ease;
}

.primary-button {
  gap: 12px;
  padding: 0 18px 0 22px;
  margin:0 20px;
  color: #fff9f1;
  background: var(--color-accent);
  box-shadow: 0 10px 24px rgba(125, 63, 42, 0.2);
}

.primary-button:disabled {
  opacity: 0.62;
  box-shadow: none;
}

.button-note {
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.ghost-button {
  gap: 8px;
  padding: 0 20px;
  color: var(--color-ink);
  border: 1px solid var(--color-line-strong);
  background: rgba(255, 253, 248, 0.46);
}

.ghost-button svg {
  width: 17px;
  height: 17px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  transition: transform 0.18s ease;
}

.ghost-button:hover {
  color: var(--color-accent-dark);
  border-color: var(--color-accent);
  background: rgba(255, 253, 248, 0.94);
  transform: translateY(-1px);
}

.ghost-button:hover svg {
  transform: translateX(3px);
}

.check-card {
  position: relative;
  overflow: hidden;
  padding: 26px 26px 22px;
  border: 1px solid rgba(212, 199, 180, 0.75);
  border-radius: 24px;
  background: linear-gradient(150deg, rgba(255, 253, 248, 0.96), rgba(247, 240, 229, 0.9));
  box-shadow: var(--shadow-soft);
}

.check-card::after {
  content: '';
  position: absolute;
  top: -70px;
  right: -50px;
  width: 180px;
  height: 180px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(200, 155, 121, 0.2), transparent 68%);
  pointer-events: none;
}

.check-card-head {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 20px;
}

.card-mark {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 50%;
  color: var(--color-accent-dark);
  background: var(--color-accent-soft);
}

.card-mark svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.card-kicker {
  margin-bottom: 2px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.16em;
  color: var(--color-accent);
}

.check-card-head h2 {
  font-family: var(--font-serif);
  font-size: 17px;
  font-weight: 700;
  color: var(--color-ink);
}

.check-list {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.check-list li {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.item-number {
  flex: none;
  width: 18px;
  padding-top: 2px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--color-accent);
  font-variant-numeric: tabular-nums;
}

.check-copy {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.check-copy strong {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-ink);
}

.check-copy small {
  font-size: 12px;
  line-height: 1.6;
  color: var(--color-muted);
}

.check-icon {
  flex: none;
  width: 15px;
  height: 15px;
  margin-top: 3px;
  fill: none;
  stroke: #5d7a5f;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.shelf-panel {
  padding: 26px clamp(22px, 3vw, 34px) 30px;
  border: 1px solid rgba(212, 199, 180, 0.7);
  border-radius: 26px;
  background: rgba(255, 253, 248, 0.7);
  box-shadow: 0 12px 34px rgba(74, 55, 36, 0.05);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(212, 199, 180, 0.65);
}

.panel-kicker {
  margin-bottom: 4px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--color-muted);
}

.panel-header h2 {
  font-family: var(--font-serif);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--color-ink);
}

.count-badge {
  min-width: 58px;
  padding: 6px 12px;
  border: 1px solid var(--color-line);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.45);
  font-size: 12px;
  text-align: center;
  color: var(--color-ink-soft);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 34px 16px 8px;
  text-align: center;
}

.empty-illustration {
  position: relative;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 5px;
  height: 76px;
  margin-bottom: 20px;
}

.empty-illustration::after {
  content: '';
  position: absolute;
  bottom: -10px;
  left: 50%;
  z-index: -1;
  width: 120px;
  height: 12px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: rgba(91, 67, 45, 0.16);
  filter: blur(4px);
}

.empty-book {
  position: relative;
  display: block;
  border-radius: 3px 5px 5px 3px;
  box-shadow:
    inset 4px 0 rgba(255, 255, 255, 0.18),
    0 6px 12px rgba(67, 48, 31, 0.12);
}

.empty-book::before {
  content: '';
  position: absolute;
  top: 10px;
  right: 8px;
  left: 8px;
  height: 2px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.35);
  box-shadow: 0 7px 0 rgba(255, 255, 255, 0.22);
}

.empty-book:nth-child(1) {
  width: 20px;
  height: 52px;
  background: #788a80;
  transform: rotate(-6deg);
}

.empty-book:nth-child(2) {
  width: 24px;
  height: 66px;
  background: #b36a4c;
}

.empty-book:nth-child(3) {
  width: 18px;
  height: 58px;
  background: #c8aa7c;
  transform: rotate(3deg);
}

.empty-book:nth-child(4) {
  width: 22px;
  height: 48px;
  background: #5c6671;
  transform: rotate(8deg);
}

.empty-state h3 {
  margin-bottom: 8px;
  font-family: var(--font-serif);
  font-size: 22px;
  font-weight: 700;
  color: var(--color-ink);
}

.empty-state p {
  max-width: 560px;
  font-size: 13px;
  line-height: 1.9;
  color: var(--color-muted);
}

.text-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding: 6px 4px;
  border-bottom: 1px solid rgba(125, 63, 42, 0.25);
  font-size: 13px;
  font-weight: 600;
  color: var(--color-accent-dark);
  transition:
    gap 0.18s ease,
    border-color 0.18s ease;
}

.text-button:hover {
  gap: 12px;
  border-color: var(--color-accent-dark);
}

.book-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 16px;
  padding-top: 22px;
}

.book-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid rgba(212, 199, 180, 0.7);
  border-radius: 16px;
  background: rgba(255, 253, 248, 0.85);
  box-shadow: 0 8px 20px rgba(74, 55, 36, 0.05);
}

.book-cover {
  display: grid;
  place-items: center;
  width: 52px;
  height: 68px;
  flex: none;
  border-radius: 4px 7px 7px 4px;
  color: #fff9f1;
  background: linear-gradient(145deg, #b36a4c, #7e3f2b);
  box-shadow:
    inset 4px 0 rgba(255, 255, 255, 0.16),
    0 6px 12px rgba(67, 48, 31, 0.16);
  font-family: var(--font-serif);
  font-size: 24px;
  font-weight: 700;
}

.book-meta {
  min-width: 0;
}

.book-meta h3 {
  margin-bottom: 6px;
  overflow: hidden;
  font-family: var(--font-serif);
  font-size: 16px;
  font-weight: 700;
  color: var(--color-ink);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.book-meta p {
  font-size: 12px;
  line-height: 1.7;
  color: var(--color-muted);
}

.book-meta .book-date {
  color: var(--color-line-strong);
}

.next-steps {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 10px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px dashed rgba(190, 174, 153, 0.7);
  font-size: 11px;
  color: var(--color-muted);
}

.next-steps i {
  font-style: normal;
  color: var(--color-line-strong);
}

.next-label {
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--color-accent-soft);
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--color-accent-dark);
}

@media (max-width: 940px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 28px;
  }

  .check-card {
    max-width: 560px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .primary-button,
  .ghost-button,
  .ghost-button svg,
  .text-button {
    transition: none;
  }
}
</style>
