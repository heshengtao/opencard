# OpenCard（无限盲测 · EVAL ∞）

![License: MIT (Code)](https://img.shields.io/badge/Code%20License-MIT-F0BE00?style=flat-square&labelColor=181A1F)
![React 19](https://img.shields.io/badge/React-19-0D9488?style=flat-square&labelColor=181A1F)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-2563EB?style=flat-square&labelColor=181A1F)
![Cloudflare Workers](https://img.shields.io/badge/Deploy-Cloudflare%20Workers-F38020?style=flat-square&labelColor=181A1F)

一款以 AI 大模型生态为灵感的**拟人化 Roguelike 牌组构筑网页游戏**（极简几何 / 瑞士战术编辑风）。  
An independent, fan-made AI-model gijinka roguelike deckbuilding web game with a crisp geometric Swiss-tactical UI.

- **在线体验 / Live Demo**：https://eval.superagentparty.com
- **协议与声明**：源代码遵循 [MIT License](./LICENSE)｜素材版权与免责声明详见 [NOTICE.md](./NOTICE.md)

---

## ✨ 核心特性 / Features

- **三幕盲测战役（3-Act Campaign）**：每幕 15 层随机拓扑路线图，包含普通评测、红队精英、终考 Boss、随机事件、开源集市、补给箱与微调站。
- **6 位先驱检查点 & 统一插件架构**：
  - 00 层模型检查点提供「稳健 / 过载 / 神话」方案选择。
  - 已全面移除独立祝福概念，统一为**过载插件**（带充能次数 / 强力增益）与**病毒插件**（暗洋红常驻负面效果）。
- **礼品卡、微调站与图鉴**：
  - 商店新增一次性特殊稀有度「礼品」卡，与普通卡牌同框等比例展示。
  - 内置完整**知识库（Knowledge Base）**浏览卡牌、插件、关键词与角色设定。
  - 开发模式下支持 `?studio=1` 打开内置 **OpenCard Studio** 编辑与调试沙盒。
- **丝滑战斗与全端适配**：
  - **桌面端 / 平板横屏 / 手机横屏** 统一保留桌面端构图；战斗舞台在矮横屏下按视口整体严格等比缩放铺满屏幕（意图、血条、立绘比例一致并紧贴手牌区上方）；横屏地图自动定位到玩家当前节点并支持手指滑动。
  - **手机竖屏** 专属单手操作体验：真实手牌一步到位原地放大（无暗底浮层、越过长按菜单不缩回）、拉出手牌顶部即刻 0ms 释放、单敌自动锁定、回合结束零抖动、检查点/事件页纵向居中。
  - **状态变更提示动效**：获得或移除卡牌/插件时顶部滑入带倒计时进度条的动画提示条。
- **全局设置、全屏开关与 PWA**：
  - 所有界面均可一键打开系统设置，支持中英文切换、「全屏模式」开关（隐藏浏览器标签栏与地址栏）以及 PWA 安装入口/引导。
  - 支持安装为 PWA 到桌面 / 主屏幕：Android/桌面端以 `display_override: ["fullscreen", "standalone"]` 全屏独立窗口打开；iOS 通过「添加到主屏幕」以 `apple-mobile-web-app-capable` 独立窗口打开，均无浏览器地址栏与标签页，并支持离线启动。
- **开源社区入口**：主界面右上角提供带 GitHub 图标的「去GitHub提issue和PR」按钮，新标签页直达仓库。
- **移动端轻量化图片管道**：
  - `scripts/build-mobile-assets.mjs` 使用 `cwebp` 生成 `/assets-m/` 手机端轻量化镜像（**252 张图从 `16.96 MB` 压缩至 `4.71 MB`，减少 `72.2%`**）。
  - 手机端自动加载 `/assets-m/`，桌面端和平板继续使用高清 `/assets/`。
- **中英双语（i18n）**：内置简体中文与 English 界面及全部内容文本。

---

## 🛠️ 技术栈 / Tech Stack

- **前端**：React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4, `lucide-react`
- **测试**：Vitest + Playwright Core（端到端与多视口校验）
- **部署**：Cloudflare Workers Static Assets (`wrangler.jsonc`)

---

## 🚀 本地开发与常用命令 / Development

```bash
# 安装依赖
npm install

# 启动本地开发服务器
npm run dev

# 打开内置内容编辑沙盒（仅开发模式）
# http://localhost:5173/?studio=1

# 运行单元测试
npm test

# 生成 / 增量更新手机端轻量化 WebP 资源（需本机安装 cwebp）
npm run build:mobile-assets

# 联机 P 标选靶 / 短屏布局 / 知识库真实浏览器校验与截图（需先启动 dev server）
npm run verify:coop

# 移动端横屏修复、全局设置/全屏与 PWA 离线能力端到端校验（自动构建并启动本地服务）
npm run test:ux-pwa

# 类型检查与生产构建
npm run build

# 部署到 Cloudflare Workers
npm run deploy
```

> **提示**：如未安装 `cwebp`，macOS 可通过 `brew install webp` 安装。运行 `npm run build:mobile-assets` 时会自动跳过未变更文件。

---

## 📁 目录结构 / Project Structure

```text
opencard/
├── public/
│   ├── _headers                 # Cloudflare 静态缓存规则
│   ├── assets/                  # 桌面 / 平板高清美术资源
│   └── assets-m/                # 手机端轻量化 WebP 镜像（-72.2%）
├── scripts/
│   ├── build-mobile-assets.mjs  # cwebp 批量增量压缩脚本
│   ├── verify-coop-showcase.mjs # 联机卡牌、P 标选靶与竖屏布局校验 / 截图
│   └── verify-mobile.mjs        # 移动端布局校验脚本
├── src/
│   ├── engine/                  # 纯 TypeScript 游戏核心引擎与数据（卡牌/插件/事件/先驱/敌人/地图）
│   ├── components/              # 各界面组件（战斗/地图/检查点/事件/商店/宝箱/微调站/战利品/结算等）
│   ├── i18n/                    # 中英双语 UI 与内容本地化
│   ├── ui/                      # 视口判定、手牌几何、移动端资源路由 (assetUrl)
│   └── studio/                  # 开发模式内置编辑与调试工具
├── docs/                        # 设计原型与技术方案记录
├── LICENSE                      # MIT 开源协议（源代码）
├── NOTICE.md                    # 版权边界、非官方商标免责声明、AI 辅助创作与隐私说明
└── wrangler.jsonc               # Cloudflare Workers 部署配置
```

---

## 📜 开源协议 / License

- 本项目**源代码**基于 **[MIT License](./LICENSE)** 开源（`Copyright (c) 2026 heshengtao`）。
- 完整版权边界（**美术资源与原创文案不包含在 MIT 源代码授权范围内**）及第三方开源组件说明请参阅 **[NOTICE.md](./NOTICE.md)**。

## ⚠️ 版权与免责声明 / Copyright & Disclaimer

- 本项目为独立的**非官方同人 / 讽刺向**开源社区文化致敬作品，与 **DeepSeek、OpenAI、Anthropic、Google、xAI、Meta、Alibaba（Qwen）、Zhipu AI（GLM）、Moonshot AI（Kimi）、ByteDance（Seed）、MiniMax、Mistral AI、Perplexity** 或其他任何公司及组织**无任何隶属、合作、授权或背书关系**。
- 所有第三方名称与商标归其各自权利人所有。部分美术插画与视觉素材采用 AI 辅助生成并经人工筛选、抠图与优化。
- 本项目为纯静态前端应用，存档仅存储在浏览器 `localStorage`，不收集任何个人信息。
- 如涉及版权、商标或内容调整需求，请通过邮箱 **`hst97@qq.com`** 或仓库 Issue 联系处理。详见 **[NOTICE.md](./NOTICE.md)**。
