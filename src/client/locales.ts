export const LOCALE_NAMESPACE = 'dshCursorEditUi'

export const zh: Record<string, string> = {
  'viewer.title': '编辑',
  'state.loadingEditor': '正在加载编辑器…',
  'state.loading': '正在读取文件…',
  'state.retry': '重试',
  'status.saved': '已保存',
  'status.unsaved': '未保存',
  'status.saving': '正在保存…',
  'conflict.stale': '磁盘上的文件已被改过，保存未执行。',
  'conflict.external': '磁盘上的文件已被改过，你还有未保存的修改。',
  'conflict.reload': '重新载入',
  'conflict.overwrite': '仍然覆盖',
  'error.editorUnavailable': '编辑器加载失败：{message}',
  'error.readFailed': '读取失败：{message}',
  'error.notText': '这不是 UTF-8 文本文件，无法编辑。',
  'error.saveFailed': '保存失败：{message}',
  'error.sandbox': '保存失败：只能保存当前会话工作目录里的文件。',
}

export const en: Record<string, string> = {
  'viewer.title': 'Edit',
  'state.loadingEditor': 'Loading editor…',
  'state.loading': 'Reading file…',
  'state.retry': 'Retry',
  'status.saved': 'Saved',
  'status.unsaved': 'Unsaved',
  'status.saving': 'Saving…',
  'conflict.stale': 'The file changed on disk; nothing was saved.',
  'conflict.external': 'The file changed on disk while you have unsaved edits.',
  'conflict.reload': 'Reload',
  'conflict.overwrite': 'Overwrite',
  'error.editorUnavailable': 'Editor failed to load: {message}',
  'error.readFailed': 'Read failed: {message}',
  'error.notText': 'This is not a UTF-8 text file and cannot be edited.',
  'error.saveFailed': 'Save failed: {message}',
  'error.sandbox': 'Save failed: only files inside the session working directory can be saved.',
}
