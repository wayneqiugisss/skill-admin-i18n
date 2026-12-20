# 门禁、Review 清单与故障排查

> 配合 `SKILL.md` §6 使用。所有门禁**全部为 0 问题且 build 通过**才算完成；任何一项不过，不得提交。

## 1. 三端门禁清单

### admin（在 `admin/` 下执行）

| 命令 | 查什么 | 不过时看哪里 |
|---|---|---|
| `npm run i18n:scan` | 源码（模板 / script / 配置）里的中文字面量；注释、`// i18n-exempt` 行、`i18n-exempt-file` 文件除外 | 输出按「文件:行号」列出 → 逐条抽键，或确认是契约值后行尾加 `// i18n-exempt` |
| `npm run i18n:keycheck` | 同一句中文多个键、语言包里的死键、`en` 缺键、ICU 占位符不一致 | 删重复键改引用已有键；补 `en`；统一占位符名 |
| `npm run i18n:refcheck -- --strict` | 源码引用了不存在的键（会显示键名）、语言包里无人引用的键 | 补键或改引用；死键删除 |
| `npm run i18n:tenantcheck` | 租户显示词（门店）泄漏到默认包 / 源码；租户包 `en` 段含中文；覆写了非 `overridable` 原子词 | 把「门店」搬回 `tenant-packs/`；`en` 段改英文；改覆写 `overridable` 词或去掉覆写 |
| `npm run i18n:fieldcheck` | `en/field` 与 `zh-cn` 字段键是否同步 | 先 `npm run i18n:genfields` 再复查 |
| `npm run i18n:pseudo` | 伪语言跑一遍看布局（文案变长 40%） | 菜单 / 按钮溢出 → 缩短词或改布局 |
| `npm run build` | 模板结构错误、未定义方法 / 变量、循环依赖 | 看 build 报错定位到文件行号 |

### web（在 `web/` 下执行）

| 命令 | 查什么 | 不过时看哪里 |
|---|---|---|
| `npm run i18n:scan` | `.vue` / `.ts` 里的中文字面量 | 同 admin |
| `npm run i18n:keycheck` | 两个 JSON 键不平行、同文案异键、死键 | 以 `zh-CN` 为准补 `en`；删多余键 |
| `node <skill>/scripts/check-json-packs.mjs locales` | JSON 语言包健康度：平价 / 空值 / 占位符一致 / 保留字未转义 / 复数前导空白 / 同文案异键 | 按输出的 `file:key` 修 |
| `npx nuxt typecheck` | TS 类型错误 | 补类型或修签名 |
| `npm run build` | 模板结构、未定义 `t`、SSR 期取值 | 看 build 日志 |

### mini-crm（在 `mini-crm/` 下执行）

| 命令 | 查什么 | 不过时看哪里 |
|---|---|---|
| `npm run i18n:scan -- --strict` | 硬编码文案 | 先写字典再生成，不在源码里手写 |
| `npm run i18n:keycheck -- --strict` | 键注册表与语言包一致性 | 重新跑 `node scripts/i18n/gen-locales.mjs` |
| `npm run i18n:tenantcheck -- --strict` | 租户词泄漏 / 租户包 `en` 段 | 同 admin |
| `npm run typecheck` | `vue-tsc` 类型检查 | 修类型 |
| `npm run build:h5` | uni-app 编译 | 看编译日志 |

### 通用：语言包文件语法门禁（批量改动后必跑）

批量替换最容易制造「半截文件」——Vite HMR 读到半个对象就报 `Unexpected token ':' / '.'`。每改完一批语言包，先做语法检查再继续：

```powershell
# admin / web：所有 .js 语言包（Node ≥ 22 可直接识别 ESM 语法）
Get-ChildItem admin/src/locales -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { Write-Host "SYNTAX FAIL: $($_.FullName)" } }
Get-ChildItem web/locales -Recurse -Filter *.json | ForEach-Object { node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" $_.FullName; if ($LASTEXITCODE) { Write-Host "JSON FAIL: $($_.FullName)" } }
# mini-crm：TS 语言包交给 vue-tsc（npm run typecheck）
```

