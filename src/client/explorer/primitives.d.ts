/**
 * dsh 界面基础组件包里文件树用到的图标（运行时由 dsh 模块系统提供，与 dsh 自带文件树同一套）。
 * 只声明用到的成员；dsh 改名时缺哪个就退回 icons.tsx 里的简笔图标。
 */
declare module '@deepseek-ai/dsh-client-ui-primitives' {
  import type { ComponentType } from 'react'

  export const FileTypeIcon: ComponentType<{ readonly kind: string; readonly size?: number; readonly className?: string }> | undefined
  export const classifyFileType: ((name: string) => string) | undefined
  export const IconFolderCloseRegular: ComponentType<{ readonly size?: number; readonly className?: string }> | undefined
  export const IconFolderOpenRegular: ComponentType<{ readonly size?: number; readonly className?: string }> | undefined
}
