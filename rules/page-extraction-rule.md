# 单页改造作业指导（page-extraction-rule）

> 适用对象：`admin/src/views/**` 下**仍有中文字面量**的页面，以及新建页面。
> 最小交付单元 = **一个组件文件**（列表页 / 保存抽屉 / 详情抽屉 / 审核工作台），改完一个再进下一个，任何一步都可回退。

## §0 改造前先定契约

动第一行代码之前，先把这四件事写下来（写在改造清单里，后面每一步都引用它们）：

| 项 | 取值方法 | 例 |
|---|---|---|
| `PAGE_NAMESPACE` | 路由 `/` 换 `.` | `/eXenterprise/customers/audit` → `eXenterprise.customers.audit` |
| `ENTITY` | 页面主接口 `$API.<ns>.<entity>.*` 取 `<entity>` | `$API.system.customerCertApply.list` → `customerCertApply` |
| 附属实体 | 出现第二个实体的字段时挂第二常量 | `CERT_ENTITY = 'customerCertApply'` → `certField()` |
| 命名空间是否已登记 | 看 `zh-cn/views/index.js` | 未登记先补，否则键永远取不到 |

**同路由的多个组件共用一个命名空间**：`customers/manage` 下的 `index / save / area / detail` 都用 `views.eXenterprise.customers.manage`，按组件名分节（`saveDrawer.*` / `areaDrawer.*` / `detailDrawer.*`），列表页自己的说法放顶层。

**跨命名空间不能互取**：`audit` 页不能 `page('areaDrawer.pickArea')` 复用 `manage` 页的键；真需要共享就上提到 `common.*` 或新建共享层，不是硬指别处。

## §1 清点与分类（不许边改边想）

```bash
npm run i18n:scan -- --only=<模块路径> --detail
```

逐条命中的中文只归入五类之一：

| 类别 | 例子 | 去向 |
|---|---|---|
| A 字段名 | `label="单位名称"`、表格列名、表单 `label`、`descriptions-item` 标签 | `field.<entity>.<key>`（通用字段走 `field.base`） |
| B 页面说法 | 提示语、空态、卡片标题、行内动作、本页特有的叫法 | `views.<route>.<key>` |
| C 通用词 | 搜索 / 重置 / 取消 / 确定 / 关闭 / 清空 / 展开 / 收起 / 至 | `common.*`，已有就复用 |
| D 枚举显示值 | 认证状态 1→认证中、类型字典项 | **不迁移**，走 `$DICT` |
| E 已在别处定义过 | 「基本信息」「全部XX」「{n} 元」等跨组件重复句 | **引用或参数化**，见 `dedup-rule.md` |

判定方法：随**数据值**变化 → D 类字典；已存在同句 → E 类引用；否则按「字段 / 页面 / 通用」三选一。

命中的扫描结果按**组件**归堆，不要按文件行号顺序改——同一组件的键要一次性想全，否则语言包会反复增删。

## §2 字段层落地

1. 有 `db/<entity>.js` 只补缺键；没有就新建（模板 `demos/db-entity.js`），并在 `db/index.js` 登记。
2. 通用字段（`createTime` / `updateTime` / `remark` / `status` / `name` / `sort` / `id`）**不写**，靠回退链取 `field.base`。
3. **同一业务含义的字段换个单据时用 import 引用，不抄中文**：

```js
// db/customerCertApply.js
import customer from './enterpriseCustomer.js';

export default {
	applyNo: '认证单号',
	// 认证单与主档是同一对「联系人 / 手机号」，引用而不是另起一个叫法
	custContact: customer.custContact,
	custPhone: customer.custPhone
};
```

4. 叫法确实不同的（如审核动作时间在详情页与审核页）：**统一一次口径**，只改 db 一处，所有页面同步，不要让两页各写一个词。

## §3 页面层落地

1. 文件名 = 路由把 `/` 换 `.`；一个路由一个文件，禁止把 `customers.manage / customers.audit / customers.industry` 合成 `customers.js`。
2. 按组件分节，只被本页引用的抽屉写成子节点（`saveDrawer.` / `areaDrawer.` / `certDrawer.`），不单开文件。
3. 分节内按「列表 / 搜索 / 卡片 / 弹窗 / 提示」聚拢，键名带语义后缀：

| 后缀 | 用途 | 例 |
|---|---|---|
| `…Placeholder` | 输入框占位符 | `initLevelPlaceholder` |
| `…Prefix` | 输入框前缀标签 | `rejectReasonPrefix` |
| `…Hint` | 卡片头部 / 表单灰色说明 | `filesHint` |
| `…Tip` | 长句提示 | `paymentTip` |
| `…Empty` | 空态描述 | `noQualData` |
| `…Rule` / `rule…` | 校验文案 | `ruleLevel` |
| `…Title` / `title…` | 弹窗 / 卡片标题 | `rejectDialogTitle` |
| `…Success` / `…Failed` | 仅限**本页特有**的反馈；标准结果提示一律 `common.*` | `passSuccess` |

4. 带占位符的句子写成模板串（`'{title}（{count}）'`），不要拼字符串。

