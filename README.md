# Skill Admin I18N — 非 i18n 页面的语言包化治理改造

## 技能概览

本技能解决的不是「翻译成英文」，而是**存量页面还写死中文**这件事：把模板里的中文字面量，按标准流水线迁到语言包，让同一份文案只有一处来源。

治理前的典型症状：

1. 中文散落在模板里，改一个字段名要翻三处（表格标签、搜索项、抽屉表单）；
2. 单个 `zh-cn.js` 越长越不敢动，没人知道某个键还有没有人在用；
3. 同一个词在不同页面写法不一致（「注册时间」vs「创建时间」vs「建档时间」）；
4. 每个页面各写一套「新增成功 / 更新成功」，措辞逐渐分叉。

治理后的目标态：**三层语言包（common / field / views）+ 三段式接线 + 列定义外抽 + 文案原子化**。

## 适用技术栈

| 维度 | 技术栈 |
|---|---|
| 前端框架 | Vue 3（选项式 API 为主） |
| i18n | vue-i18n 9（`legacy: false` + `globalInjection: true`） |
| 表格组件 | `scTable`（内部渲染 `el-table` 并透传默认插槽） |
| 字典 | `$DICT`（`utils/dict.js`，负责枚举值 → 显示名） |
| 构建工具 | Vite 7 |
| 语言包根目录 | `admin/src/locales/` |

## 使用场景

- **存量页面改造**：模板里还有中文，要逐页迁到语言包（本技能主线）
- **文案去重**：同一句中文在多个页面 / 多个文件重复定义，要收敛成单一来源
- **提示收敛**：各页面自造的成功 / 失败提示，统一到 `common.*`
- 新页面从零开始写时，直接按三层落点建文件
- 字段中文名统一（同一字段在不同页面叫法不一致）
- 新增数据实体，需要一套字段语言包
- Code Review 时判断某条文案该放哪一层
- 统计还有多少页面未接入（`npm run i18n:scan`）

## 目录结构

```
admin/src/locales/
├── index.js                    # 装配入口：遗留包 + 分层包合并，开发期检测顶层重名
├── helper.js                   # resolveField / resolveView（回退链 + 缺失告警）
├── lang/
│   ├── zh-cn.js                # 框架遗留命名空间（login / menuManagement / userCenter …）只减不增
│   └── en.js                   # 未维护，冻结
└── zh-cn/                      # 分层语言包（新代码只写这里）
    ├── index.js                # 组装 { common, field: { base, ...db }, views }
    ├── general.js              # 通用层：动作词 + 系统级提示 + 跨页格式串（命名空间 common）
    ├── field.base.js           # 跨实体通用字段（单一来源）
    ├── db/
    │   ├── index.js
    │   └── <entity>.js
    └── views/
        ├── index.js
        └── <route>.js
```

配套（不在语言包目录内）：

```
admin/scripts/i18n-scan.mjs     # 硬编码中文扫描（进度看板）
admin/src/views/**/columns.js   # 页面列定义，label 只存 field key
```

## 快速上手（改造一个存量页面）

```bash
# 0. 盘点：先看清这页还有多少中文，逐行过一遍
#    直接用 node 调（部分环境下 npm run -- --only= 不会透传参数，会误扫全量）
node scripts/i18n-scan.mjs --only=eXenterprise/customers/audit --detail

# 1. 定契约：路由 → 命名空间，$API → 实体名
#    /eXenterprise/customers/audit → views.eXenterprise.customers.audit
#    $API.system.customerCertApply.* → ENTITY = 'customerCertApply'
#    → rules/page-extraction-rule.md §0

# 2. 字段层：补 db/<entity>.js 缺键；同义字段用 import 引用，不抄中文
#    → rules/dedup-rule.md §3

# 3. 页面层：建/补 views/<route>.js（按组件分节，如 certDrawer.*）
#    → 在 views/index.js 按层级真实嵌套登记
#    → rules/layering-rule.md §4

# 4. 接线：script 三段式 + methods 首部 field()/page()，模板逐块替换
#    → demos/list-page.vue、demos/form-drawer.vue、rules/page-extraction-rule.md §4

# 5. 列定义外抽：同目录 columns.js，模板改 v-for
#    → demos/columns.js

# 6. 原子化：去重 / 上提 / 参数化 / 提示收敛
#    → rules/dedup-rule.md

# 7. 验收：扫描归零 + 编译通过 + 键集断言
node scripts/i18n-scan.mjs --only=eXenterprise/customers/audit
node scripts/_tmp_verify-keys.mjs      # 见 demos/verify-keys.mjs
# → rules/governance-rule.md §4–§6
```

## 红线摘要

- 模板里不写中文字面量，字段名只从 `field.*` 取
- 同一句中文只定义一次；第二处出现就引用
- 标准结果提示只来自 `common.*`，页面不许另写
- `views` 命名空间必须真实嵌套（不能是带点的字面 key）
- 一页面一文件；只被本页引用的抽屉归本页命名空间
- `common` 只放通用词，`field.base` 只在叫法完全一致时上提
- 校验文案放 computed，列定义必须外抽
- 枚举显示名走 `$DICT`，不进 i18n
- 迁移既有键先 dry-run 比对，零丢失才 apply
- 批量替换整块做，改完 grep + 看 diff，别逐行抠

完整要求见 `skill.md` 与各 rule。

## 单一事实来源

| 主题 | 唯一来源 |
|---|---|
| 技能定位、流水线、铁律、安全作业 | `skill.md` |
| 目标态契约：目录、命名、嵌套、回退链、装配 | `rules/layering-rule.md` |
| 单页改造作业步骤、接线、列外抽、结构事故防范 | `rules/page-extraction-rule.md` |
| 原子化：上提三档、同义引用、参数化、提示收敛 | `rules/dedup-rule.md` |
| 判定树、废弃、校验三件套、Review 清单、反模式、事故库 | `rules/governance-rule.md` |

## 当前落地进度

| 范围 | 状态 |
|---|---|
| 三层骨架、装配、helper、扫描脚本 | 已完成 |
| `common` 标准提示收敛（新增 / 更新 / 保存 / 删除 / 提交 / 排序 / 加载失败） | 已完成 |
| `/eXenterprise/user/manage` | 已完成 |
| `/eXenterprise/tags/manage`、`/eXenterprise/type/manage`、`/eXenterprise/level/manage` | 已完成 |
| `/eXenterprise/type/area`、`/eXenterprise/customers/industry` | 已完成 |
| `/eXenterprise/qualification/manage` | 已完成 |
| `/eXenterprise/customers/manage`（列表 + 保存 + 授权 + 详情） | 已完成 |
| `/eXenterprise/customers/audit`（列表 + 认证审核工作台） | 已完成 |
| 其余 eXenterprise / eXproduct / eXmarketing 页面 | 未接入 |
| `en` 全量翻译 | 待 zh-cn 完成后一次性进行 |

## 注意

本技能只覆盖**前端文案层**。字段与列宽、字典值、页面骨架布局分别由 `skill-admin-ux` 与 `$DICT` 负责，三者边界不要混。
