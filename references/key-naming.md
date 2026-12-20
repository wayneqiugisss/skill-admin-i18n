# 键命名与用词收敛（三端通用）

## 1. 命名空间

| 命名空间 | 装什么 | admin | web | mini-crm |
|---|---|---|---|---|
| `term.<cat>.<key>` | 原子词：entity / attr / mod / action / status / fixed | ✅ `term/table.js` | — | ✅ 生成物 |
| `field.<entity>.<key>` / `field.base.*` | 字段名 / 列名 | ✅ | ✅ `field.json` | ✅ |
| `msg.*` | 提示模板 | ✅ `msg.js` | `error.*` | ✅ `msg.ts` |
| `common.*` | 跨页短词 / 系统词 | ✅ `general.js` | ✅ `common.json` | ✅ |
| `format.*` | 货币 / 单位 / 格式产物 | ✅ `format.js` | ✅ `format.json` | ✅ |
| `views.<route>.<key>` | 页面专属文案 | ✅ `views/<route>.js` | `<ns>.<domain>.<key>`（文件名即命名空间） | ✅ `views.ts` |
| `systemMenu.*` | 后端菜单标题覆写（键 = 菜单编码） | ✅ `en/systemMenu.js` | — | — |
| `skin.<skinKey>.*` | 皮肤专属营销文案 | — | ✅ | — |
| `brand.*` | 站点身份（名称 / slogan / 指标说明） | — | ✅ | — |
| `error.<domain>.*` | 域内错误 / 校验 | — | ✅ | — |
| `lang.*`（legacy） | 框架遗留命名空间 | ✅ 冻结 | — | — |

**新命名空间 = 新文件**（web：`locales/<code>/<ns>.json`；admin：`zh-cn/<name>.js` + `en/<name>.js` + `index.js` 登记）。命名空间只增不改名；改名 = 全量迁移。

## 2. 键结构

```
<namespace>.<domain|.entity|.route>.<sub>.<leaf>
term   . action   .         save
term   . entity   .         customer
field  . order    .         tradeCode
field  . base     .         remark
msg    . success
common . confirm
format . unit     .         piece
views  . eXorder.detail .   closeConfirm        （admin：路由 / → .）
auth   . login    .         pageTitle           （web：文件名 auth 即顶层）
views  . orders.detail .   title               （mini-crm：页面标题固定 views.<ns>.title）
```

规则：

- 全部 **camelCase**；命名空间 / 实体 / 路由段保持代码原名（`eXorder`、`eXenterprise.customers.audit`）。
- 深度 **≤ 4**（命名空间另计）；再深说明该拆子命名空间或拍平（`a.b.c.d.e.f` → `a.b.cDEF`）。
- 叶键 **名词性用名词、动作性用动词**：`pageTitle` / `placeholder` / `hint` / `getCode` / `remove`。
- **同一中文同一键**：先 `rg` 已有键再新增；禁止同文案异键（keycheck 拦截，跨域字典白名单除外）。
- 键名里**不写租户词**（不要 `storeName` / `customerName` 二选一），租户差异经参数 `{customer}` 或词表派生。
- 键名里**不写语言**、不写 `zh` / `en`、不写 `text1` / `label2` 这类无语义序号。
- 对象字面量中**同名键会静默覆盖**（admin `term/table.js` 事故：`stage` / `received` / `optional` / `toContract` 死键）→ 新增前 `rg -n "^\s*<key>:" <file>`。
- **父子不得同时为叶子**：`a.b` 是字符串又有 `a.b.c` → 深合并后取到对象（事故：`views.components.scTable.columnSetting`）→ 子键改同级 `columnSettingEmpty`。

## 3. `views` 叶键后缀白名单（CI 校验）

| 后缀 | 语义 | 并入的变体 |
|---|---|---|
| `Title` | 标题 / 弹窗标题 | `Name`（作标题时）、`Heading` |
| `Label` | 表单 / 详情项标签 | — |
| `Placeholder` | 输入占位 | `Ph`、`Input` |
| `Hint` | 辅助说明 / 描述 / tip | **`Tip` `Desc` `Text` `Sub` `Help` 全并入** |
| `Empty` | 空态 | `NoData`（页面专属时） |
| `Confirm` | 确认问句 | `ConfirmText`、`Ask` |
| `Success` / `Failed` | 页面专属结果提示（通用走 `msg.*`） | `Error` → `Failed` |
| `Count` / `Unit` | 计数 / 单位 | `Num` → `Count` |

