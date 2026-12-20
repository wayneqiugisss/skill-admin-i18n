# 文案存放决策表（三端通用）

> 原则：**按语义归层，不按页面归堆**。先问「它是什么」，再问「它属于谁」。

## 1. 决策表（按顺序判断，命中即停）

| # | 判断问题 | 落点 | 示例 | 禁止做法 |
|---|---|---|---|---|
| 1 | 是后端返回、运营录入、接口契约值、示例 / 种子数据、正则判别用字面量？ | **不进语言包**。契约值行尾 `// i18n-exempt`；整文件豁免在文件头 `// i18n-exempt-file`；展示名走映射层（`dict.<domain>.<code>` / `systemMenu.*`） | 订单状态码 `'待审核'` 作为提交值；`msg.includes('优惠已变化')` | 把契约值翻成英文后提交；把商品名 / 公告塞进语言包 |
| 2 | 是货币符号、计量单位、日期 / 数字格式？ | `format.*`（符号 / 单位词）+ `Intl.DateTimeFormat` / `Intl.NumberFormat`（规则用 CLDR，不自造） | `format.currencySymbol`、`format.unit.piece` | 组件里写死 `¥`、`zh-CN`、`'件起'` 拼接 |
| 3 | 是可复用的名词 / 动词 / 状态词 / 修饰词 / 固定短语？ | `term.<cat>.<key>`——先在词表登记（admin `term/table.js`；mini-crm 改字典 `TERM_SPEC`），再 `$t('term.…')` | `term.entity.customer`、`term.action.save`、`term.status.pendingReview` | 页面里硬编码「新增」「删除」；同一中文在词表登记两个键 |
| 4 | 是数据字段名、表格列名、表单项 label、详情项标签？ | `field.<entity>.<key>`；≥3 个实体同文案 → `field.base.<key>`；英文由词表生成（admin `i18n:genfields`） | `field.order.tradeCode` → 订单号 | 在 `views` 里另写列名；手翻 en field；同一字段在不同页面叫法不一致 |
| 5 | 是通用成功 / 失败 / 校验 / 确认 / 加载 / 选择提示？ | `msg.*` 模板 + ICU 具名参数；`action` 传 `term.action.*`，`label` 传 `resolveField` 结果，`customer` 传 `__customerTerm()` | `msg.success`、`msg.promptSelect`、`msg.confirmDelete` | 页面级「保存成功 / 删除失败 / 请输入xxx」键；`$message` 里写中文 |
| 6 | 是跨页面的短词或系统词（取消 / 确定 / 操作 / 全部 / 展开 / 收起 / 请输入）？ | `common.*`（admin `zh-cn/general.js`；web `common.json`；mini-crm `common.ts`） | `common.confirm`、`common.collapse` | 把页面专属句子放 common；common 与 views 同文案 |
| 7 | 是某租户的特有叫法？ | `tenant-packs/<code>.*`，**优先覆写 `overridable` 原子词**；派生不出的字段级特例才整键覆写 | T000004：`term.entity.customer: 门店 / Store` | 在源码或默认包直接写租户词；覆写非 overridable 词；en 段写中文 |
| 8 | 是页面 / 组件专属的标题、描述 tip、空态、业务规则提示、确认问句？ | `views.<route>.<key>`，叶键后缀用白名单 | `views.eXorder.detail.closeConfirm` | 通用词进 views；键深 > 4；`Tip / Desc / Text / Sub` 后缀 |

web 端没有独立 `term` / `msg` 层：第 3、6 类统一落 `common.*`，第 5 类落 `error.common.*` / `error.<domain>.*`，第 8 类落 `<ns>.<domain>.<key>`（见 `web-rules.md`）。

## 2. 字段层细则（核心数据实例字段 → 原子词）

### 2.1 实体从哪来

实体名取 **接口 / 模型路径上的实体**（`$API.order.trade.*` → `order`），不是页面名。一个页面用多个实体时，主实体给 `ENTITY`，附属实体另起常量（如 `ITEM_ENTITY`），各自 `resolveField(vm, ENTITY, key)`。

### 2.2 中文侧：整串 + 单一来源

- `db/<entity>.js` 仍是纯字符串（`tradeCode: '订单号'`），不做中文切分。
- 同文案 **≥3 个实体**一致 → 上提到 `field.base`（联系人、备注、状态、创建时间…），各实体删除同键，靠回退链取值。
- 实体间同义引用（认证单引用客户主档字段）用 `import` 引用，不再写一遍中文。
- 字段与列名**共用同一键**：`columns.js` 的 `label` 只存 key，由页面 `field()` 解析。

