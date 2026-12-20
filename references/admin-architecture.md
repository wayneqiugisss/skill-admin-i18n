# admin 多语言架构（`admin/src/locales/`）

## 1. 目录与职责

```
admin/src/locales/
├── index.js              # 装配：legacy + 分层包 → 租户稀疏覆写 → 词表派生替换；createI18n({ globalInjection: true })；export default i18n
├── helper.js             # resolveField(vm, entity, key) / resolveView(vm, ns, key, params) / msgSuccess(vm, actionKey) / msgFailed(vm, actionKey, reason)
├── term.js               # 租户派生引擎：按 term.* 覆写对整棵消息树做替换（zh 最长匹配 + 保护词；en 词边界）
├── tenantPack.js         # 租户包运行时：按租户编码加载 tenant-packs/<code>.js，稀疏深合并，登出 reset，epoch 防串租户
├── customerTerm.js       # customerTerm()：读 field.base.buyerCustomer（默认「买家客户」，T000004「门店」）
├── term/
│   ├── table.js          # ★ 原子词表（唯一真值）：word(zh, en, cat, flags)
│   └── index.js          # 导出 term.zh / term.en 消息
├── zh-cn/
│   ├── general.js        # common.*：跨页动作词 / 系统词（取消、确定、操作、全部、展开、收起…）
│   ├── field.base.js     # 跨实体通用字段（≥3 实体同文案才上提）
│   ├── db/<entity>.js    # field.<entity>.*：字段名 / 列名单一来源，一实体一文件，db/index.js 登记
│   ├── msg.js            # msg.*：提示模板（ICU 具名占位）
│   ├── format.js         # format.*：货币符号 / 单位词
│   ├── route.js          # 路由相关文案
│   └── views/<route>.js  # views.<route>.*：页面专属（一页一文件，views/index.js 真实嵌套登记）
├── en/                   # 与 zh-cn 镜像；field 由 scripts/gen-en-fields.mjs 生成；views 人工翻译；systemMenu.js 菜单英文短名
├── lang/{zh-cn,en}.js    # legacy 框架包（login / userCenter / dashboard…）：冻结，只补缺键，不新增键
├── zh-XA/                # 伪本地化（i18n:pseudo 生成），暴露截断 / 硬编码 / 拼接
└── tenant-packs/<code>.js  # 租户稀疏覆写 { 'zh-cn': {...}, en: {...} }
```

装配顺序（每个 locale）：**base（legacy + 分层）→ 租户稀疏覆写（深合并）→ 词表派生替换（整棵树）**。`baseMessages` 只读基线，clone 后合并；缺键回退 zh-cn。

## 2. 原子词表 `term/table.js`

| 类别 | 前缀 | 示例 |
|---|---|---|
| 实体 | `term.entity.*` | 客户 Customer、订单 Order、商品 Product、门店客户 Store Customer |
| 属性 | `term.attr.*` | 名称 Name、编码 Code、状态 Status、手机号 Mobile、所属阶段 Assigned Stage |
| 修饰（前缀） | `term.mod.*` | 可选 Optional、是否 Whether（en 可为空 = 英文省略） |
| 动作 | `term.action.*` | 新增 Add、编辑 Edit、删除 Delete、保存 Save、提交 Submit、审核 Review、通过 Approve、驳回 Reject、导出 Export、导入 Import、查看 View、处理 Process |
| 状态 | `term.status.*` | 待审核 Pending Review、已认证 Certified、已驳回 Rejected、草稿 Draft、全部 All |
| 固定短语 | `term.fixed.*` | 统一社会信用代码、营业执照、启用状态 |

标记：`{ overridable: true }` = 租户可覆写（当前仅 `term.entity.customer`）。`PROTECTED_WORDS` = 不参与租户替换的词。

铁律：

1. 同一中文全局只允许一个英文译法；登记前 `rg` 防同名键静默覆盖。
2. 页面只写 `$t('term.<cat>.<key>')`，禁止硬编码动作词 / 状态词。
3. 多字复合词可直接登记 `attr`，切分按最长匹配。
4. 布尔一律 `term.fixed.typeBool`，不另建 `whether` 键。