无后缀的裸名词叶键只允许：`title`（mini-crm 页面标题约定）、按钮动作词直接用 `term.action.*` / `common.*`。

## 4. 用词收敛表（中文口径，CI 检测同义异键）

| 收敛组 | 统一用词 | 禁用变体 |
|---|---|---|
| 新增类 | 新增 | 添加、创建（按钮语境）、新建 |
| 编辑类 | 编辑 | 修改、变更（按钮语境） |
| 删除类 | 删除 | 移除、清除（数据语境） |
| 查看类 | 查看 | 详情（作动作时）、浏览 |
| 全量类 | 全部 | 所有、全量 |
| 提示起始 | 请 | 敬请、麻烦 |
| 失败尾句 | 请稍后重试 | 请检查网络后重试 / 请刷新页面后重试（除非确有特定下一步） |
| 空态 | 暂无数据 | 没有数据、无记录 |
| 加载 | 加载中… | 正在加载、读取中 |

英文口径：动作词用词表（Add / Edit / Delete / View / Save / Submit…）；句首大写、其余小写（按钮 / 标签用 Title Case 按项目现状）；句末句号只在完整句；失败句统一 `. Please try again.`。

## 5. 占位、转义、复数（vue-i18n 消息语法）

| 规则 | 写法 | 说明 |
|---|---|---|
| 具名参数 | `'请输入{label}'` → `t('msg.promptInput', { label })` | 不用 `{0}` 位置参数（译文语序会变） |
| 数字不写死 | `'请输入{length}位验证码'` + 常量 `SMS_CODE_LENGTH` | 文案与校验共用同一常量 |
| `@` 字面量 | `{'@'}` | `手机号{'@'}企业编码`——否则被当 linked message |
| `{ }` 字面量 | `{'{'}` `/{'}'}/` | 代码示例、模板说明 |
| `\|` 字面量 | `{'\|'}` | 否则被当复数分隔 |
| 英文复数 | `"{count} item \| {count} items"` | 中文无复数，两段相同或不写 `\|` |
| 复数分支前导空白 | 禁止 | vue-i18n 会吞掉第二分支前导空白，分隔符 `·` 移到模板 |
| 列表 / 列表格式 | `Intl.ListFormat` | 不手写 `、` / `, `

**不拼接句子**：`t('a') + name + t('b')` ✗（英文语序、空格不同）→ `t('k', { name })` ✓。多租户术语通过 `__customerTerm()` / `field.base.buyerCustomer` 作为参数传入，不拼进键名。

## 6. 原子词登记规则（admin `term/table.js`）

```js
// word(zh, en, cat, flags)；cat ∈ entity | attr | mod | action | status | fixed；flags: { overridable: true }
customer: word('客户', 'Customer', 'entity', { overridable: true }),
code:     word('编码', 'Code', 'attr'),
add:      word('新增', 'Add', 'action'),
optional: word('可选', 'Optional', 'mod'),       // mod：前缀修饰，en 可为空 = 英文省略
creditCode: word('统一社会信用代码', 'Unified Social Credit Code', 'fixed'),
```

- 键 = `cat.leaf`，跨类目可同名（`attr.view` 与 `action.view` 曾混用，已纠正：查看属 action）。
- **同一中文全局一个译法**；多字复合词可直接登记 `attr`（最长匹配不会误拆）。
- `PROTECTED_WORDS` 里的词不参与租户替换（客户端 / 门店客户 等技术或映射术语）；en 替换按词边界 `\bCustomer\b`。
- 登记后：`npm run i18n:genfields`（field 英文联动）→ `i18n:keycheck`。

## 7. 页面标题与菜单

| 端 | 标题来源 |
|---|---|
| admin | 路由 `meta.title` 直接引用 `term.*` / `systemMenu.*` 键；菜单显示走 `systemMenu.*`（en 用短名，防侧栏溢出） |
| web | `useHead(() => ({ title: t('…') }))`（函数形式） |
| mini-crm | `pages.json` 的 `navigationBarTitleText: '%views.<ns>.title%'`，三处（pages.json / `src/locale/zh-Hans.json` / `en.json`）必须齐全 |