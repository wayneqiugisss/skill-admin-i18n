# 治理、校验与红线（governance-rule）

> 本文件管三件事：**新增一条文案时怎么定层**、**改完怎么证明改对了**、**哪些做法一律拦下**。
> 分层细节见 `layering-rule.md`，去重细节见 `dedup-rule.md`，逐页作业步骤见 `page-extraction-rule.md`。

## §1 一条中文该放哪：先走判定树

```
这句中文「已经存在吗」？
├─ 已有同义 -> E 类：引用或参数化，不许再写一份           （→ dedup-rule §2 §3）
│            常见三种：同实体字段 import、同文件顶层上提、common 上提
└─ 没有 -> 它是「字段的中文名」吗？
    ├─ 是 -> 该字段属于某张表吗？
    │        ├─ 是 -> field.<entity>.<key>；≥3 实体且叫法完全一致 -> field.base
    │        └─ 否（页面自造、不对应后端字段）-> views.<route>.<key>
    └─ 否 -> 现成通用词吗？（成功/失败/取消/至/启用…）
             ├─ 是 -> common.<key>
             └─ 否 -> ≥2 个页面会用且不含实体专有名词？
                      ├─ 是 -> common.<key>（新键，需在改造说明里登记理由）
                      └─ 否 -> views.<route>.<key>
```

补充判定：

- 会随**数据值**变化的中文（状态、类型、级别）不是文案，是字典 → `$DICT`。`$DICT` 答「值 → 显示名」，i18n 答「字段名 / 页面说法 → 中文」。
- 含实体专有名词的句子（「共 {total} 个注册用户」）永远不进 `common`。
- 单位、格式符、分隔符（`%`、`至`、`YYYY-MM-DD`）归 `common` 或组件 locale，不新建散键。
- 判定不了就**留在页面层**——上提是一次性成本，撤回的成本更高。

## §2 上提必须「同一次改动内完成」

新层加键 + 旧层删键 + 调用点切换，三步在同一批改动里落地。分三次改会留下「两个来源同时存在」的漂移窗口，而漂移期恰好是最容易继续在新旧两边各写一份的时候。

| 目标层 | 允许上提的条件 | 反例 |
|---|---|---|
| `field.base` | ≥3 个实体 **且** 各实体中文叫法**完全一致** | 「客户名称」vs「角色名称」→ 各写各的 |
| `common` | ≥2 个页面使用 **且** 不是实体专有句子 | 「共 12 个注册用户」→ 留 views |
| 同文件顶层 | 同路由 ≥2 个组件共用 | 只在本页其中一个卡片里出现 → 留子节点 |

上提后**立刻删旧键**。留着「先兼容一版」的键，下一次改中文时必然只改一处，另一处就成历史包袱。

## §3 废弃与删除

删一个键之前必须证明它没人用：

```bash
# 1) 静态引用：键名通常能直接搜到
rg "page\('rowAction\.certify'\)|field\('custName'\)|\$t\('common\.confirmDelete'\)" admin/src

# 2) 动态拼接：搜前缀，人工确认（模板串扫不到，是死键误报的主要来源）
rg "page\(\`|field\(\`|\$t\(\`" admin/src/views/<模块>
```

规则：

1. **先标注，后删除**。跨迭代的键先加注释 `// @deprecated 2026-11 由 field.base.createTime 取代`，下一个迭代再删。
2. 删除只能整键删，不保留空对象（`{}` 残留会让 `te()` 行为异常）。
3. 迁移既有 `common` 键（整段搬到新文件）必须走 codemod：

```
Step 1  脚本 dry-run：打印迁移键数、目标键数、丢失键、新增键、重复键
Step 2  断言「丢失 = 0」「内部重复 = 0」
Step 3  --apply 执行，保留原文件 EOL 与 BOM
Step 4  重新读取文件，比对键集，输出 PASS / FAIL
```

禁止手工把 80 多个键重新打一遍——静默漏键是这类重构最常见的返工原因。

## §4 校验三件套

### §4.1 为什么不能用 `npm run build`

`admin` 的 `npm run build` 在**本次改造之前**就不通过：

```
Rollup failed to resolve import "bpmn-js/lib/Modeler" from "src/views/setting/workflow/designer.vue"
```

`node_modules/bpmn-js/lib/Modeler.js` 缺失，属既有依赖缺陷。失败发生在**导入解析阶段**，与语言包无关，因此：

- 不要用 build 通过与否判断本次改造是否正确；
- 不要为了让 build 通过去改 `designer.vue` 或装依赖（超出本规范范围，另开任务）。

### §4.2 三件套

