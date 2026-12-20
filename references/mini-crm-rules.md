# mini-crm 多语言规范（uni-app + Vue 3 + TS，字典驱动生成）

> 分层与键规则与 admin 同口径（common / field / msg / format / views / term），差别是**语言包是生成物**：写字典，不手改语言包。

## 1. 目录

```
mini-crm/
├─ scripts/i18n/
│  ├─ dict/{zh,en,meta}.txt      持久字典：zh 源文案（一律「客户」）/ en 同行英文 / meta 同行「<复用文件数> <标记>」，三文件行对齐
│  ├─ keys.json                   键注册表（zh → key），键一经分配不再变动
│  ├─ dict.mjs                    字典读取 + 键分配规则 + TERM_SPEC（原子词 / overridable 标记）
│  ├─ gen-locales.mjs             字典 → zh-cn / en / term/table.ts / src/locale/*.json，回写 keys.json
│  ├─ transform.mjs               源码硬编码 → t()（dry-run / --print / --write）
│  └─ scan.mjs / tokenize.mjs / fnscope.mjs
├─ scripts/i18n-scan.mjs / i18n-keycheck.mjs / i18n-tenant-check.mjs   三条门禁，--strict 非零即失败
├─ src/locales/
│  ├─ index.ts                    createI18n 入口：t / te / setLocale / switchLocale / localeHeaders / syncPageTitle
│  ├─ helper.ts                   resolveField(entity, key) / resolveView(ns, key, params) / msgSuccess / msgFailed（setup 风格，无需 vm）
│  ├─ term.ts                     术语派生（collectOverrides → buildReplacements → localizeTree）
│  ├─ tenantPack.ts               租户包运行时（稀疏覆写 + 派生替换，租户变化自动重装）
│  ├─ term/table.ts               原子词表（生成物，勿手改）
│  ├─ zh-cn/{common,field,msg,format,views,index}.ts   源语言基线（只读，一律「客户」）
│  ├─ en/{common,field,msg,format,views,index}.ts      镜像译文
│  └─ tenant-packs/T000004.ts     租户语言包（文件存在即生效）
├─ src/locale/{zh-Hans,en}.json  pages.json 标题占位用的扁平键
├─ src/dev/locale-switcher.vue   dev 浮动语言切换器（仅 import.meta.env.DEV）
└─ src/pages.json / manifest.json %views.<ns>.title% 占位；manifest locale: auto
```

## 2. 键分配规则（`dict.mjs`）

页面标题 → 原子词表 → 字段表 → 显式覆盖 → 自动规则：**多文件复用**：带参数或长度 ≥ 8 走 `msg.*`，否则 `common.*`；**单文件**走 `views.<ns>.<slug>`。页面标题固定 `views.<ns>.title`。

| 层 | 示例 |
|---|---|
| `term.<cat>.<leaf>` | `term.entity.customer`（唯一 `overridable`）、`term.action.submit` |
| `field.<ns>.<leaf>` | `field.base.buyerCustomer` |
| `msg.*` | `msg.required`、`msg.networkRetry` |
| `views.<ns>.<slug>` | `views.login.index.title`、`views.workbench.index.title` |
| `format.*` | `format.total` |

## 3. 源码用法

```vue
<crm-navbar :title="$t('views.workbench.index.title')" />
<input :placeholder="$t('common.pleaseInput')" />
<text>{{ $t('format.total', [count, unit]) }}</text>
```

```ts
// script setup / ts 模块：统一从 '@/locales' 导入 t，不要裸用 $t（无 this 上下文）
import { t, te } from '@/locales'
import { resolveField, resolveView, msgSuccess, msgFailed } from '@/locales/helper'
const label = computed(() => t('term.entity.customer'))
const hint = t('msg.required', { label: resolveField('order', 'tradeCode') })
```

接线点：`main.ts` `app.use(i18n)` + `registerTenantLocaleGuard()`，`onShow` 时 `ensureTenantLocale()` + `syncPageTitle()`；`libs/request.ts` 请求头展开 `localeHeaders()`，后端按当前语言返回错误文案。

## 4. 新增 / 修改文案标准流程

1. **写字典**：`scripts/i18n/dict/zh.txt` 追加中文（一律「客户」），`en.txt` 同一行英文，`meta.txt` 同一行 `<复用文件数> <标记>`。
2. **生成**：`node scripts/i18n/gen-locales.mjs` → 重新生成语言包并回写 `keys.json`（已登记键不变）。
3. **引用**：新代码直接 `$t('key')` / `t('key')`；存量硬编码 `node scripts/i18n/transform.mjs`（dry-run → `--print` → `--write`）。
4. **租户词**只写 `tenant-packs/<租户编码>.ts`。
5. **验证**：三条 `--strict` 门禁 + `typecheck`。

豁免：行尾 `// i18n-exempt` 或文件头 `i18n-exempt-file`（如语言自称「中文 / English」不进语言包）。

## 5. 语言切换

- 运行时入口「我的 → 语言」：按租户能力 `MULTI_LANGUAGE` 显隐（`useCapability().hasCapability`，fail-closed：未开通 / 未加载 / 请求失败一律不展示）；`LOCALE_LABELS` 各语言恒用自身名称。
- `setLocale(locale)`：落 `APP_LANG`（与 admin 同键）→ 更新 `i18n.global.locale` → `uni.setLocale` → `syncPageTitle()`。
- `switchLocale(locale)`：H5 整页重载；小程序 / App `reLaunch` 当前页并保留 query（菜单等 setup 期文案随之重建）。
- dev 浮动切换器仅 `import.meta.env.DEV` 渲染，不受能力开关限制；无 navbar 页面自行挂载并传 `:lift` 为底部固定栏让位。

## 6. 验收

```bash
npm run i18n:scan -- --strict          # 硬编码 0（豁免登记除外）
npm run i18n:keycheck -- --strict      # zh / en 键集一致、views 英文覆盖、pages.json 标题键三处齐全
npm run i18n:tenantcheck -- --strict   # 租户包键合法可覆写、en 段英文、「门店」只在租户包
npm run typecheck && npm run build:h5
```

浏览器验收：登录页切 English 后文案全部切换、胶囊标签变为 English；小程序 `reLaunch` 路径需实机验证。