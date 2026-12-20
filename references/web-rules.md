# web 门户多语言规范（Nuxt 3 + vue-i18n 9，JSON 语言包）

> 与 admin 共用：存放决策表、`field.*` 回退链、ICU 占位 / 转义 / 复数、用词收敛、租户包规则。本文只写 web 特有部分。

## 1. 架构

```
web/
├── libs/i18n/index.ts          # 机制层：注册 / 懒加载、i18n 实例、translate / hasKey；不 import Nuxt 运行时（可单测）
├── libs/i18n/tenantPack.ts     # 租户稀疏覆写 applyTenantOverlay（locales/tenant-packs/<code>.json）
├── composables/useLocale.ts    # Cookie 持久化、后台默认语言兜底、setup 级响应式 API（useLocale / translateText / getLocaleCode）
├── composables/useSiteConfig.ts# 响应式站点身份（品牌文案随语言实时重渲染）
├── plugins/4.locale.ts         # 装配：initLocale → vueApp.use(i18n) → 注入品牌文案解析器 → applyTenantOverlay
├── config/site.ts              # 站点身份：BrandTextResolver 注入点（本文件不 import i18n）
├── components/dev/DevLocaleSwitcher.vue
└── locales/
    ├── zh-CN/<ns>.json        # 源语言，eager 进主包（fallbackLocale 必须随时可用）
    ├── en/<ns>.json           # 派生语言，懒加载独立 chunk
    └── tenant-packs/<code>.json
```

**文件名即顶层命名空间**：`locales/en/auth.json` 的 `login.title` 完整路径是 `auth.login.title`；JSON 内不要再套一层与文件名同名的外壳（会变成 `checkout.checkout.*` 整包退化，keycheck 会报）。

新增语言 = `SUPPORTED_LOCALES` 加一条 + 建 `locales/<code>/` 同名 JSON；`import.meta.glob` 构建期自动扫描，不改其它代码。懒加载 glob 必须显式排除 `zh-CN` 目录，否则 Vite 告警且拆不出 chunk。

现有命名空间：`account activity aftersale agent auth bill brand cart certification checkout common content decoration error field finance format haixin inquiry legal order pointmall product profile qr quantity quickCart sample shop site trade ui`；按需新增 `skin`（皮肤专属）。

## 2. 语言解析优先级

```
1. Cookie b2b_lang（用户显式选过，1 年，sameSite=lax）
2. 后台 seoLang「网站 SEO 配置 → 默认语言」（仅用户没选过时生效，且不写 Cookie）
3. config/site.ts DEFAULT_SITE_LANG
4. SOURCE_LOCALE 'zh-CN'
```

不做浏览器语言自动探测（租户自营门户，运营已配默认语言）。`normalizeLocaleCode` 容错 `en-US / en_us / EN → en`，命中不了返回空串继续回退，不硬塞错误语言。

插件顺序：`4.locale.ts` **必须晚于** `3.site-seo.client.ts`（首屏一次落对语言，避免先中文闪英文）；不加 `.client` 后缀（dev SSR 也要装 i18n）。

## 3. 消费方式

| 场景 | 写法 |
|---|---|---|
| `<script setup>` / 模板（首选） | `const { t } = useLocale()`；模板 `{{ t('auth.login.title') }}` | 显式依赖 `locale.value`，切语言自动重渲染 |
| 非 setup（工具函数 / 事件回调 / composable 闭包） | `translateText('k', params)` from `~/composables/useLocale` 或 `translate('k')` from `~/libs/i18n` | 调用瞬间快照，缺键回退键名，**不抛异常** |
| config 层（被 nuxt.config 导入） | 只能用注入式解析器 `resolveBrandText(key, fallback)`；组件内用 `useSiteConfig()` | 不 import i18n（`import.meta.glob` 在构建配置上下文不转换） |
| 动态文案数组 / 对象 | `const tabs = computed(() => [{ label: t('…') }])` | 普通 setup 常量只求值一次，切语言不更新 |
| `useHead` | `useHead(() => ({ title: t('…') }))` | 函数形式 |
| 字段 | `const { field } = useLocale(); field('order', 'mobile')` | `field.order.mobile` → `field.base.mobile` → key |