| # | 手段 | 回答什么问题 | 命令 |
|---|---|---|---|
| 1 | `i18n:scan` | 源码里还有中文吗 | `npm run i18n:scan -- --only=<模块> --detail` |
| 2 | `@vue/compiler-sfc` 编译 | 模板结构被我改坏了吗 | 见下方骨架 |
| 3 | 键集断言 | 每个 `page/field/$t` 的键都存在吗？有没有死键 | `demos/verify-keys.mjs` |

三者缺一不可：1 只管「中文没了」，2 只管「结构没坏」，**只有 3 能证明「中文取得到」**。改造最容易出的错是键名拼错或漏建——1 和 2 都发现不了。

编译校验骨架：

```js
import { parse, compileScript, compileTemplate } from 'vue/compiler-sfc';

const { descriptor, errors } = parse(source, { filename: file });
if (errors.length) throw new Error(errors[0].message);
compileScript(descriptor, { id: 'i18n-check' });
const tpl = compileTemplate({ source: descriptor.template.content, filename: file, id: 'i18n-check' });
if (tpl.errors.length) throw new Error(tpl.errors[0].message || tpl.errors[0]);
```

键集断言：直接用 `demos/verify-keys.mjs`，改 `CONFIG.targets` 即可（它用 `new Function` 就地求值语言包，不依赖打包器）：

```bash
cp ../.qoder/skills/skill-admin-i18n/demos/verify-keys.mjs scripts/_tmp_verify-keys.mjs
# 改 CONFIG.targets -> namespace / entities / dirs
node scripts/_tmp_verify-keys.mjs     # 退出码 0 才算过
rm scripts/_tmp_verify-keys.mjs
```

判读输出：

- `✗ 缺失键` → 必须修，页面会原样渲染 key。
- `⚠ 未被引用的键` → 逐条看：`payment.MONTHLY` 这类枚举是被模板串取的，属误报；`detailDrawer.points.remark` 这种是真冗余（列标签已改用 `field('remark')`），删掉。

要点：

- **不要**为了校验起 Vite dev server。依赖预扫描在 `server.close()` 阶段会异步抛 `Failed to scan for dependencies ... Request is outdated`，把退出码污染成 1，`process.exit(0)` 也挡不住。
- 断言只针对**本次新增/改动的键**，不要断言历史键（`common.updateTime` 从来不存在，只在 `field.base`）。
- 临时脚本放 `scripts/_tmp_*.mjs`，验完立即删，不留在仓库里。

## §5 扫描脚本 `npm run i18n:scan`

```bash
node scripts/i18n-scan.mjs                              # 全量：按目录汇总命中文件数
node scripts/i18n-scan.mjs --only=eXenterprise          # 只看某模块
node scripts/i18n-scan.mjs --only=eXenterprise --detail # 逐行列出
node scripts/i18n-scan.mjs --only=customers/audit       # 单页核对（目标应为 0）
```

⚠️ 优先用上面 `node` 写法。`npm run i18n:scan -- --only=x` 在部分环境下参数不会透传，
得到的是**全量结果**（末尾说明里没有「过滤 x」就是没生效）；`--only` 是**子串匹配**，
`tags/manage` 会同时命中 `eXproduct/tags/manage` 与 `eXenterprise/tags/manage`，单页核对时写全 `eXenterprise/...`。

用途与边界：

- 用途：**进度看板**与**改完自检**，判断「这页还剩多少中文」。
- 只识别 `zh-cn` 汉字，不识别英文文案、不识别 `{{ }}` 插值后的结果。
- 已剥离 `/* */`、`//`、`<!-- -->` 注释（`http://` 不会误判）；**注释里的中文不算命中**，不要为了消数去删注释。
- **不覆盖 `.js` 里的中文常量**（`columns.js` 的 label、`data()` 里的 `titleMap`）——这些靠 §6 清单人工兜住。
- 单页 `--detail` 输出为 0 才算这一页的「搬运」完成，之后再跑 §4.2 的 2、3 两项。
- `--only` 只过滤路径子串，不区分模块：核对 `eXenterprise/tags/manage` 时不要写成 `tags/manage`。

## §6 Code Review 清单

逐条打勾，任一条不过即打回：