### 2.3 英文侧：词表受控组合（不手翻）

`scripts/gen-en-fields.mjs` 读取 zh 字段标签 → 按词表**最长匹配**切分 → 用 en 原子词按英文词序拼接 → 写入 `en/field/<entity>.js`：

```
zh：[修饰][实体][属性]      客户名称 = 客户 + 名称
en：[Attribute] / [Entity Attribute]   Customer Name
修饰词：所属 → Parent / 不译；上级 → Parent
不可切分 → 登记 term.fixed（统一社会信用代码 → Unified Social Credit Code）
```

覆盖率门禁 `npm run i18n:fieldcheck`：**每条 zh 字段标签必须能被词表覆盖**，否则报错——这保证英文字段永远与中文同源同术语，新增字段英文自动跟上。

### 2.4 回退链

```
field.<entity>.<key>  →  field.base.<别名>  →  field.base.<key>  →  原样返回 key + DEV 告警
```

三端 helper 同口径：admin `resolveField(vm, entity, key)`、web `field(entity, key)`、mini-crm `resolveField(entity, key)`。

## 3. 提示模板细则

通用反馈**只允许**来自 `msg.*`，由三部分组成：

```
msg.<模板>  +  { action: term.action.<动词> }  +  { label: resolveField(...) }
this.$message.success(msgSuccess('save'))                  // admin helper 一行
this.$t('msg.success', { action: this.$t('term.action.save') })   // 直接写法
$t('msg.required', { label: field('tradeCode') })          // 校验
$t('msg.confirmDelete', { label: field('order') })         // 确认
```

| 场景 | 模板 |
|---|---|
| 成功 / 失败 / 带原因失败 / 批量部分成功 | `success` `failed` `failedReason` `partial` |
| 请输入 / 请选择 / 请上传 / 请填写 | `promptInput` `promptSelect` `promptUpload` `promptFill` |
| 必填 / 格式 / 空格 / 非法值 / 大于零 | `required` `invalidFormat` `whitespaceOnly` `invalidValue` `greaterThanZero` |
| 删除确认 / 动作确认 / 带名删除 / 级联删除 | `confirmDelete` `confirmAction` `confirmDeleteOf` `deleteCascadeOf` |
| 加载失败 / 选择前置 / 已存在 | `loadFailed` `loadOfFailed` `selectFirst` `alreadyExistsOf` |
| 新增 / 编辑 / 删除 / 查看 + 对象（标题用） | `addOf` `editOf` `deleteOf` `viewOf` |
| 文件上传类 | `fileTooLarge` `fileTypeNotAllowed` `uploadLimit` `fileDuplicateIgnored`… |

页面**专属**业务提示（含规则解释）才放 `views.<route>.<key>Hint`；后端 `res.message` 透出时包一层 `msg.failedReason`（`reason: res.message`），不把后端中文当文案源。

## 4. 层间不重复（keycheck 会拦）

| 禁止 | 正确 |
|---|---|
| `views.x.tradeCode: '订单号'` 与 `field.order.tradeCode` 同文案 | 删 views 键，用 `field()` |
| `views.x.saveSuccess: '保存成功'` | 删，用 `msg.success` + `term.action.save` |
| `views.x.confirm: '确定'` | 删，用 `common.confirm` |
| `common.xxx` 与 `views.x.yyy` 同文案 | 通用留 common，views 删；或反之 |
| `lang/zh-cn.js`（legacy）与分层包同文案 | 新代码只用分层包；legacy 冻结只补缺键 |

## 5. 枚举 / 字典值：值与展示分离

| 层 | 做法 |
|---|---|
| 契约值 | 中文 / 码值原样保留（提交、比对用），行尾 `// i18n-exempt` |
| 展示 | `$DICT`（admin）或 `dict.<domain>.<code>` 映射到语言包键；未知值回退原值展示，不退化成键名 |
| 判别 | `msg.includes('…')`、正则里的中文是判别条件，豁免不翻 |

## 6. 后端协同边界

| 事项 | 前端做法 | 根治方向 |
|---|---|---|
| 错误消息 | `msg.failedReason` 包一层 | 后端按 `X-Language` / `Accept-Language` 返回；稳定错误码 + `error.<code>` |
| 菜单标题 | 后端下发 title，前端 `systemMenu.*` 覆写（en 短名包防侧栏溢出） | 维持覆写 |
| 导入导出 / 打印 | 表头走 `field.*`，文件名 / 标题走 `views.*` | 模板按语言生成 |