# 文案原子化与去重（dedup-rule）

> 原子化 = 每句中文只有一个**定义处**，其余都是引用或参数化。
> 适用范围：流水线第 6 步（改造收尾），以及任何新增文案。跳过这一步，改造只是把中文从模板搬到另一个文件。

## §1 三条铁律

1. **同文件不重复**：同一个 `views/<route>.js` 里，同一句话只出现一次；第二个组件要用就提到该文件顶层。
2. **跨文件必引用**：实体字段用 `import` 引用（不抄中文）；同命名空间跨组件用顶层键共享；跨命名空间一律上提到 `common`（不许硬指别页的键）。
3. **变体必参数化**：只差数字 / 名称 / 单位的句子做成模板串，不许复制多份后各改一个数字。

## §2 上提四档

| 档 | 起点 → 终点 | 判定条件 | 实例 |
|---|---|---|---|
| 1 | `views` 子节点 → 同文件顶层 | 同路由两个以上组件共用 | 保存抽屉与详情抽屉都要「基本信息」→ `cardBasic` |
| 2 | `views` → `common` | ≥2 个页面使用，且不含实体专有名词或具体数字 | `allOf` / `amountYuan` / `currencyUnit` / `creditCodePrefix` |
| 3 | `db A` → `db B`（import 引用） | 同一业务含义、同一叫法，只是挂在不同单据上 | `customerCertApply.custContact = customer.custContact` |
| 4 | `db` → `field.base` | ≥3 个实体且**叫法完全一致** | `createTime` / `externalId` |

上提必须**同一次改动内完成**：新层加键 + 旧层删键 + 调用点切换。分三次改会出现两个来源并存的漂移窗口。

档 2 的反例：「共 {total} 个客户 · 客户只由认证通过后进入」是本页说法，不因为含 `{total}` 就进 `common`。

## §3 同义字段：引用，不抄

```js
// db/customerCertApply.js
import customer from './enterpriseCustomer.js';

export default {
	applyNo: '认证单号',
	custName: customer.custName,          // 客户名称
	custCreditCode: customer.custCreditCode,
	custContact: customer.custContact,
	// 审核列表与审核抽屉都要展示电话，与主档是同一个字段，引用而不是另起一个叫法
	custPhone: customer.custPhone
};
```

改一处，两张单据同步生效。**不要**在认证单里再写一遍 `custName: '客户名称'`。

字段叫法真的不同时（客户叫「客户名称」、角色叫「角色名称」），各写各的，不许为了复用强行统一。

## §4 参数化手法表

| 手法 | 写法 | 落地实例 |
|---|---|---|
| 计数 | `'{count} 项'` | `itemCount` |
| 带标题的计数 | `'{title}（{count}）'` | `cardWithCount`（11+ 处卡片头共用） |
| 金额 + 单位 | `'{amount} 元'` | `common.amountYuan` |
| 单据量词 | `'{count} 单'` / `'{count} 笔'` | `billCountValue` / `docCountValue` |
| 后缀（括号备注） | `'（{count} 红冲）'` | `redCountSuffix` |
| 状态后缀 | `'（已停用）'` | `disabledSuffix` |
| 多字段组合摘要 | `'收 {collect} · 退 {refund} · 罚 {forfeit}'` | `compositionValue` |
| 下拉空值占位 | `'全部{name}'` | `common.allOf` |
| 带名字的标题 | `'{name} · 授权'` | `titleWithName` |
| 进度 | `'{audited} / {total} 项已审'` | `auditedProgress` |
| 汇总句 | `'共 {total} 项资质：通过 {passed} 项，驳回 {rejected} 项'` | `submitSummary` |
| 标签：值 | `'{label}：{value}'` | `submitInitLine` |
| 日期区间 | `common.to` + `common.startDate` / `common.endDate` | 搜索区 `sc-date-picker` |

规则：

- `{name}` 这类插值**只放变量**，不要把整句拆成前缀 + 后缀两个键再拼，那样更难维护。
- 单位不能合并：`项 / 单 / 笔 / 条` 各有业务含义，宁可各留一个键。
- 枚举组用**接口值**作键名（`payment.MONTHLY`、`certStatus.pending`），页面用 `page(\`...${value}\`)` 取值，新增枚举只补一行。