## §4 消费侧接线

### §4.1 script：三段式 + 两个方法

```js
import { resolveField, resolveView } from '@/locales/helper';

const PAGE_NAMESPACE = 'eXenterprise.customers.audit';
const ENTITY = 'customerCertApply';

methods: {
	field(key) { return resolveField(this, ENTITY, key); },
	page(key, params) { return resolveView(this, PAGE_NAMESPACE, key, params); }
}
```

- 方法名固定 `field` / `page`，全项目一致，Review 时一眼分辨「取字段名」还是「取页面说法」。
- 两个方法放在 `methods` **最前面**，后面才挂 `applyStatusText` 这类字典映射。
- 第二实体加 `certField(key) { return resolveField(this, CERT_ENTITY, key); }`。

### §4.2 模板：三种写法各归其位

```html
<!-- 字段名 -->
<el-descriptions-item :label="field('custName')">{{ dash(detail.custName) }}</el-descriptions-item>

<!-- 页面说法（可带插值） -->
<span class="list-tip">{{ page('listTip', { total, tab: activeTabText }) }}</span>
<span class="aside-count">{{ page('certDrawer.auditedProgress', { audited: auditedCount, total: items.length }) }}</span>

<!-- 通用词 -->
<el-button @click="visible = false">{{ $t('common.close') }}</el-button>
```

- 带插值一律命名插值，**不要**字符串拼接。
- 属性值必须加 `:`：`label="..."` → `:label="field('x')"`，`placeholder="..."` → `:placeholder="page('x')"`，`title` / `prefix` / `description` / `range-separator` 同理。
- `iframe` 的 `title` 属可访问性文本，同样要迁：`:title="page('certDrawer.pdfPreviewTitle')"`。

### §4.3 枚举 / 映射文案走 methods

```js
certStatusText(status) {
	const map = {
		0: this.page('detailDrawer.certStatus.pending'),
		1: this.page('detailDrawer.certStatus.certing'),
		2: this.page('detailDrawer.certStatus.certified'),
		3: this.page('detailDrawer.certStatus.rejected')
	};
	return map[Number(status)] || '--';
}
```

模板里的三元表达式（`{{ x === 0 ? '选填' : '必填' }}`）换成 `{{ x === 0 ? $t('common.optional') : $t('common.required') }}`；超过两档的映射一律搬进 methods 用 `page()`。

### §4.4 消息提示

```js
this.$message.error((response && response.message) || this.$t('common.operationFailed'));
this.$message.success(this.$t('common.saveSuccess'));
```

- 保持「后端 `message` 优先，前端兜底」：后端返回可读错误时不能被前端文案覆盖。
- 兜底只从 `common.*` 取（`loadFailed` / `saveFailed` / `operationFailed` / `submitFailed`…），页面不另写「操作失败」。
- 真正的**业务结果**提示（如「审核通过，客户已写入客户管理」）是页面说法，留在 `views`。

### §4.5 数字与单位

```js
money(value) { return Number(value || 0).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
formatAmount(value) { return this.$t('common.amountYuan', { amount: this.money(value) }); }
```

格式化只保留数字部分，措辞与单位来自语言包；`元` 这类单字单位用 `common.currencyUnit`，不要每处写一遍。

## §5 列定义外抽

### §5.1 同目录 `columns.js`

```js
export const tableColumns = [
	{ prop: 'applyNo', field: 'applyNo', width: 150 },
	{ prop: 'custName', field: 'custName', minWidth: 220, showOverflowTooltip: true },
	{ prop: 'dataSource', field: 'dataSource', width: 110, align: 'center', slot: 'sourceType' },
	{ prop: 'handleTime', field: 'handleTime', width: 170, dash: true }
];
```

- `field` 只存 key；列宽 / 顺序 / 对齐 / 溢出提示全在这里，模板不再出现数字。
- `slot` 标记需要自定义渲染的列；`dash` 标记空值渲染为 `--`。
- 不要出现 `label: '单位名称'`，那等于没外抽。

### §5.2 模板 `v-for`——插槽必须「始终提供」

```html
<el-table-column
	v-for="col in tableColumns"
	:key="col.prop"
	:prop="col.prop"
	:label="field(col.field)"
	:width="col.width"
	:min-width="col.minWidth"
	:align="col.align"
	:show-overflow-tooltip="col.showOverflowTooltip"
>
	<template #default="scope">
		<template v-if="col.slot === 'sourceType'">…</template>
		<template v-else-if="col.slot === 'qualCount'">
			<span>{{ page('itemCount', { count: scope.row.qualCount }) }}</span>
		</template>
		<template v-else-if="col.dash">{{ dash(scope.row[col.prop]) }}</template>
		<template v-else>{{ scope.row[col.prop] }}</template>
	</template>
</el-table-column>
```

**禁止**条件注册插槽：

```html
<!-- ❌ 插槽函数仍会注册，普通列渲染成空白 -->
<template v-if="col.slot === 'certStatus'" #default="scope">…</template>
```

### §5.3 与 `scTable` 的关系

