---
name: admin-i18n
description: 后台「非 i18n 页面 → 语言包模式」的治理改造 skill——把模板里硬编码中文的存量页面，按三层目标态（common / field / views）批量改造为语言包消费，并把重复文案收敛成单一来源。含单页改造流水线（清点分类 → 字段层 → 页面层 → 三段式接线 → 列定义外抽 → 原子化去重 → 校验验收）、标准提示收敛矩阵、批量替换的安全作业与结构事故防范、扫描与键集断言。Use when 语言包治理/存量页面改造/i18n 接入/中文硬编码清理/文案抽离/去重原子化/标准提示收敛/新增页面文案/改字段 label，或编辑 admin/src/views/**、admin/src/locales/** 需要把文案迁入语言包。
---

# Skill: admin-i18n —— 非 i18n 页面的语言包化治理改造

## 一、技能定位

这是**治理改造**技能，不是翻译技能。

| | 输入 | 动作 | 输出 |
|---|---|---|---|
| 本技能 | 模板里写死中文的存量页面 | 按标准流水线改造 | 只从语言包取文案的页面 + 单一来源的语言包 |

「改」的永远是**文案的来源**，不是文案的内容：改造前后用户看到的中文应逐字不变（少数统一口径的改写，必须在改造说明里单独列出并给出理由）。

三类改造对象：

1. **存量页面** —— 模板 `label` / `placeholder` / `title` / 按钮文字 / 提示语 / 空态里还有中文字面量。
2. **语言包自身** —— 同一句中文在多页面、多文件重复定义，需要收敛为「一次定义、多处引用」。
3. **标准提示** —— 各页面自定义「新增成功 / 更新成功 / 删除成功」，需要收敛到 `common.*`。

## 二、目标态（改造完成的样子）

三层落点 + 三段式接线 + 列定义外抽，三者缺一都不算改造完成。

| 层 | 命名空间 | 落点 | 回答的问题 |
|---|---|---|---|
| 通用 | `common.*` | `zh-cn/general.js` | 动作词、系统级提示、跨页格式串 |
| 字段 | `field.<entity>.*` / `field.base.*` | `zh-cn/db/<entity>.js` / `field.base.js` | 这个**字段**叫什么中文名 |
| 页面 | `views.<route>.*` | `zh-cn/views/<route>.js` | 这个**页面**自己的说法 |

三段式接线（每个改造过的组件都必须有，命名不得改写）：

```js
import { resolveField, resolveView } from '@/locales/helper';

const PAGE_NAMESPACE = 'eXenterprise.customers.audit'; // 路由 / → .
const ENTITY = 'customerCertApply';                   // $API 路径上的实体

methods: {
	field(key) { return resolveField(this, ENTITY, key); },
	page(key, params) { return resolveView(this, PAGE_NAMESPACE, key, params); }
}
```

列定义外抽：同目录 `columns.js` 里 `field` 只存 key，模板 `v-for` + 每列统一提供 `#default`。

## 三、治理流水线（0–7 步）

| 步 | 动作 | 完成判据 |
|---|---|---|
| 0 | 盘点：`npm run i18n:scan -- --only=<模块> --detail`，圈出本批路由与组件 | 改造清单（路由 / 组件文件 / 命名空间 / 实体） |
| 1 | 定契约：路由 → 命名空间；`$API` → 实体名；附属实体挂第二常量（如 `CERT_ENTITY`） | 每个文件顶部常量明确 |
| 2 | 字段层：补 `db/<entity>.js` 缺键；同义字段用 import 引用；新建文件登记 `db/index.js` | 字段名只有一个来源 |
| 3 | 页面层：建 / 补 `views/<route>.js`，按组件分节，登记 `views/index.js` | 键集覆盖全部页面说法，无缺键告警 |
| 4 | 接线：script 三段式 + methods 首部 `field()/page()`；模板逐块替换 | 模板中文归零（注释不计） |
| 5 | 列外抽：同目录 `columns.js`，模板改 `v-for` | 列宽 / 顺序 / 增删列只改一处 |
| 6 | 原子化：去重、上提、参数化、提示收敛（`rules/dedup-rule.md`） | 无重复定义、无页面级「成功/失败」措辞 |
| 7 | 验收：扫描归零 + 编译通过 + 键集断言（`rules/governance-rule.md` §4–§6） | 三项全绿 |

批量改造以**组件**为最小提交单元（一个抽屉 / 一个列表页改完再进下一个），不要一页只改一半就跳到下一页。

## 四、五条铁律（其余见各 rule）

1. 模板里不出现中文字面量（注释除外）。
2. 字段中文名只有一个来源 `field.*`；`views` 里不许再写一遍。
3. 同一句中文只定义一次；第二处出现就**引用**，不复制。
4. 标准结果提示只来自 `common.*`，页面不许另写措辞。
5. 改造完成 = 扫描 0 + 编译通过 + 键集断言通过，三者缺一不算完成。

## 五、安全作业（事故教训，必须遵守）

- **整块替换，不逐行抠**：逐行改 `el-table-column` / `el-descriptions-item` 极易丢掉 `<template #default>` / `<el-tag>` 开标签，结果是渲染空白或结构错乱，而**编译不报错**。
- **每批改完立即复核**：grep 引号内中文与文本节点中文，且必须看 `git diff` 确认标签成对。
- **语言包里的字从原文复制**：「逾期 / 逆期」、「creditOff / creditsOff」这类错字肉眼难辨，写完必须反查。
- **临时校验脚本随用随删**，不留在仓库。

细则见 `rules/page-extraction-rule.md` §7。

## 六、目录分工

| 文件 | 内容 |
|---|---|
| `README.md` | 技能总览、适用场景、快速上手、落地进度 |
| `rules/layering-rule.md` | **目标态契约**：目录、文件命名、命名空间嵌套、回退链、装配入口 |
| `rules/page-extraction-rule.md` | **单页改造作业指导**：清点 → 接线 → 列外抽 → 安全作业 → 验收 |
| `rules/dedup-rule.md` | **文案原子化与去重**：上提三档、同义引用、参数化手法、提示收敛矩阵 |
| `rules/governance-rule.md` | **治理与校验**：判定树、废弃、校验三件套、Review 清单、反模式、事故库 |
| `demos/db-entity.js` | 实体字段文件（含「同义字段引用」写法） |
| `demos/views-route.js` | 页面文案文件（分节 + 原子化写法） |
| `demos/columns.js` | 列定义外抽 |
| `demos/list-page.vue` | 列表页骨架：`field()/page()` 挂载、`v-for` 渲染列、搜索区 |
| `demos/form-drawer.vue` | 抽屉骨架：label 走 `field()`、`rules` 放 computed |
| `demos/verify-keys.mjs` | 键集断言脚本：缺键 / 冗余键一次查完 |

## 七、校验方式（重要）

`admin` 的 `npm run build` **本来就不通过**：`bpmn-js/lib/Modeler` 缺失，Rollup 在导入解析阶段即失败，与本轮改造无关，不能拿来当门禁。

- 模板 / 脚本：`@vue/compiler-sfc` 的 `parse` + `compileTemplate`（选项式 API 不必 `compileScript`）
- 语言包：读文件后 `new Function` 求值，或复制成 `.mjs` 后 `node --check`
- 键集：抽出页面里 `page()/field()/$t()` 的 key 逐一断言存在，并反查「定义了没人用」的冗余键 → `demos/verify-keys.mjs`
- 进度：`node scripts/i18n-scan.mjs --only=<模块> --detail`（`--only` 是路径子串匹配，写全 `eXenterprise/...`；用 `node` 直调，`npm run -- --only=` 在部分环境不透传参数）

细节见 `rules/governance-rule.md` §4。