品牌文案优先级：租户下发值 > 当前语言语言包 > `SITE_CONFIG` 中文字面量。

## 4. 十二条硬性规则

| # | 规则 | 反例 → 正例 |
|---|---|---|
| 1 | 语言包只放字符串 | `stats: [{...}]` 整个搬进 JSON → 结构留 `config/site.ts`，只抽 `unitKey` / `labelKey` |
| 2 | 不拼接句子 | `t('a') + brand + t('b')` → `t('auth.login.titleWithBrand', { brand })` |
| 3 | 数字不写死 | `"请输入 6 位验证码"` → `"请输入 {length} 位验证码"` |
| 4 | 数字常量单点定义 | 组件字面量 `6` → `SMS_CODE_LENGTH` 导出，文案与校验共用 |
| 5 | 保留字符必须转义 | `手机号@企业编码` → `手机号{'@'}企业编码` |
| 6 | 动态文案必须 `computed` | 见 §3 |
| 7 | `useHead` 用函数形式 | 见 §3 |
| 8 | 不翻译租户录入内容 | 后台商品名 / 公告 / stats 原样展示 |
| 9 | `translate()` 不抛异常 | 缺键回退键名，i18n 不能成为业务故障点 |
| 10 | 中英键数必须平价 | 加键两个 JSON 同步；`i18n:scan` / `i18n:keycheck` 校验 |
| 11 | 皮肤专属文案不进共享包 | `skin.<skinKey>.*`，删皮肤时整段删 |
| 12 | 分隔符约定随文案走 | 皮肤靠 `·` 拆主标题 / 高亮 → 译文必须保留同一分隔符 |

键结构 `<ns>.<domain>.<sub>.<key>`，全 camelCase，深度 ≤ 4，后缀约定 `*Placeholder / *Hint / *Title / *Label / *Failed / *Empty`，名词用名词、动作用动词。

## 5. 三条运行期硬约束（静态检查查不出）

1. **复数消息的前导分隔符会被吞**：`" · {count} shop | · {count} shops"` 在 `count>1` 时丢失 `·`。分隔符移到模板，语言包只放可译文案；`i18n:keycheck` 对 branch0 带前导空白的复数直接报错。
2. **枚举值同时是接口契约时必须值 / 展示分离**：常量保留中文值 `// i18n-exempt`，`invoiceTypeKeyOf(value)` 映到展示键，未知值回退原值；比对 / 提交永不翻译。后端错误消息的字面比对（`msg.includes('…')`、正则）同理豁免。
3. **金额口径：数字格式与货币符号分开**：`money()` 只管数字跟随 locale；`price()` 取 `t('format.currencySymbol')`（en 为 `CN¥`，不是 `$`）；负号由 `minus()` 置于符号前。

## 6. 改造流程（半自动，不做全自动 codemod）

1. `npm run i18n:scan -- --detail --only=<path>` 列出待改点。
2. 人工定键名（自动生成会大面积重复 / 语义错位），先补 `locales/zh-CN/<ns>.json`，再同步 `locales/en/<ns>.json`。
3. 替换源码为 `t(...)`；动态文案包 `computed`；数字改占位 + 常量。
4. `npm run i18n:scan`（该文件归零）→ `npm run i18n:keycheck` → `npx nuxt typecheck` → **`npm run build`**。
5. dev 右侧语言胶囊中英各过一遍。

**build 不可省略**：`scan` 只看中文残留，`keycheck` 只验键存在，`vue-tsc` 对模板内未定义标识符不报——「模板写了 `t('product.*')` 但 setup 没 `const { t } = useLocale()`」「HTML 注释被插进属性列表中间」只有 build 能抓到。批量改造建议先用 `@vue/compiler-sfc` 对改动文件做 `parse + compileScript + compileTemplate` 快速前置门。

## 7. 验收

`npm run i18n:scan` 0 · `npm run i18n:keycheck` 0 · `npx nuxt typecheck` 通过（先用已知错误反向验证这道门有效）· `npm run build` 退出码 0 · 运行期探针核心路由 × 两语言：0 键名退化、0 占位符残留、en 0 中文。