`scTable` 内部是 `<el-table><slot /></el-table>`，`v-for` 生成的列进入默认插槽，行为不变；它会在末位自动追加 `min-width="1"` 的填充列，`fixed="right"` 的操作列仍按声明顺序排。

## §6 改造收尾：原子化

同一个中文在本页出现多次（表格标签 + 搜索项 + 抽屉 label）→ **一次定义，三处引用**；跨组件 / 跨页重复的句子按 `dedup-rule.md` 上提或参数化。这一步不做，改造只是把中文换了个文件。

## §7 批量替换的安全作业（血泪教训）

模板里动几十处中文，**风险不在键，在标签结构**。以下四条是硬约束。

### §7.1 分块顺序

```
① script 顶部：import → 常量 → data 里的中文常量（枚举数组化）
② computed / methods：rules、映射函数、格式化、toast
③ 模板：按「卡片 / 区块」整块替换，一块一次，不要跨卡片混合
④ 复核：grep + git diff，再进下一块
```

先改 script 再改模板，是因为模板里要写的 `page()`/`field()` 依赖常量已经存在。

### §7.2 替换的原始文本必须包含闭合标签

```diff
- <template #default="scope">
-   <el-tag :type="certStatusTagType(scope.row.certStatus)" size="small">
-     {{ certStatusText(scope.row.certStatus) }}
-   </el-tag>
- </template>
+ <template #default="scope">
+   <el-tag :type="certStatusTagType(scope.row.certStatus)" size="small">
+     {{ certStatusText(scope.row.certStatus) }}
+   </el-tag>
+ </template>
```

- 只替换「中间那行文字」时会漏掉上下标签，导致 `<template>` / `<el-tag>` 开标签丢失、`</el-tag>` 孤立。**症状：列渲染空白，编译不报错。**
- 自闭合标签（`<sc-date-picker ... />`、`<el-empty ... />`）的 `/>` 必须留在替换范围内，少一个字符整个模板就解析失败。
- `original_text` 不唯一时（同类列多处出现），必须补足上下文（相邻 `prop`、`Math.abs(...)` 之类独特表达式），不要靠 `replace_all` 蒙。

### §7.3 文字与键名逐字核对

- 语言包里的中文**从页面原文复制**，不要重打：曾把「逾期」打成「逆期」（`\u9006` vs `\u903e`），3 处一起错。
- 键名同理：`creditOff` 被打成 `creditsOff`，只有缺失键告警能抓到。
- 改完用 grep 反查生僻词与新键名，别靠肉眼。

### §7.4 每批复核的两条 grep + 一次 diff

```bash
# 引号内中文 + 文本节点中文（注释会命中，人工排除）
rg -n '"[^"]*[一-龥]|>[^<>{}]*[一-龥][^<>{}]*<' <改过的文件>
```

- 结果应为 0（注释除外）。
- **必看 `git diff`**：确认每个 `<template>` / `<el-tag>` / `<el-descriptions-item>` 成对闭合；出现「只改 1 行却整文件 diff」时，说明行尾符被重写，要回退重做最小替换。

## §8 验收

```
□ 重跑 npm run i18n:scan -- --only=<模块>，目标页命中数为 0（注释不计）
□ 引号内中文 / 文本节点中文 grep 为 0
□ compiler-sfc 编译通过（governance-rule.md §4.2）
□ 键集断言通过：page()/field()/$t() 全部存在，且无未被引用的冗余键（demos/verify-keys.mjs）
□ 视觉抽查：表格每列有内容、抽屉每个 label 有字（防结构事故）
□ git diff 只含本页与语言包相关文件，没有顺手改框架文件
```

## §9 常见错误对照

| 症状 | 原因 | 修法 |
|---|---|---|
| 界面显示 `views.eXenterprise.x.y.listTip` | 命名空间写成带点字面 key，或 `views/index.js` 未登记 | 按 `layering-rule.md` §4.2 逐层嵌套 |
| 切换语言后部分文案不刷新 | 直接 `$t`，或 `data()` 里把文案算成了常量 / `titleMap` | 走 `field()/page()`；`rules`、映射表放 computed 或 methods |
| 表格某一列整列空白 | 条件注册了 `#default` 插槽，或替换时丢了 `<template>` / `<el-tag>` 开标签 | 每列都提供插槽；按 §7.2 整块重做 |
| 模板编译报 `Element is missing end tag` | 替换吃掉了自闭合的 `/>` | 把 `/>` 纳入替换范围 |
| 某处字段名改了，另一处还是旧词 | 同一中文在两层各写了一份 | 只保留 `field.*`，页面层删重复定义 |
| 提示后端错误被覆盖 | 用页面文案替换了 `response.message` | 保持 `message \|\| 兜底` 顺序 |
| console 出现「缺少文案」告警 | 键名拼错 / 未登记 / 命名空间跨路由硬取 | 用 §4 的 grep + 键集断言定位 |
| 页面文案在 `common` 里越堆越多 | 为「看起来通用」上提 | 上提是一次性成本，撤回来更贵；不确定留页面层 |
