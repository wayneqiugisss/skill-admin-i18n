# 单页 / 单域改造流水线（admin 为主，三端同构）

> 最小提交单元 = **一个组件改完**（一个抽屉 / 一个列表页），不要一页改一半跳下一页。

## 0. 盘点

```bash
node scripts/i18n-scan.mjs --only=eXenterprise/customers/audit --detail   # admin；npm run -- --only 在部分环境不透传
npm run i18n:scan -- --detail --only=pages/account                        # web
npm run i18n:scan -- --strict                                             # mini-crm
```

产出改造清单：路由 / 组件文件 / 命名空间 / 实体 / 硬编码行。

## 1. 定契约

- 路由 `/eXenterprise/customers/audit` → `PAGE_NAMESPACE = 'eXenterprise.customers.audit'`，页面包 `zh-cn/views/eXenterprise/customers/audit.js`，`views/index.js` **真实嵌套**登记（不能是带点的字面 key）。
- `$API.system.customerCertApply.*` → `ENTITY = 'customerCertApply'`；附属实体另起常量。
- 只被本页引用的抽屉 / 对话框归本页命名空间；跨页共享的放 `views.components.<name>`。

## 2. 字段层

- 补 `zh-cn/db/<entity>.js` 缺键（中文从原文复制，反查错字）。
- 同义字段 `import` 引用；≥3 实体同文案上提 `field.base`。
- 新名词登记 `term/table.js`；`npm run i18n:genfields` 生成英文。

## 3. 页面层

- 建 / 补 `views/<route>.js`，按组件分节（`certDrawer.*`、`detailPanel.*`），后缀只用白名单。
- 先 `rg` 已有同文案键（common / msg / 其他 views），能复用就不新建。

## 4. 接线替换

三段式 + methods 首部 `field()` / `page()`：

```js
import { resolveField, resolveView } from '@/locales/helper';
const PAGE_NAMESPACE = 'eXenterprise.customers.audit';
const ENTITY = 'customerCertApply';
// methods: { field(key) {…}, page(key, params) {…} }
```

模板逐块替换：

| 原写法 | 改后 |
|---|---|
| `<el-table-column label="订单号">` | `label="订单号"` → `:label="field('tradeCode')"`（或整列外抽） |
| `placeholder="请输入名称"` | `:placeholder="$t('msg.promptInput', { label: field('name') })"` |
| `<el-button>新增</el-button>` | `{{ $t('term.action.add') }}` |
| `title="新增客户"` | `:title="$t('msg.addOf', { label: $t('term.entity.customer') })"` |
| `this.$message.success('保存成功')` | `msgSuccess(this, 'save')` |
| `this.$message.error(res.message)` | `msgFailed(this, 'save', res.message)` |
| `rules: { name: [{ message: '请输入名称' }] }` | 放 computed：`message: this.$t('msg.required', { label: this.field('name') })` |
| 空态 `暂无数据` | `$t('common.noData')` |

## 5. 列定义外抽

同目录 `columns.js`，`label` 只存字段 key，模板 `v-for` + 每列统一 `#default`：

```js
export const tableColumns = [
  { prop: 'tradeCode', field: 'tradeCode', minWidth: 160, showOverflowTooltip: true },
  { prop: 'amount', field: 'amount', width: 120, align: 'right', slot: 'amount' }
];
```

```vue
<el-table-column v-for="col in tableColumns" :key="col.prop" :prop="col.prop" :label="field(col.field)"
  :width="col.width" :min-width="col.minWidth" :align="col.align" :show-overflow-tooltip="col.showOverflowTooltip">
  <template #default="scope">
    <slot v-if="col.slot" :name="col.slot" :row="scope.row" :value="scope.row[col.prop]" />
    <span v-else>{{ scope.row[col.prop] || '-' }}</span>
  </template>
</el-table-column>
```

## 6. 安全作业（事故库）

- **整块替换，不逐行抠**：逐行改 `el-table-column` / `el-descriptions-item` 极易丢 `<template #default>` / `<el-tag>` 开标签——编译不报错，渲染空白。
- **改完立即复核**：`rg` 引号内中文 + 文本节点中文；看 `git diff` 确认标签成对。
- **语言包的字从原文复制**：逾期 / 逆期、creditOff / creditsOff 这类错字肉眼难辨。
- **自动转换后必跑**：模板裸 `$t(` 扫描（文本节点无 `{{ }}`）、props 默认值 `this.$t` 扫描、SFC 编译检查、`build`。
- **批量替换不要动 `// i18n-exempt` 行尾注释**的位置（曾被挪进标签属性之间导致 `Element is missing end tag`）。
- 临时脚本放 `tmp/`，不进仓库。

## 7. 收口

```bash
node scripts/i18n-scan.mjs --only=<route>          # 本页 0 行
npm run i18n:keycheck                               # 平价 / 占位 / 后缀 / 同文案异键 0
npm run i18n:refcheck -- --strict                   # 引用键 zh/en 都存在
npm run i18n:tenantcheck                             # 租户包 0 问题（若改了 term / field）
npm run build                                       # 退出码 0
```

浏览器中英各过一遍：无键名、无占位符残留、英文界面无中文、侧栏不溢出。

## 8. 并行分工口径（多 Agent / 多人）

- 写集按目录隔离（一个域一个执行者），**全局词表（term/table.js）、msg.js、general.js、field.base.js、generated 文件由 Lead 单点注入**，避免同名键冲突。
- 每清完一个域即回报行数，不等全量。
- 词表以现状为准，先转换再补查重；不要陷入「词表打磨」循环。
- 合并冲突时：i18n 基线是上游祖先 → 冲突文件**以上游逻辑为准，再重新套 i18n**，不要用旧 i18n 侧覆盖上游新增代码。