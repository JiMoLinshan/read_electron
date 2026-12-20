export const IPC_CHANNELS = {
  getAppInfo: 'desktop:get-app-info',
  listBooks: 'library:list-books',
  importBooks: 'library:import-books',
} as const;

export interface AppInfo {
  appVersion: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  arch: string;
}

/** 书架上的一本书，对应 SQLite 的 books 表。 */
export interface Book {
  id: string;
  title: string;
  author: string;
  /** 书籍格式，目前只支持 txt */
  format: string;
  /** 正文副本相对 userData 的路径，例如 library/<id>.txt（UTF-8） */
  storedPath: string;
  /** 原文件的文本编码，例如 UTF-8、GB18030 */
  encoding: string;
  /** 导入时间，ISO 字符串 */
  addedAt: string;
  /** 最近阅读时间，ISO 字符串；尚未阅读为 null */
  lastReadAt: string | null;
}

export interface ImportBooksResult {
  /** 用户取消了文件选择对话框 */
  canceled: boolean;
  imported: Book[];
  /** 已在书架中（按内容哈希判定）而跳过的书 */
  duplicates: Book[];
  errors: Array<{ fileName: string; message: string }>;
}

/**
 * preload 暴露给渲染进程的全部接口。
 * 以后新增导入书籍、读取章节、保存进度等能力时，都在这里补充类型。
 */
export interface DesktopApi {
  getAppInfo(): Promise<AppInfo>;
  listBooks(): Promise<Book[]>;
  importBooks(): Promise<ImportBooksResult>;
}
