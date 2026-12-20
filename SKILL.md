---
name: skill-admin-lang
description: B2B 中台三端（admin 后台 / web 门户 / mini-crm）多语言统一规范。核心是「原子词收敛 + 字段单一来源 + 提示模板」——term.* 原子词表（zh 源词 / en 锁定译法）、field.* 字段与列名单一来源、msg.* 成功/失败/校验/确认模板、views.* 页面专属文案、tenant-packs 租户语言包，以及键命名、前缀后缀收敛、ICU 占位与转义、门禁验收。Use when 新增或修改任何用户可见文案（模板文本、label、placeholder、title、按钮、提示、表格列名、菜单、页面标题）、清理硬编码中文、新建页面或数据实体字段、新增租户专属叫法、做多语言 Code Review，或编辑 */src/locales/**、scripts/i18n*、pages.json 标题。
---

# skill-admin-lang —— 三端多语言统一规范

> 适用：`admin`（Vue 3 + vue-i18n 9，JS 语言包）、`web`（Nuxt 3 + vue-i18n 9，JSON 语言包）、`mini-crm`（uni-app + Vue 3 + TS，TS 语言包，字典驱动生成）。
> 目标只有一句话：**一句话一个键、一个词一个译法、一个字段一个来源、租户只改词不改句**——从机制上杜绝「词泛滥」。

## 1. 先读哪一份

| 你要做的事 | 读 |
|---|---|
| 判断一条文案该放哪一层、键怎么起名 | `references/placement-decision.md` → `references/key-naming.md` |
| 在 admin 里新增 / 改造页面、字段、列、提示 | `references/admin-architecture.md` → `references/page-workflow.md` |
| 处理租户专属叫法（客户→门店 等） | `references/tenant-packs.md` |
| 在 web 门户做文案 | `references/web-rules.md` |
| 在 mini-crm 做文案 | `references/mini-crm-rules.md` |
| 改完要验收、或页面报错 / 显示键名 | `references/gates-and-troubleshooting.md` |

只改一条文案也要先过 §3 决策表和 §4 铁律；不必通读全部 references。

## 2. 三端速览

| | admin | web | mini-crm |
|---|---|---|---|
| 语言包根 | `admin/src/locales/` | `web/locales/<zh-CN\|en>/<ns>.json` | `mini-crm/src/locales/{zh-cn,en}/` |
| 源语言 → 派生语言 | `zh-cn` → `en`（field 由词表生成，views 人工） | `zh-CN` → `en`（JSON 逐键平价） | `zh-cn` → `en`（字典 `scripts/i18n/dict/*.txt` 生成） |
| 组件内取值 | `this.$t('k')`（Options API） | `const { t } = useLocale()` | `$t('k')` / `import { t } from '@/locales'` |
| 非组件位置取值 | `import i18n from '@/locales'; i18n.global.t('k')` | `translate('k')` from `~/libs/i18n` | `import { t } from '@/locales'` |
| 字段回退 | `resolveField(vm, entity, key)` → `field.<entity>` → `field.base` | `field('entity', 'key')` 同链 | `resolveField(entity, key)` 同链 |
| 原子词表 | `term/table.js`（手写，唯一真值） | 无独立 term 层，复用词按 `common.*` | `term/table.ts`（生成物，改字典） |
| 提示模板 | `msg.*` + `msgSuccess/msgFailed` | `error.*` / `common.*` | `msg.*` + `msgSuccess/msgFailed` |
| 租户包 | `tenant-packs/<code>.js` | `tenant-packs/<code>.json` | `tenant-packs/<code>.ts` |
| 门禁 | `i18n:scan` `i18n:keycheck` `i18n:refcheck` `i18n:tenantcheck` + `build` | `i18n:scan` `i18n:keycheck` + `nuxt typecheck` + `build` | `i18n:scan/keycheck/tenantcheck --strict` + `typecheck` + `build:h5` |

## 3. 文案落点决策表（按顺序判断，命中即停）

| 顺序 | 判断 | 落点 | 举例 |
|---|---|---|---|
| 1 | 后端返回 / 运营录入 / 接口契约值 / 示例种子数据？ | **不进语言包**；契约值行尾 `// i18n-exempt`，展示名走映射层 | 订单状态码、商品名、`msg.includes('…')` 判别 |
| 2 | 货币符号 / 计量单位 / 日期数字格式？ | `format.*` + `Intl`（不自造格式） | `format.currencySymbol`、`Intl.NumberFormat` |
| 3 | 可复用的名词 / 动词 / 状态词？ | `term.<cat>.<key>`（先登记词表再用） | `term.entity.customer`、`term.action.save` |
| 4 | 数据字段名 / 表格列名 / 表单项 label？ | `field.<entity>.<key>`；≥3 实体同文案 → `field.base` | `field.order.tradeCode` |
| 5 | 通用成功 / 失败 / 校验 / 确认 / 加载提示？ | `msg.*` 模板 + ICU 具名参数 | `msg.success` + `{ action: term.action.save }` |
| 6 | 跨页面的短词 / 系统词（取消、确定、操作、全部…）？ | `common.*` | `common.confirm` |
| 7 | 某租户特有叫法？ | `tenant-packs/<code>.*`，**优先覆写 term 原子词** | T000004 `term.entity.customer: 门店` |
| 8 | 以上都不是：页面专属标题 / 描述 tip / 空态 / 业务提示？ | `views.<route>.<key>`（后缀白名单） | `views.eXorder.detail.closeConfirm` |

字段与列名**共用同一个键**，禁止在 `views` 里再写一遍列名；通用提示**禁止**在 `views` 里另造「保存成功」。细则：`references/placement-decision.md`。

## 4. 十条铁律

1. **模板与源码不出现中文字面量**（注释、`// i18n-exempt` 行、`i18n-exempt-file` 文件除外）；门禁 `i18n:scan` 目标 0。
2. **同一句中文只定义一次**：已有同文案键必须复用，不建新键；同文案异键由 `i18n:keycheck` 拦截。
3. **原子词译法全局锁死**：en 翻译命中词表必须用词表译法（Customer 不写 Client，Code 不写 Number）；同一中文在词表只能出现一次（对象字面量同名键会静默覆盖——先 `rg` 再登记）。
4. **字段名单一来源**：页面只写 `field('entity', 'key')` / `resolveField`，不手写字段中文；英文 field 由 `i18n:genfields` 生成，不手翻。
5. **提示只走模板**：通用反馈一律 `msg.success / msg.failed / msg.required / msg.confirmDelete …`，动作词传 `term.action.*`，字段名传 `resolveField` 结果；页面级「保存成功 / 删除失败」键一律不建。
6. **整句进语言包，不拼接**：`t('a') + name + t('b')` ✗ → `t('k', { name })` ✓；参数用 ICU 具名 `{name}`，不用 `{0}`。
7. **键名规范**：全 camelCase，深度 ≤ 4（命名空间另计），`views` 叶键后缀只用白名单 `Title / Label / Placeholder / Hint / Empty / Confirm / Success / Failed / Count / Unit`；`Tip / Desc / Text / Sub / Error` 一律并入 `Hint / Failed`。
8. **用词收敛**：新增（不用 添加/创建/新建）、编辑（不用 修改/变更）、删除（不用 移除/清除）、查看、全部；提示以「请」开头；失败尾句「请稍后重试」。
9. **切语言必须刷新**：模块作用域 / props 默认值 / 普通回调里禁用 `this.$t`（`this` 为 undefined），用 `import i18n from '@/locales'` + `i18n.global.t`，字典常量用 `get label()`；web 端动态文案数组必须 `computed`，`useHead` 用函数形式。
10. **租户只改词**：源码与默认包一律写源词「客户」；「门店」只允许出现在 `tenant-packs/`；租户包只能覆写 `overridable` 原子词，`en` 段必须英文；`i18n:tenantcheck` 0 问题。

## 5. 标准工作流

**新增 / 修改一条文案**

1. 按 §3 定层 → 2. 查已有键（`rg -n "<中文或英文>" src/locales`，同文案复用）→ 3. 登记键（admin：手写 `zh-cn` + 对应 `en`；web：两个 JSON 同步；mini-crm：写字典后 `gen-locales`）→ 4. 源码引用（admin `this.$t` / `resolveField` / `msgSuccess`；web `t` from `useLocale`；mini-crm `t` from `@/locales`）→ 5. 跑门禁（§6）→ 6. 中英各看一眼页面。

**改造一个存量页面 / 域**（详见 `references/page-workflow.md`）

盘点（`i18n:scan --only`）→ 定契约（路由→命名空间，接口→实体）→ 字段层（`db/<entity>` 缺键）→ 词表层（新名词登记 `term/table`）→ 页面层（`views/<route>`）→ 接线替换（整块替换，列定义外抽 `columns.js`）→ 收口（scan 0 → keycheck / refcheck / tenantcheck 0 → build）。

## 6. 验收门禁（缺一不算完成）

| 端 | 必跑命令 | 通过标准 |
|---|---|---|
| admin | `npm run i18n:scan` · `npm run i18n:keycheck` · `npm run i18n:refcheck -- --strict` · `npm run i18n:tenantcheck` · `npm run build` | 全部 0 问题，build 退出码 0；模板文本节点无裸 `$t(`；props 默认值无 `this.$t` |
| web | `npm run i18n:scan` · `npm run i18n:keycheck` · `npx nuxt typecheck` · `npm run build` · `node <skill>/scripts/check-json-packs.mjs locales` | 0 问题；**build 不可省略**（scan/keycheck/typecheck 查不出模板结构与未定义 `t`） |
| mini-crm | `npm run i18n:scan -- --strict` · `npm run i18n:keycheck -- --strict` · `npm run i18n:tenantcheck -- --strict` · `npm run typecheck` · `npm run build:h5` | 全部 0 问题 |

通用收口清单与常见报错（`this.$t undefined`、裸 `$t(`、`buildTermMessages` 导出缺失、`msg.js` 语法错、显示键名等）见 `references/gates-and-troubleshooting.md`。

## 7. 目录

```
skill-admin-i18n/
├── SKILL.md                          # 本文件：定位、决策表、铁律、工作流、门禁
├── README.md                         # 总览、安装 / 同步、版本
├── references/
│   ├── placement-decision.md         # 存放决策表详解、上提规则、层间不重复、契约值边界
│   ├── key-naming.md                 # 命名空间、键结构、后缀白名单、用词收敛、ICU 占位/转义/复数
│   ├── admin-architecture.md         # admin 分层目录、term 词表、field 回退、msg 模板、装配、代码写法
│   ├── page-workflow.md              # 单页 / 单域改造流水线、列外抽、安全作业
│   ├── tenant-packs.md               # 三端租户语言包机制与规则
│   ├── web-rules.md                  # web 门户：架构、语言解析、加载、十二条硬规则、三条运行期约束
│   ├── mini-crm-rules.md             # mini-crm：字典驱动生成、源码用法、语言切换、门禁
│   └── gates-and-troubleshooting.md  # 门禁清单、Review 清单、报错 → 原因 → 修法
├── scripts/
│   └── check-json-packs.mjs          # JSON 语言包通用校验（平价 / 空值 / 占位符 / 保留字 / 复数前导空白）
└── demos/                            # 三端可直接照抄的最小示例
```

## 8. 高频事故（看到就停）

- 模板里 `$t('x')` 没包 `{{ }}` → 页面原样显示 `$t('x')` 字符串。
- props 默认值 / 模块作用域写 `this.$t` → `Cannot read properties of undefined (reading '$t')`。
- 批量替换把 `<template #default>` / `<el-tag>` 开标签删掉 → 编译不报错但渲染空白。
- 语言包对象字面量同名键 → 后者静默覆盖前者，旧键成为死键。
- 键父子嵌套（`a.b` 是字符串又有 `a.b.c`）→ 深合并后取到对象。
- vue-i18n 保留字 `@ { } |` 未转义 → 解析成 linked message / 占位符 / 复数，渲染出键名。
- 自动转换后没跑 `build` → 模板结构错误或未定义 `t` 直到上线才暴露。

`demos/` 内有 admin 列表页、表单抽屉、列定义、字段包、页面包、词表登记、租户包，以及 web / mini-crm 页面的最小写法，新代码照抄即可。