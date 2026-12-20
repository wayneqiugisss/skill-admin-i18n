# skill-admin-lang —— B2B 中台三端多语言统一规范（Skill）

> 仓库名 `skill-admin-i18n`，Skill 名 `skill-admin-lang`。v2.0 起同时覆盖 **admin 后台 / web 门户 / mini-crm** 三端。

一句话目标：**一句话一个键、一个词一个译法、一个字段一个来源、租户只改词不改句** —— 从机制上杜绝「词泛滥」。

核心机制四件事：

1. **原子词收敛**：`term.*` 原子词表是唯一真值（zh 源词 / en 锁定译法 / 类别 / 是否可被租户覆写），命中词表的词翻译全局一致。
2. **字段单一来源**：字段名与表格列名共用 `field.<entity>.<key>`（缺键回退 `field.base`），页面只写键不写中文。
3. **提示模板**：成功 / 失败 / 校验 / 确认 / 加载只走 `msg.*` 模板 + ICU 具名参数，页面不再各造「保存成功」。
4. **租户语言包**：租户只覆写 `overridable` 原子词（客户 → 门店），其余按键自动派生，不复制整套语言包。

## 适用范围

| 端 | 技术栈 | 语言包形态 |
|---|---|---|
| admin 后台 | Vue 3 + vue-i18n 9（Options API） | `src/locales/` 分层 JS 包：`term` 词表 / `field.*` / `msg.*` / `common.*` / `views.*` |
| web 门户 | Nuxt 3 + vue-i18n 9 | `locales/{zh-CN,en}/<ns>.json`，逐键平价 |
| mini-crm | uni-app + Vue 3 + TS | `scripts/i18n/dict/{zh,en,meta}.txt` 字典 → 生成 `src/locales/**` |

## 安装 / 同步

**方式一：克隆为独立 Skill 目录（推荐，便于 `git pull` 更新）**

```bash
git clone https://github.com/wayneqiugisss/skill-admin-i18n.git <skills-dir>/skill-admin-lang
# 后续更新
cd <skills-dir>/skill-admin-lang && git pull
```

**方式二：直接复制本目录**到 `<skills-dir>/skill-admin-lang/`（Qoder / Claude Code / Codex 都以 `SKILL.md` 为入口）。

> Agent 通过 `SKILL.md` frontmatter 的 `name` / `description` 决定何时加载本 Skill；`references/` 按需读取，不必一次通读。

## 目录结构

```
skill-admin-lang/
├── SKILL.md                          # 入口：定位、文案落点决策表、十条铁律、工作流、门禁、高频事故
├── README.md                         # 本文件：总览、安装 / 同步、快速上手、版本
├── references/
│   ├── placement-decision.md         # 落点决策详解、上提规则、层间不重复、契约值边界
│   ├── key-naming.md                 # 命名空间、键结构、后缀白名单、用词收敛、ICU 占位 / 转义 / 复数
│   ├── admin-architecture.md         # admin 分层目录、term 词表、field 回退、msg 模板、装配、代码写法
│   ├── page-workflow.md              # 单页 / 单域改造流水线、列外抽、批量改造安全作业
│   ├── tenant-packs.md               # 三端租户语言包机制与规则
│   ├── web-rules.md                  # web 门户：架构、语言解析、加载、硬规则、运行期约束
│   ├── mini-crm-rules.md             # mini-crm：字典驱动生成、源码用法、语言切换、门禁
│   └── gates-and-troubleshooting.md  # 门禁清单、Review 清单、报错 → 原因 → 修法
├── scripts/
│   └── check-json-packs.mjs          # JSON 语言包通用校验（平价 / 空值 / 占位符 / 保留字 / 复数空白）
└── demos/                            # 三端可直接照抄的最小示例
    ├── admin-list-page.vue           # admin 列表页（列定义外抽 + computed 选项 + 模板提示）
    ├── admin-form-drawer.vue         # admin 表单抽屉（模板标题 / computed rules / props 默认值）
    ├── admin-columns.js              # admin 列定义：只存 prop + field 键
    ├── admin-field-entity.js         # admin 字段层 db/<entity>.js + 登记 + 生成英文
    ├── admin-views-route.js          # admin 页面层 views/<route>.js + 嵌套登记
    ├── admin-term-register.js        # admin 原子词表登记片段（六类 + overridable）
    ├── tenant-pack.js                # 租户语言包（稀疏覆写，含 web / mini-crm 对照）
    ├── web-page.vue                  # web 门户页面（useLocale / computed / useHead 函数式）
    └── mini-crm-page.vue             # mini-crm 页面（t / resolveField / syncPageTitle / 字典流程）
```