## 2. 改完必过 Review 清单

**落点与复用**

- [ ] 每条新文案都按 `SKILL.md` §3 决策表定了层；`views` 里没有列名 / 字段名 / 通用成功失败提示
- [ ] 新增前 `rg -n "<中文或英文>" src/locales` 查过同文案；已有则复用，不建新键
- [ ] 页面专属键用了后缀白名单（Title / Label / Placeholder / Hint / Empty / Confirm / Success / Failed / Count / Unit）
- [ ] 用词收敛：新增 / 编辑 / 删除 / 查看 / 全部；提示以「请」开头；失败尾句「请稍后重试」

**源码写法**

- [ ] 模板文本节点一律 `{{ $t('k') }}`，没有裸 `$t('k')`
- [ ] 模板里没有 `this.$t`；props 默认值 / 模块作用域 / 普通回调用 `i18n.global.t`
- [ ] 动态文案数组（选项、列、面包屑）是 `computed` 或由函数在渲染期构建，切语言会刷新
- [ ] 字段与列名走 `field('entity','key')` / `resolveField`，没有手写中文；列定义外抽 `columns.js`
- [ ] 提示走 `msgSuccess / msgFailed` 或 `$t('msg.*', { ... })`，没有页面级「xx成功」键

**ICU 与保留字**

- [ ] 参数用具名 `{label}`，不用 `{0}`
- [ ] 文案里的 `@ { } |` 已转义（`{'@'}` `{'{'}` `{'}'}` `{'|'}`），或改写句式避开
- [ ] 复数消息用 `|` 分支且分支前允许空白；单复数键名成对
- [ ] 没有父子嵌套键（`a.b` 既是字符串又有 `a.b.c`）

**租户与英文**

- [ ] 源码与默认包只写源词「客户」；「门店」只在 `tenant-packs/<code>.*`
- [ ] `en` 包同步补齐；英文译法命中 `term/table` 的必须用词表译法
- [ ] `en` 段无中文

**页面验收**

- [ ] 中文页面看一遍：无键名、无溢出、无「undefined」
- [ ] 切到英文看一遍：切语言后页面文案即时刷新（不是旧快照）
- [ ] 侧栏 / 顶部菜单名不溢出（英文通常更长 30–50%）

## 3. 报错 → 原因 → 修法

