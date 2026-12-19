# 分层与命名契约（layering-rule）

> 本文件描述改造的**目标态**：改造完成的页面长什么样、文案该放哪一层、文件该叫什么、key 怎么写。
> 它是「判定放哪层」的依据，不是增量动作清单——
> 「怎么把存量页面搬成这个形态」见 `page-extraction-rule.md`，
> 「同一句话不要存两份」见 `dedup-rule.md`。

## §1 目录契约

```
admin/src/locales/
├── index.js                  # 唯一装配入口
├── helper.js                 # 解析器（不要改成全局 $f，保持显式 import）
├── lang/                     # 遗留：框架命名空间，只允许删键不允许加新业务键
│   ├── zh-cn.js
│   └── en.js                 # 冻结
└── zh-cn/                    # 分层语言包：新代码只写这里
    ├── index.js              # 组装三层
    ├── general.js            # → common
    ├── field.base.js         # → field.base
    ├── db/<entity>.js        # → field.<entity>
    └── views/<route>.js      # → views.<route 嵌套>
```

硬约束：

1. 新业务文案**禁止**写进 `lang/zh-cn.js`（该文件正在收缩，只减不增）。
2. 新业务文案**禁止**写进 `lang/en.js`（未维护）。
3. `common` 的物理来源只有 `zh-cn/general.js`；`zh-cn/index.js` 里不要出现第二处 `common`。

## §2 通用层：`general.js` → 命名空间 `common`

```js
export default {
	// 动作词
	add: '新增', reset: '重置', expand: '展开', collapse: '收起',
	// 表单与校验通用词
	pleaseInput: '请输入', pleaseSelect: '请选择', startDate: '开始日期',
	// 系统级反馈
	tip: '提示', confirmDelete: '确定删除吗？', saveSuccess: '保存成功'
	// …
};
```

命名空间保持 `common` 而文件名是 `general.js`，是**刻意的**：`layout`、`setting`、`login` 等框架文件里已有 `$t('common.xxx')`，改键名会牵动框架文件。文件名表达分层，键名保持兼容。

**字段类词在 common 上是转发键**，值引用 `field.base`，不是复制：

```js
import base from './field.base.js';

const fieldAliases = {
	name: base.name,
	status: base.status,
	remark: base.remark,
	sort: base.sort,
	createTime: base.createTime
};

export default {
	...fieldAliases,
	delete: '删除'
	// …
};
```

这样改 `field.base.createTime` 时 `common.createTime` 自动同步，不会出现两份中文各自漂移。新代码一律用 `field.base.*`。

**已在 `common` 收敛、改造时必须优先复用的通用词**（不要新建同义键）：

| 场景 | 键 | 用法 |
|---|---|---|
| 下拉 / 选择器空值占位 | `allOf` = `全部{name}` | `$t('common.allOf', { name: field('dataSource') })` |
| 金额 + 单位 | `amountYuan` = `{amount} 元` | 数字格式化仍在页面，措辞与单位收在 common |
| 单位单字 | `currencyUnit` = `元` | 输入框后缀，如「初始授信金额 [元]」 |
| 信用代码前缀 | `creditCodePrefix` = `信用代码` | 搜索区前缀与表单标签共用（全称归 `field.*`） |
| 结果提示（增/改/删/提交/排序/加载） | `addSuccess` … `loadFailed` | 矩阵见 `dedup-rule.md` §5，页面一律不许另写 |
| 状态词（启用/停用/必填/选填/上移/下移） | `enabled` … | 清单见 `dedup-rule.md` §6 |

新增 `common` 键的门槛：**≥2 个页面使用**，且不含实体专有名词。达不到就留在 `views`。

## §3 字段层：`field.base.js` 与 `db/<entity>.js`

### §3.1 `field.base.js` —— 跨实体通用字段

```js
export default {
	id: 'ID', name: '名称', status: '状态', remark: '备注',
	sort: '排序', createTime: '创建时间', updateTime: '更新时间'
};
```

上提条件（两条必须同时满足）：

1. 出现在 **≥3 个实体**；
2. 各实体的**中文叫法完全一致**。

反例：`name` 在客户里是「客户名称」、在角色里是「角色名称」——
**不许**为了复用而统一成「名称」，那会直接改错界面文案。这类词留在各自 `db/<entity>.js`。

### §3.2 `db/<entity>.js` —— 一表一文件

```js
/**
 * enterpriseUser 字段中文名
 * 对应后端客户来源登记表（线上注册 ONLINE），接口 system.enterpriseUser.*
 */
export default {
	custName: '单位名称',
	custContact: '联系人',
	custPhone: '联系人手机号',
	ownerName: '销售负责人',
	certStatus: '认证状态'
};
```

- `entity` 取 **`$API` 路径上的实体**：`this.$API.system.enterpriseUser.list` → `enterpriseUser`。不要自创名字。
- 实体文件命名用 camelCase（`enterpriseUser.js`），与 `$API` 上的键一致。
- 只放**名词性字段名**。禁止放：句子、按钮文案、`width/align/formatter`、枚举值的中文（枚举走 `$DICT`）。
- 通用字段（`createTime`/`updateTime`/`remark`）**不要**在实体文件里重复声明，交给回退链。
- **同义字段用 import 引用，不抄中文**：同一业务含义、同一叫法只是挂在另一张单据上时：

```js
// db/customerCertApply.js
import enterpriseCustomer from './enterpriseCustomer.js';

export default {
	applyNo: '认证单号',
	custName: enterpriseCustomer.custName,   // 客户名称
	custPhone: enterpriseCustomer.custPhone
};
```

改一处，两张单据同步生效。字段叫法真的不同时各写各的（详见 `dedup-rule.md` §3）。