## 3. helper 用法

```js
import { resolveField, resolveView, msgSuccess, msgFailed } from '@/locales/helper';

const PAGE_NAMESPACE = 'eXorder.detail';   // 路由 / → .
const ENTITY = 'order';                     // $API 路径上的实体

methods: {
  field(key) { return resolveField(this, ENTITY, key); },
  page(key, params) { return resolveView(this, PAGE_NAMESPACE, key, params); },
  async save() {
    try {
      await this.$API.order.save(this.form);
      msgSuccess(this, 'save');                   // 保存成功
    } catch (e) {
      msgFailed(this, 'save', e.message);        // 保存失败：<原因> / 保存失败，请稍后重试
    }
  }
}
```

| helper | 行为 |
|---|---|
| `resolveField(vm, entity, key)` | `field.<entity>.<key>` → `field.base.<别名>` → `field.base.<key>` → 返回 key + DEV 告警 |
| `resolveView(vm, ns, key, params)` | `views.<ns>.<key>`，缺键告警 |
| `msgSuccess(vm, 'save')` | `$message.success($t('msg.success', { action: $t('term.action.save') }))` |
| `msgFailed(vm, 'save', reason?)` | 有 reason → `msg.failedReason`；无 → `msg.failed` |

## 4. 代码写法（按位置选）

| 位置 | 写法 | 原因 |
|---|---|---|
| Options API 模板文本节点 | `{{ $t('views.x.title') }}` | `globalInjection: true`；**必须包 `{{ }}`** |
| 模板属性 | `:label="$t('term.action.add')"` / `:placeholder="$t('msg.promptInput', { label: field('name') })"` | 动态绑定 |
| methods / computed / data() | `this.$t('…')` | 有 `this` |
| mixin methods | `this.$t` | 合法 |
| **props 默认值 / 模块作用域 / 普通回调 / setup 外的工具函数** | `import i18n from '@/locales'` + `default: () => i18n.global.t('common.noData')` | `this` 为 undefined；箭头函数保持惰性，切语言后新实例取新文案 |
| utils / store / router / config / api 的字典常量 | `get label() { return i18n.global.t('…') }` | import 期直接赋值会冻结当时语言 |
| 路由 `meta.title` | 直接写 `term.*` / `systemMenu.*` 键，渲染时 `$t(meta.title)` | 标题随语言刷新 |
| 校验文案 | 放 computed，`this.$t('msg.required', { label: this.field('name') })` | 切语言刷新 |
| 枚举显示名 | `$DICT`（值 → 展示键） | 不进 i18n 直接翻值 |

整句里的租户术语：`{ term: this.__customerTerm() }` 作为 ICU 参数传入，不拼字符串。

豁免登记：契约值 / 种子数据 / 正则行尾 `// i18n-exempt`；扫描器以此跳过。

## 5. `en` 维护

- `en/field/*`：`npm run i18n:genfields` 由词表生成，**不手改**；`npm run i18n:fieldcheck` 校验覆盖率。
- `en/views/*`、`en/msg.js`、`en/general.js`：人工翻译，命中原子词必须用词表译法。
- `en/systemMenu.js`：菜单英文短名包（W4），键 = 菜单编码，防侧栏溢出。
- `lang/en.js`（legacy）：缺键会回退 zh-cn 导致英文界面显示中文——发现即补。
- 平价门禁：`i18n:keycheck`（zh/en 逐键、空值、占位符、键深、后缀、同文案异键）；`i18n:refcheck --strict`（代码引用键在 zh / en 都存在）。

## 6. 新增一个数据实体的标准动作

1. `zh-cn/db/<entity>.js` 写字段中文（≥3 实体同文案的上提到 `field.base`）→ `db/index.js` 登记。
2. 新名词先登记 `term/table.js`（查重）。
3. `npm run i18n:genfields` 生成 `en/field/<entity>.js`。
4. 页面 `ENTITY = '<entity>'`，`columns.js` 只存 key。
5. `i18n:keycheck` + `i18n:fieldcheck` 通过。