| 报错 / 现象 | 原因 | 修法 |
|---|---|---|
| `ReferenceError: this$t is not defined` | 批量替换把 `this.$t(` 里的 `.` 吃掉，或模板里本该写 `$t(` 的地方被替换成 `this$t(` | 模板用 `{{ $t('k') }}`；script（Options API）用 `this.$t('k')`。全局搜 `this\$t` 清零 |
| `TypeError: Cannot read properties of undefined (reading '$t')` | props 默认值 / 模块作用域 / 解构后的普通函数里用了 `this.$t`，此时 `this` 是 `undefined` | 改 `import i18n from '@/locales'` + `i18n.global.t('k')`；或改成 `computed` / 方法在实例上调用 |
| `TypeError: _ctx.xxx is not a function` | 模板引用的方法在转换中被删掉 / 改名，或放到了 `setup` 之外 | 对照 git diff 找回该方法；或改引用到新名字；不要在模板里引用未 return 的 setup 变量 |
| `TypeError: Cannot read properties of undefined (reading 'ma')` / `(reading 'querySelectorAll')` | 上游渲染报错导致子组件 ref / 插槽上下文为空，是**次生错误** | 先修同页第一个报错；这类错误会随之消失 |
| `Uncaught SyntaxError: Unexpected token ':' (at msg.js)` / `Unexpected token '.' (at dict.js)` | 语言包对象被半截写入或替换破坏（缺逗号、键被换成表达式、对象里出现 `$t(...)`） | 语言包文件只允许「键: 字符串」；用 `node --check` 定位；从 git 恢复该文件后重做 |
| `The requested module '/src/locales/term/table.js' does not provide an export named 'buildTermMessages'` | 文件被半截写入时 HMR 读到了旧模块；或导出被误删 | 确认 `term/table.js` 末尾仍 `export function buildTermMessages`；硬刷新（Ctrl+Shift+R）重启 dev server |
| `ReferenceError: DEFAULT_HIDE_LOGIN_FORM_MESSAGE is not defined`（或任意 `XXX is not defined`） | 转换时删掉了「看似未使用」的常量，或把常量定义移到了引用之后 | 恢复常量；或改为 `i18n.global.t(...)` 并补语言包键 |
| 页面原样显示 `$t('xxx')` 字符串 | 模板文本节点没包 Mustache | 改成 `{{ $t('xxx') }}` |
| 页面显示键名 `views.xxx.title` | 该键在当前语言不存在；或文件没在 `views/index.js` / `db/index.js` 登记；或父子嵌套键取到对象 | 看控制台 `[i18n] 缺少文案：` 告警 → 补键 / 登记 / 拆键；跑 `i18n:keycheck` |
| 页面显示部分中文（例如「修改登录名」仍是中文） | 该行被扫描器排除（`i18n-exempt` 误标）、是动态拼接字符串、来自字典常量 / 路由 meta / 后端返回 | `npm run i18n:scan -- --only <路径>` 复扫；字典常量改 `get label()`；后端契约值走映射层 |
| 切换语言后部分文案不刷新 | 文案在模块加载 / data 初始化时取了快照 | 改 `computed`；数组在 `computed` 内重建；`useHead` 用函数形式 |
| 英文下菜单 / 按钮溢出 | 英文更长 | 菜单名用短词（`term.*` 优先）；必要时调整 `min-width`；不要靠截断文案解决 |
| 刷新后语言回退 | admin 读 `APP_LANG` 本地存储；web 读 Cookie `b2b_lang`；mini-crm 读 `APP_LANG` | 检查写入时机是否在装包成功之后 |
| `message-compiler` 警告或文案里出现 `@` `{` 渲染异常 | vue-i18n 保留字未转义 | 用 `{'@'}` 等转义，或改写句式 |

## 4. 「显示键名」的排查顺序

1. 打开控制台，看 `[i18n] 缺少文案：<path>` 告警（`resolveField` / `resolveView` 在开发期会打印完整回退链）。
2. 确认语言包文件已登记：`zh-cn/views/index.js`（页面）、`zh-cn/db/index.js`（实体）、`zh-cn/index.js`（顶层命名空间）。
3. 确认 `en` 包有同名键（`fallbackLocale` 是 `zh-cn`，英文缺键会显示中文，而不是键名）。
4. 确认没有父子嵌套：`rg -n "^\\s*<key>:" src/locales/zh-cn/**`，同一前缀不能既是叶子又是对象。
5. 确认没有同名键覆盖：对象字面量里后者静默覆盖前者，`rg` 同一文件重复键名。
6. 确认没有保留字未转义。
7. 确认不是 HMR 缓存：硬刷新或重启 dev server。

## 5. 批量改造的安全作业规则（多人 / 多 Agent 并行时必读）

- **单写者原则**：同一个语言包文件（尤其 `term/table.js`、`msg.js`、`views/index.js`、`db/index.js`）同一时间只允许一个写入者；多个 Agent 并行时按**目录**切分写集，公共文件由主 Agent 统一合并。
- **先备份再改**：`git stash` / 分支 / `tmp/` 备份三者其一；每批改动可独立回滚。
- **小批量闭环**：一次改一个域 → `node --check` → `i18n:scan` 本域 → 继续。**不要先把词表打磨到完美再转换**——先转换，查重 / 改键等遗留项记入 `tmp/pd-miss-*.tsv` 交给下一批。
- **整文件原子写**：先写临时文件再替换，避免 HMR 读到半截文件。
- **改完必 build**：scan / keycheck / typecheck 都查不出模板结构错误与未定义引用，只有 build 能。
- **每清完一个域就回报行数**，不要等全量复核后再汇报。