```
□ 模板无中文字面量（label / placeholder / title / 按钮 / 提示 / 空态）
□ 字段名只来自 field.*，页面文件里没有重复定义同一中文
□ 没有「同一句话在 views 与 common 各存一份」（标准提示一律 common.*）
□ 没有「同义字段在 db A 与 db B 各抄一份」（应 import 引用）
□ views 命名空间在 views/index.js 里逐层嵌套，不是带点的字面 key
□ 新建文件已在 db/index.js 或 views/index.js 登记
□ 页面 methods 有且仅有 field() / page() 两个取值方法，命名未被改写
□ 带插值的文案用命名插值 {total}，不是字符串拼接
□ rules 在 computed 中，不在 data() 中
□ 列定义已外抽到 columns.js，label 只存 field key（columns.js 内无中文）
□ v-for 列的默认插槽始终提供，条件分支在插槽内部
□ 提示语保持「后端 message 优先，页面文案兜底」
□ 枚举显示名仍走 $DICT，没有搬进语言包
□ 只被本页引用的抽屉归本页命名空间
□ lang/zh-cn.js 没有新增键，lang/en.js 未改动
□ i18n:scan 对目标页返回 0
□ compiler-sfc 编译通过（§4.2-2）
□ verify-keys 无缺失键（§4.2-3）；死键已逐条判定
□ diff 只含本页相关文件，且无整文件 EOL 重写
```

## §7 反模式（见到即拦）

| 反模式 | 为什么不行 |
|---|---|
| 在模板里写 `{{ $t('field.enterpriseUser.custName') }}` | 绕开回退链与缺失告警，字段缺失时无法降级到 `field.base` |
| 把整页文案塞进 `common` | 通用层变成第二个垃圾桶，跨页复用判定失效 |
| 每个页面各写一份 `saveSuccess: '保存成功'` | 措辞从此分叉，改一处不同步（本技能明令收敛） |
| 为每个实体抄一份 `createTime: '创建时间'` | 改词要改 N 处，出现「创建时间 / 建档时间」不一致 |
| 跨命名空间硬取别页的键 `page('customers.manage.xxx')` | 两个页面从此耦合，A 改 B 挂；要复用就上提 `common` |
| 把 `columns.js` 做成 `label: '单位名称'` | 中文仍在 JS 里，抽离等于没做 |
| `data()` 里预先算好 `titleMap: { add: this.page(...) }` | 语言切换后不刷新 |
| 用 `views['eXenterprise.user.manage']` 这种字面 key | vue-i18n 按 `.` 拆路径，永远解析不到 |
| 为「看起来像通用词」的页面文案上提 | 上提是一次性成本，撤回更高；不确定就留页面层 |
| 把字典值搬进 i18n | 两套数据源对不上，新增枚举时必漏 |
| 改造完只看 scan 归零就收工 | 键名拼错 / 漏建时页面照样渲染 key，scan 与编译都发现不了 |

## §8 事故库（真实踩过，逐条抄进肌肉记忆）

> 这些不是假想风险，都是本仓库改造过程中真实发生过的。写代码前扫一眼，比事后排查便宜得多。

### §8.1 批量替换吃掉自闭合 `/>`

**现象**：`<sc-date-picker>` 少一个 `/>`，模板编译报错或整块渲染缺失。
**原因**：`original_text` 写「整段 + `/>`」，`new_text` 漏了 `/>`。
**对策**：自闭合标签的替换，`original_text` 与 `new_text` 都**以 `/>` 结尾**；替换后必看 diff 的末行。

### §8.2 替换 `original_text` 与 `new_text` 写成同一段

**现象**：工具返回 success，diff 里什么都没有，误以为已改。
**原因**：中文段与键段逐字相同（如 `placeholder="请选择经营范围"` 两次都写成原文）。
**对策**：每批替换后**必须看 diff**；只返回 success 不看 diff，等于没验。发现问题就单独补一次，别在同一批里反复试。

### §8.3 丢 `<template #default>` 或 `<el-tag>` 开标签

**现象**：整列数据变空白，行高异常，但没有任何报错。
**原因**：替换时把插槽开标签当成上一段的一部分删掉了。
**对策**：分块替换时，**块边界落在 `</el-table-column>` 之后**，不要把 `<template #default>` 划进上一块。

### §8.4 错字进语言包

**现象**：`postpone: '逆期'`（应为「逾期」）、`creditsOff`（应为 `creditOff`）。
**原因**：手打长句时形近字与复数手误。
**对策**：键名与中文逐字核对；改完用 grep 反查可疑词（`rg "逆期|credits"`）。

### §8.5 单行改动却整文件 diff

**现象**：只改一行，diff 显示整个文件被重写。
**原因**：读写时换行符（LF/CRLF）或 BOM 被改写。
**对策**：用编辑器级替换而非脚本重写；若走脚本，显式保留原 EOL 与 BOM，并在写回后比一次字节数。

### §8.6 只看 scan 归零就收工

**现象**：中文确实归零了，但页面显示 `certDrawer.submitSummary` 这样的原文 key。
**原因**：键名拼错 / 语言包漏建 / 命名空间未登记，三者 scan 都发现不了。
**对策**：scan 归零后必须继续跑编译与键集断言（§4.2-2、§4.2-3）。
