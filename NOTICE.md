# 版权声明、开源范围与免责声明 / Legal Notice & Disclaimer

> 本文档说明 **OpenCard（无限盲测 · EVAL ∞）** 项目的开源许可边界、美术素材版权、第三方商标免责声明、AI 辅助创作声明与隐私说明。  
> This document describes the licensing scope, asset copyrights, trademark non-affiliation disclaimer, AI-assisted creation notice, and privacy notice for **OpenCard (EVAL ∞)**.

---

## 1. 版权与开源协议边界 / Copyright & Licensing Scope

### 源代码 / Source Code
本项目源代码（`src/`、`scripts/`、配置文件等）采用 **[MIT License](./LICENSE)** 授权，版权归 `heshengtao` 所有（`Copyright (c) 2026 heshengtao`）。

### 美术与内容素材 / Artwork & Game Content Assets
`public/assets/`、`public/assets-m/`、`design/`、`docs/prototypes*/` 及 `docs/readme/` 目录下的角色立绘、卡牌插画、背景场景、插件图标、原型图、README 封面与实机截图及原创文案等资源**不包含在 MIT 源代码授权范围内**，保留相关权利。若未来正式开源且需商用或大规模二次分发美术素材，请联系作者确认或替换为自有资源；非商业学习、本地运行与研究用途请保留来源署名。

### 第三方开源组件与字体 / Third-Party Components & Fonts
- 图标库：[`lucide-react`](https://github.com/lucide-icons/lucide)（ISC License）
- 运行框架与构建工具：React、Vite、Tailwind CSS、TypeScript、Vitest（各自遵循其上游 MIT / Apache-2.0 协议）
- 网页字体：Google Fonts（`Chakra Petch`、`JetBrains Mono`、`Noto Sans SC`，各自遵循 SIL Open Font License 等上游协议）

---

## 2. 非官方与商标免责声明 / Non-Affiliation & Trademark Disclaimer

- **OpenCard（无限盲测 · EVAL ∞）** 是一个独立的**非官方同人 / 恶搞 / 讽刺向**网页卡牌构筑游戏，旨在以轻松幽默的方式致敬 AI 大模型生态与开源社区文化。
- 本项目与 **DeepSeek、OpenAI、Anthropic、Google、xAI、Meta、Alibaba（Qwen）、Zhipu AI（GLM）、Moonshot AI（Kimi）、ByteDance（Seed）、MiniMax、Mistral AI、Perplexity** 或任何其他人工智能公司、机构或组织**无任何隶属、合作、授权、赞助或背书关系**。
- 游戏内涉及的所有公司名称、模型名称、术语及标志性梗（如 Benchmark、Token、429 限流等）均为对应权利人各自拥有的商标或指称性引用，仅作非恶意讽刺、文化致敬与说明用途，不代表任何官方立场或对任何产品的评价承诺。
- 游戏内数值、事件、插件效果（含「过载插件」「病毒插件」等虚构设定）均为纯虚构游戏机制，不构成对任何真实技术、服务安全性或商业行为的陈述。
- 如任何权利人认为本仓库中的内容侵犯了其合法权益，请通过邮箱 **`hst97@qq.com`** 或在仓库提交 Issue 联系，我们将在核实后尽快修改或移除相关内容。

---

## 3. AI 辅助创作与玩法致敬声明 / AI-Assisted Creation Notice

- 本项目中的部分角色立绘、卡牌插画、场景背景、装饰图形及原型视觉稿在创作过程中使用了 **AI 图像生成工具辅助**，并经人工筛选、抠图、裁剪、调色、压缩与一致性审查。
- 核心玩法循环（牌组构筑、路线分叉、回合制战斗、插件遗物等）致敬经典 Roguelike 牌组构筑游戏，全部游戏引擎与前端代码均为本项目独立设计并实现。

---

## 4. 隐私与本地数据说明 / Privacy & Local Storage Notice

- 本项目为纯静态前端应用，**不设立账号系统，不收集、上传或追踪任何用户个人数据**。
- 游戏存档、语言偏好等仅保存在用户浏览器的本地 `localStorage` 中；清除浏览器站点数据或在设置中重置进度即可完全删除。
- 本项目线上部署托管于 Cloudflare Workers Static Assets，基础网络访问日志与安全防护遵循 Cloudflare 的平台策略。

---

## English Summary

- **Code License**: The source code of OpenCard (EVAL ∞) is licensed under the **MIT License** (`Copyright (c) 2026 heshengtao`). See [`LICENSE`](./LICENSE).
- **Assets**: Art assets, illustrations, backgrounds, icons, prototypes, README covers/screenshots, and original copy under `public/assets/`, `public/assets-m/`, `design/`, `docs/prototypes*/`, and `docs/readme/` are **excluded from the MIT code license** unless separately licensed by the author.
- **Disclaimer**: This is an independent, unofficial fan-made parody deckbuilder and is **not affiliated with, endorsed by, or sponsored by** DeepSeek, OpenAI, Anthropic, Google, xAI, Meta, Alibaba (Qwen), Zhipu AI (GLM), Moonshot AI (Kimi), ByteDance (Seed), MiniMax, Mistral AI, Perplexity, or any other AI vendor. All trademarks belong to their respective owners and are used strictly for nominative/parody purposes. For takedown or rights inquiries, contact **`hst97@qq.com`**.
- **AI-Assisted Assets**: Portions of the visual assets were created with AI assistance and manually curated, cleaned, and optimized.
- **Privacy**: Static frontend only. Saves are stored strictly in browser `localStorage`; no personal data is collected.
