# 租户语言包（tenant-packs）

> 口径：**源码与默认语言包一律写平台源词（「客户」）；租户显示词（「门店」）只允许出现在 `tenant-packs/`。** 租户改的是「词」，不是「句」。

## 1. 机制（三端同构）

```
加载：按租户编码（登录态 tenantCode → 泛域名 → 域名字典 → 档案）找 tenant-packs/<code>.*
合并：{ [locale]: messages } 稀疏深合并到 base 之上（只写差异）
派生：term.* 覆写 → 对整棵消息树做替换（zh 最长匹配 + 保护词；en 词边界）
时机：admin 路由 beforeEach（/login reset；登录态 ensureTenantLocale）；mini-crm 租户变化守卫 + onShow ensureTenantLocale；web 插件 applyTenantOverlay
护栏：登出 reset；epoch 防串租户；baseMessages 只读基线 + clone
```

优先级：**租户包 > default**；派生替换只改值，不改键。

| 端 | 文件 | 形态 | 装配点 |
|---|---|---|---|
| admin | `src/locales/tenant-packs/<code>.js` | `export default { 'zh-cn': {...}, en: {...} }` | `tenantPack.js` + `term.js`（词表驱动） |
| web | `locales/tenant-packs/<code>.json` | `{ "zh-CN": {...}, "en": {...} }` | `libs/i18n/tenantPack.ts` `applyTenantOverlay`（`plugins/4.locale.ts`） |
| mini-crm | `src/locales/tenant-packs/<code>.ts` | `export default { 'zh-cn': {...}, en: {...} }`，`import.meta.glob` 自动登记 | `tenantPack.ts` + `term.ts` |

## 2. 覆写单位：优先原子词

```js
// admin/mini-crm：一个词让字段、菜单、句子全部联动
export default {
  'zh-cn': { term: { entity: { customer: '门店' } }, field: { base: { buyerCustomer: '门店' } } },
  en:      { term: { entity: { customer: 'Store' } }, field: { base: { buyerCustomer: 'Store' } } }
}
```

效果：「客户详情」→「门店详情」、「请选择客户」→「请选择门店」；保护词「客户端」不变。

整键覆写只给**派生不出的特例**：字段级改名（`field.enterpriseCustomer.externalId: 门店编码`）、菜单（`systemMenu.<menuCode>`，键 = 菜单编码）、品牌 / 皮肤文案。

```js
// admin T000004 节选
'zh-cn': {
  term: { entity: { customer: '门店' } },
  field: { base: { buyerCustomer: '门店' }, enterpriseCustomer: { externalId: '门店编码' } },
  systemMenu: { eXenterprise_customers_manage: '门店管理' }
},
en: {
  term: { entity: { customer: 'Store' } },
  field: { base: { buyerCustomer: 'Store' }, enterpriseCustomer: { externalId: 'Store Code' } },
  systemMenu: { eXenterprise_customers_manage: 'Store Management' }
}
```

## 3. 硬性约束（`i18n:tenantcheck` 门禁）

| # | 规则 | 违反示例 |
|---|---|---|
| 1 | 租户包只能覆写词表中 `overridable: true` 的 `term.*` 键 | 覆写 `term.action.save`（不可覆写） |
| 2 | 覆写键必须存在于 base（防孤儿键） | 覆写不存在的 `field.order.foo` |
| 3 | `en` 段必须是英文 | `en: { term: { entity: { customer: '门店' } } }` |
| 4 | 租户显示词不得出现在 `tenant-packs/` 之外（mini-crm `--strict` 全量扫 `src`） | 源码写「门店」 |
| 5 | 不覆写 `msg.*` 模板结构，只覆写词与整句值 | 租户包改 `msg.success` 占位符 |
| 6 | 每租户术语表 ≤ 20 词，平台侧可审阅 | 几十个整句覆写 |

## 4. 新增租户 / 开放新词覆写

1. 复制 `tenant-packs/T000004.*` 为 `<租户编码>.*`（编码大写，与登录态一致），只改显示词。
2. 需要开放新的原子词：admin 在 `term/table.js` 给该词加 `{ overridable: true }`；mini-crm 在 `scripts/i18n/dict.mjs` 的 `TERM_SPEC` 标记后重新 `gen-locales`。
3. 跑 `i18n:tenantcheck`（mini-crm 加 `--strict`）→ 登录该租户账号，中英各看一遍字段 / 菜单 / 提示。

## 5. 演进方向（待决）

租户包从代码内置文件 → 后端下发的租户术语配置（管理端可维护），前端启动拉取合并。涉及后端表与缓存策略，当前不在阻塞路径。