### §3.3 登记

新建实体必须在 `zh-cn/db/index.js` 登记，否则键取不到：

```js
import enterpriseUser from './enterpriseUser.js';
import customer from './customer.js';

export default { enterpriseUser, customer };
```

## §4 页面层：`views/<route>.js`

### §4.1 文件命名 = 路由把 `/` 换 `.`

| 路由 | 文件 |
|---|---|
| `/eXenterprise/user/manage` | `views/eXenterprise.user.manage.js` |
| `/eXenterprise/customers/manage` | `views/eXenterprise.customers.manage.js` |

一页面一文件。禁止把 `customers/manage`、`customers/audit`、`customers/industry` 塞进一个 `customers.js`。

### §4.2 命名空间必须真实嵌套（最容易踩的坑）

vue-i18n 把 `.` 当路径分隔符。把对象键写成带点的字面量：

```js
// ❌ 永远取不到：$t('views.eXenterprise.user.manage.listTip')
export default { 'eXenterprise.user.manage': { listTip: '…' } };
```

必须由汇总文件逐层嵌套：

```js
// views/index.js
import userManage from './eXenterprise.user.manage.js';

export default {
	eXenterprise: {
		user: { manage: userManage }
	}
};
```

单页文件本身只写文案，不带命名空间外壳（外壳由汇总文件负责，避免每个文件重复三层包装）。

### §4.3 单页文件的分节与命名后缀

```js
export default {
	search: { custNamePlaceholder: '单位名称', registeredAt: '注册时间' },
	listTip: '共 {total} 个注册用户 · 本页只做查看与资料维护',
	rowAction: { certify: '客户认证', certifying: '认证中' },
	saveDrawer: { titleEditRegister: '编辑注册资料', ruleCustName: '请填写单位名称' }
};
```

| 后缀 | 用途 |
|---|---|
| `…Placeholder` | 输入框占位符（含搜索项） |
| `…Prefix` | 输入框前缀标签 |
| `…Hint` | 卡片头部的灰色说明 |
| `…Rule` | 校验文案，如 `ruleCustPhoneFormat` |
| `titleCreate…` / `titleEdit…` | 抽屉标题按模式区分 |
| `…Tip` | 结果 / 影响说明，如 `submitSuccessPassed`、`auditedLocked` |

- **标准提示不进 views**：`saveSuccess` / `saveFailed` / `loadFailed` / `confirmDelete` 一律取 `common.*`（矩阵见 `dedup-rule.md` §5）。views 里的 `…Tip` 只放需要说明业务影响的结果文案。
- 只被本页引用的抽屉/组件，文案挂在本页文件下的子节点（`saveDrawer.` / `certDrawer.`），**不单开文件**。
- 一旦该抽屉被第二页引用，再抽成 `views/<其自身路由>.js` 并迁移键。

## §5 回退链与解析器

```js
import { resolveField, resolveView } from '@/locales/helper';

methods: {
	field(key) { return resolveField(this, 'enterpriseUser', key); },
	page(key, params) { return resolveView(this, 'eXenterprise.user.manage', key, params); }
}
```

| 解析器 | 查找顺序 | 找不到时 |
|---|---|---|
| `resolveField` | `field.<entity>.<key>` → `field.base.<key>` | `console.warn` + 返回 key 原文 |
| `resolveView` | `views.<namespace>.<key>` | `console.warn` + 返回 key 原文 |

实现要点（改 helper 时不要破坏）：

1. **必须读一次 `i18n.locale`**：建立渲染依赖，否则切换语言时组件不重算。
2. 检查键是否存在用 `te(path) || te(path, 'zh-cn')`：en 下缺失时回落源语言，不误报。
3. 只允许**两级**回退（实体 → base）。禁止再加一层落到 `common`，否则字段名与通用词会互相污染。

## §6 装配入口

```js
// locales/index.js
import zh_cn from './lang/zh-cn.js';
import zh_cn_layered from './zh-cn/index.js';

const zhCnMessages = { ...zh_cn, ...zh_cn_layered };

if (import.meta.env.DEV) {
	const duplicated = Object.keys(zh_cn_layered).filter(key => key in zh_cn);
	if (duplicated.length) console.warn(`[i18n] 顶层命名空间重复：${duplicated.join('、')}`);
}
```

- 分层包**后展开**，同名顶层以分层包为准。
- 开发期必须告警：顶层命名空间重复意味着一个来源的键被静默覆盖，很难排查。
- `zh-cn/index.js` 只做组装，不写任何文案：

```js
import general from './general.js';
import base from './field.base.js';
import db from './db/index.js';
import views from './views/index.js';

export default { common: general, field: { base, ...db }, views };
```

## §7 `en` 策略

- 现阶段**只维护 zh-cn**，`lang/en.js` 冻结不动，不新增 `en/` 目录。
- 分层包目前只有 `zh-cn/`。将来补齐翻译时，**镜像**建 `en/`（同名文件、同名键），装配入口按语言分别合并；不要做成 `en-db` / `en-views` 这类按层拆的平行目录。
- 语言切换时 en 缺键会回落 zh-cn（`fallbackLocale: 'zh-cn'`），不会白屏。

## §8 key 命名总则

1. 全小驼峰，`[a-zA-Z0-9_]`，**不得**包含 `.`、空格、中文。
2. 语义完整，不要 `text1`/`msg2` 这种占位名。
3. 同一含义复用同一个 key，不同含义不复用——
   「认证状态」字段名是 `field.enterpriseUser.certStatus`，行内按钮说「认证中」是 `views.….rowAction.certifying`，两者不同层不同键。
4. 不在 key 里体现语言（不写 `zhName`），语言由所在目录决定。