## 快速上手

### 新增或修改一条文案

1. 按 `SKILL.md` §3 决策表定层：契约值 → 不进包；格式 → `format.*`；可复用词 → `term.*`；字段 / 列名 → `field.*`；通用提示 → `msg.*`；跨页短词 → `common.*`；租户叫法 → `tenant-packs`；其余 → `views.<route>.*`。
2. 先查已有键：`rg -n "<中文或英文>" src/locales`（admin）/ `locales`（web）/ `scripts/i18n/dict`（mini-crm），同文案必须复用。
3. 登记键：admin 手写 `zh-cn` + `en`（field 英文用 `npm run i18n:genfields` 生成）；web 两个 JSON 同步；mini-crm 写字典后 `node scripts/i18n/gen-locales.mjs`。
4. 源码引用：admin `this.$t` / `resolveField` / `resolveView` / `msgSuccess`；web `t` / `field` from `useLocale()`；mini-crm `t` from `@/locales`。
5. 跑门禁（见下），中英各看一眼页面。

### 改造一个存量页面 / 域

盘点（`i18n:scan --only`）→ 定契约（路由 → 命名空间，接口 → 实体）→ 字段层（`db/<entity>` 缺键）→ 词表层（新名词登记 `term/table`）→ 页面层（`views/<route>`）→ 接线替换（整块替换，列定义外抽 `columns.js`）→ 收口（scan 0 → keycheck / refcheck / tenantcheck 0 → build）。详见 `references/page-workflow.md`。

### 新增租户专属叫法

只在 `tenant-packs/<code>.*` 写差异：优先覆写 `term.entity.customer` 这类 `overridable` 原子词，`en` 段必须英文；源码与默认包一律写源词「客户」。详见 `references/tenant-packs.md`。

## 验收门禁（缺一不算完成）

| 端 | 必跑命令 | 通过标准 |
|---|---|---|
| admin | `npm run i18n:scan` · `npm run i18n:keycheck` · `npm run i18n:refcheck -- --strict` · `npm run i18n:tenantcheck` · `npm run build` | 全部 0 问题，build 退出码 0 |
| web | `npm run i18n:scan` · `npm run i18n:keycheck` · `npx nuxt typecheck` · `npm run build` · `node <skill>/scripts/check-json-packs.mjs locales` | 0 问题 |
| mini-crm | `npm run i18n:scan -- --strict` · `npm run i18n:keycheck -- --strict` · `npm run i18n:tenantcheck -- --strict` · `npm run typecheck` · `npm run build:h5` | 全部 0 问题 |

### JSON 语言包校验脚本

```bash
node scripts/check-json-packs.mjs <localesDir> [--source=zh-CN] [--strict]
# 例：在 web 目录执行  node <skill>/scripts/check-json-packs.mjs locales
```

检查：JSON 解析 / 命名空间外壳 / 非字符串值 / 键平价（缺键、多余键、缺 ns 文件）/ 空文案 / ICU 具名占位符集合一致 / `{0}` 位置参数 / 未转义 `@ { }` / 复数前导空白 / 源语言同文案异键（词泛滥信号）/ 目标语言含中文。退出码：0 通过，1 有错误（`--strict` 下提示也算），2 用法错误。零依赖，Node ≥ 18。

## 版本记录

- **v2.0（2026-12-20）**：升级为三端统一规范 `skill-admin-lang`；新增原子词收敛、字段单一来源、提示模板、租户语言包三端机制；新增 8 份 references、`check-json-packs.mjs` 校验脚本与 9 个可照抄示例；补齐门禁清单与报错 → 原因 → 修法手册。
- **v1.0**：admin 存量页面语言包化治理（common / field / views 三层 + 列定义外抽）。