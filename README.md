# CET Typing

大学英语四、六级中译英逐词练习工具。提供单词、语块、句子训练和错题复习，无需账号或后端。

[在线体验](https://cet.theoryu.me/) · [参考词库说明](docs/LEXICON.md) · [开发路线](docs/ROADMAP.md) · [题库维护与验收](docs/TRAINING-BANK.md)

## 界面预览

![四级句子练习：中文提示、英文词槽和单元进度](video/public/textures/live/practice-long-full.png)

*练习页：可点击词槽修改，也可用空格或方向键切换。*

![参考词库：检索英文词条](video/public/textures/live/lexicon-full-4x.png)

*参考词库：按英文词头或中文释义检索，独立于练习内容。*

## 功能

- 四级 8 个单元、六级 4 个单元，24 个渐进训练组，共 120 个练习步骤；学习桌按组练习。物理键盘与网页键盘都可输入；部分练习接受经校对的不同译法。
- 记录错题并用 FSRS 安排复习，显示到期和未来的题数。朗读依赖浏览器和设备可用的英语语音。
- 学习进度和复习记录存于当前浏览器的 IndexedDB，既不上传账号，也不做跨设备同步。更换设备或清理站点数据前，可导出 JSON，在目标浏览器导入。

## 快速开始

需要 Node.js 20.19.x 或 22.12+ 和 npm。项目不依赖 API Key。

```bash
npm ci
npm run dev
```

打开 Vite 输出的本地地址。运行 `npm run build` 会先执行 Vitest、词库校验及 TypeScript 检查，再打包至 `dist/`；可用 `npm run preview` 本地检查该产物。可单独运行 `npm test`、`npm run validate:vocab`、`npm run typecheck`。

## 实现与内容来源

React、TypeScript、Vite；[词槽与答案判定](src/features/practice) · [FSRS 调度](src/features/review) · [Dexie 本地存储与备份](src/lib/storage)。词库以静态 JSON 按需加载，不在练习首屏打包。

练习使用原创内容与已注明来源的例句，不是官方真题。参考词库来自 [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)，采用 [BSD 3-Clause 许可](public/lexicon/LICENSE.txt)，不等同于完整考试词纲。[媒体素材署名](assets/README.md)
