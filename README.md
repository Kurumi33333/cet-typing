# CET Typing

面向大学英语四、六级的中译英打字练习工具。按单词、语块、句子逐步练习；无需账号或后端，学习记录保存在当前浏览器。

**[在线体验](https://cet.theoryu.me/)** · [词库来源](docs/LEXICON.md) · [开发路线](docs/ROADMAP.md)

## 界面预览

![四级中译英句子练习：题目、逐词输入槽与当前单元进度](video/public/textures/live/practice-long-full.png)

*四级练习界面。可点击任意词槽修改，用空格或方向键切换。*

<details>
<summary>查看参考词库界面</summary>

![四级参考词库：以 edu 为关键词检索英文词条](video/public/textures/live/lexicon-full-4x.png)

</details>

## 主要功能

- **渐进课程**：四级 8 个单元，六级 4 个单元，共 120 个练习步骤。
- **逐词输入与反馈**：支持物理键盘和网页英文键盘。全部词槽匹配后自动进入下一题；部分练习接受经校对的多种译法。
- **错题复习**：通过 FSRS 安排复习间隔，显示到期和未来的题数。
- **参考词库与发音**：按英文词头或中文释义检索，使用浏览器提供的英语语音朗读。
- **本地记录**：保存学习进度和错题，支持 JSON 导入与导出，无云端同步。

## 快速开始

需要 Node.js 20.19+ 或 22.12+。项目包含 npm 锁文件，不需要 API Key。

```bash
npm ci
npm run dev
```

运行后打开 Vite 输出的本地地址。`npm run build` 会依次运行单元测试、词库校验、TypeScript 类型检查和生产构建；需要单独检查时，运行 `npm test`、`npm run validate:vocab` 或 `npm run typecheck`。

## 技术栈与结构

React、TypeScript 和 Vite 构建前端；Dexie / IndexedDB 保存学习记录，ts-fsrs 负责复习调度，Web Speech API 提供朗读。

| 路径 | 用途 |
| --- | --- |
| [`src/features/course`](src/features/course) / [`practice`](src/features/practice) | 课程数据和练习逻辑 |
| [`src/features/review`](src/features/review) / [`vocabulary`](src/features/vocabulary) | 复习调度和词库检索 |
| [`docs`](docs) | 开发路线、内容来源与校验 |

## 内容来源与授权

练习由原创题目和注明出处的精选例句组成，不是官方真题，也不覆盖完整考试词纲。参考词库来自 [KyleBing/english-vocabulary](https://github.com/KyleBing/english-vocabulary)，使用 [BSD 3-Clause 许可](public/lexicon/LICENSE.txt)。首页媒体的独立署名见 [素材说明](assets/README.md)。
