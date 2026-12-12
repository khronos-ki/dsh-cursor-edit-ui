# dsh-cursor-edit-ui

DeepSeek Harness 插件：在 dsh 里用接近 Grok Build（原Cursor） 的方式写文件。

1. 打开文件，选中一段引用进对话
2. agent 改过的地方逐块或批量接受 / 拒绝
3. 保存带版本校验，磁盘上已被改过时先询问再覆盖

要求 DeepSeek Harness **≥0.2.2-rc.5 且 <0.3.0**。Windows / macOS 桌面端均可安装（`client.platform` 为 web）。

开源仓：[github.com/KiKronos/dsh-cursor-edit-ui](https://github.com/KiKronos/dsh-cursor-edit-ui)

## 安装

先卸载 `@dsh-plugin/dsh-monaco`，并停用 `dsh-code-ui`（都会抢预览或右侧工作台）。

在 DeepSeek Harness：**插件 → 添加插件**，粘贴：

```
https://github.com/KiKronos/dsh-cursor-edit-ui
```

装完后**完全退出再打开**（托盘也要退）。这是桌面客户端，没有网页那种刷新。桌面端的 `desktop` 配置档由应用独占，不要用 `dsh --profile desktop`。

开发机改代码：装本目录（先 `npm install` 且 `npm run build`）。发到 GitHub 前再 build 一次，把 `lib/` 一并提交，否则别人用仓库地址装会找不到 `lib/index.js`。

## 开发

```sh
npm test
npm run typecheck
npm run build
```

改完同样要完全退出再打开 dsh。