## §5 标准提示收敛矩阵

| 场景 | 成功 | 失败 |
|---|---|---|
| 新增 | `common.addSuccess` | `common.addFailed` |
| 更新 / 编辑 | `common.updateSuccess` | `common.updateFailed` |
| 保存 | `common.saveSuccess` | `common.saveFailed` |
| 删除 | `common.deleteSuccess` | `common.deleteFailed` |
| 提交 | `common.submitSuccess` | `common.submitFailed` |
| 排序 | `common.sortSuccess` | `common.sortFailed` |
| 通用动作（状态切换等） | `common.operationSuccess` | `common.operationFailed` |
| 加载 | — | `common.loadFailed` |

写法固定：

```js
this.$message.error((response && response.message) || this.$t('common.operationFailed'));
this.$message.success(this.$t('common.updateSuccess'));
```

- **页面再「只在这一页出现」也不许另写一份**「更新成功」，这是本技能明令收敛的部分。
- 例外只有**业务结果说明**：需要通过结果解释后续影响时才用 views 文案，例「审核通过，客户已写入客户管理」「已驳回，认证资料退回来源侧可重新发起」。这类文案必须带业务信息，而不是动作词的复述。
- 确认类弹窗文案（`confirmDelete` / `confirmLogout`）同属 `common`。

## §6 枚举与状态词收敛

| 词 | 落点 |
|---|---|
| 启用 / 停用 | `common.enabled` / `common.disabled` |
| 必填 / 选填 | `common.required` / `common.optional` |
| 上移 / 下移 | `common.moveUp` / `common.moveDown` |
| 展开 / 收起 | `common.expand` / `common.collapse` |
| 搜索 / 重置 / 取消 / 确定 / 关闭 / 清空 / 至 | `common.search` … |
| 主档「正常 / 停用」 | `views.archiveNormal` + `common.disabled`（「正常」是页面说法，「停用」是通用词） |
| 认证状态 / 积分流水 / 支付方式 | 各自 `views` 下的枚举组，键 = 接口值 |

**枚举的显示名走 `$DICT`，不进语言包**：`$DICT` 答「值 → 显示名」，i18n 答「字段名 / 页面说法 → 中文」。两者混用，新增枚举时必漏。

## §7 去重的边界（别把语义改错）

去重的前提是**同一含义**，不是长得像：

| 看起来一样 | 实际判定 |
|---|---|
| 「手机号」vs「联系电话」 | 同一字段同一业务含义 → 统一为主档叫法并记录在改造说明；若真是座机字段 → 各自定义 |
| 「处理时间」vs「审核时间」 | 同一动作 → 在 `db` 层统一为「审核时间」，所有页面同步 |
| 「项」vs「单」vs「笔」 | 量词不同 → 不合并 |
| 「全部」vs「所有」 vs「全部XX」 | 表单占位用 `allOf`；筛选 chip 的「全部」是页面说法 |
| 「未开启」在详情抽屉与审核抽屉 | 同义 → 提到同文件顶层或 `common`，不各写一份 |

遇到拿不准的，**先按原词保留并在改造说明里列出**，不要为了「看起来统一」改错业务语义。

## §8 反例（见到即拦）

| 反例 | 问题 |
|---|---|
| 两个页面各写 `saveSuccess: '保存成功'` | 措辞从此开始分叉，改一处不同步 |
| `amountYuan: '{amount} 元'` 在 manage 与 audit 各存一份 | 应进 `common` |
| `creditCodePrefix` 每页一个 | 应进 `common` |
| 详情抽屉与保存抽屉各写 `cardBasic: '基本信息'` | 应提到同文件顶层 |
| `postpone: '逾期'` 写成「逆期」 | 错字进语言包，等于全站错 |
| 同一张单据的字段在 `db A` 里重新抄一遍 | 应 import 引用 |
| 把「共 12 个客户」提到 `common` | 带实体语义的句子不进通用层 |
| 拆成 `prefixName: '第'` + `suffixItem: '项'` 再拼 | 插词序语言会崩，整句参数化 |
