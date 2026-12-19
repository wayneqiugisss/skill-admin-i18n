#!/usr/bin/env node
/**
 * 键集断言 —— 把「改造后的中文都取得到 / 语言包里没有死键」变成一条命令
 *
 * 为什么需要它（i18n:scan 不够）：
 *   i18n:scan 只证明「源码里没有中文字面量了」；
 *   本脚本证明「每个 page() / field() / $t() 的键在语言包里真实存在」，
 *   并反向列出「定义了却没有任何地方引用的死键」。
 *   两个一起跑，才算一页改造验收通过。
 *
 * 覆盖三类取值：
 *   page('a.b')    → views.<namespace>.a.b
 *   field('x')     → field.<entity>.x，缺失时回落 field.base.x
 *   $t('common.x') → common.x（带插值的 $t('common.allOf', {...}) 同样识别）
 *
 * 用法：
 *   1) 复制到 admin/scripts/_tmp_verify-keys.mjs（脚本按 admin/ 为根目录拼路径）
 *   2) 改 CONFIG.targets：每项 = 一个 views 命名空间 + 用到它的目录 + 目录内出现的实体
 *   3) node scripts/_tmp_verify-keys.mjs
 *   4) 验完删除临时脚本（不留在仓库里）
 *
 * 退出码：0 = 无缺失键；1 = 有缺失键（死键只提示，不阻塞）。
 */
import fs from 'node:fs';
import path from 'node:path';

/* ── 1. 配置：只改这一段 ───────────────────────────────────────────────── */

const CONFIG = {
	// 语言包根目录（相对 admin/）
	localesRoot: 'src/locales/zh-cn',
	targets: [
		{ namespace: 'eXenterprise.tags.manage', entities: ['customerTag', 'customerTagGroup'], dirs: ['src/views/eXenterprise/tags/manage'] },
		{ namespace: 'eXenterprise.type.manage', entities: ['customerType'], dirs: ['src/views/eXenterprise/type/manage'] },
		{ namespace: 'eXenterprise.type.area', entities: ['enterpriseCustomer', 'customerArea'], dirs: ['src/views/eXenterprise/type/area'] },
		{ namespace: 'eXenterprise.level.manage', entities: ['customerLevel'], dirs: ['src/views/eXenterprise/level/manage'] },
		{ namespace: 'eXenterprise.customers.industry', entities: ['customerIndustry'], dirs: ['src/views/eXenterprise/customers/industry'] },
		{ namespace: 'eXenterprise.qualification.manage', entities: ['qualification'], dirs: ['src/views/eXenterprise/qualification/manage'] },
		// 同一目录下可能有两种实体（主档 + 认证单），field('x') 命中任一即可
		{ namespace: 'eXenterprise.customers.manage', entities: ['enterpriseCustomer', 'customerCertApply'], dirs: ['src/views/eXenterprise/customers/manage'] },
		{ namespace: 'eXenterprise.customers.audit', entities: ['customerCertApply'], dirs: ['src/views/eXenterprise/customers/audit'] }
	],
	// 动态拼接的键（page(`tabs.${x}`)）正则扫不到，手工列出完整路径，否则会被误报成死键
	manualViews: [
		'eXenterprise.customers.audit.tabs.pending',
		'eXenterprise.customers.audit.tabs.approved',
		'eXenterprise.customers.audit.tabs.rejected',
		'eXenterprise.customers.manage.areaDrawer.payment.MONTHLY',
		'eXenterprise.customers.manage.areaDrawer.payment.CREDIT',
		'eXenterprise.customers.manage.areaDrawer.payment.PREPAID',
		'eXenterprise.customers.manage.areaDrawer.payment.POINTS',
		'eXenterprise.customers.manage.areaDrawer.payment.ONLINE',
		'eXenterprise.customers.manage.areaDrawer.payment.OFFLINE',
		// save.vue 用 titles = { add, mod, view } 映射取键，正则扫不到
		'eXenterprise.qualification.manage.titleMod',
		'eXenterprise.qualification.manage.titleView'
	]
};

/* ── 2. 加载语言包：把 import + export default 就地求值，不依赖打包器 ──── */

const cache = new Map();

function loadLocale(file) {
	const abs = path.resolve(file);
	if (cache.has(abs)) return cache.get(abs);

	let src = fs.readFileSync(abs, 'utf8');
	// 语言包只有「默认导入 + 导出一个字面量」，内联依赖即可求值
	src = src.replace(/^import\s+(\w+)\s+from\s+['"](.+?)['"];?[ \t]*$/gm, (m, name, rel) => {
		const dep = JSON.stringify(loadLocale(path.resolve(path.dirname(abs), rel)));
		return `const ${name} = ${dep};`;
	});
	if (/^import\s/m.test(src)) {
		throw new Error(`${file}：包含本脚本不支持的 import 写法（只支持默认导入）`);
	}
	src = src.replace(/export\s+default\s+/, 'return ');

	const value = new Function(src)();
	cache.set(abs, value);
	return value;
}

const locales = CONFIG.localesRoot;
const messages = {
	common: loadLocale(`${locales}/general.js`),
	'field.base': loadLocale(`${locales}/field.base.js`),
	views: loadLocale(`${locales}/views/index.js`)
};
const db = loadLocale(`${locales}/db/index.js`);

const has = (root, keyPath) =>
	keyPath.split('.').reduce((o, k) => (o == null ? undefined : o[k]), root) !== undefined;

const hasField = (key, entities) =>
	entities.some(entity => has(db[entity], key)) || has(messages['field.base'], key);

/* ── 3. 收集源码 ──────────────────────────────────────────────────────── */

const walk = dir => {
	const abs = path.resolve(dir);
	if (!fs.existsSync(abs)) throw new Error(`目录不存在：${dir}`);
	return fs.readdirSync(abs, { withFileTypes: true }).flatMap(entry => {
		const full = path.join(abs, entry.name);
		if (entry.isDirectory()) return walk(full);
		return /\.(vue|js)$/.test(entry.name) ? [full] : [];
	});
};

/* ── 4. 正向：源码里的每个键都要存在 ──────────────────────────────────── */

const missing = [];
const referenced = new Set();
let checked = 0;

const report = (file, line, kind, key) => {
	missing.push(`  ${path.relative(process.cwd(), file)}:${line}  ${kind}('${key}')`);
};

for (const target of CONFIG.targets) {
	const files = target.dirs.flatMap(walk);
	const { namespace, entities } = target;

	for (const file of files) {
		const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
		lines.forEach((text, index) => {
			const line = index + 1;

			for (const m of text.matchAll(/\bpage\(\s*'([^']+)'/g)) {
				const key = m[1];
				referenced.add(`${namespace}.${key}`);
				checked += 1;
				if (!has(messages.views, `${namespace}.${key}`)) report(file, line, 'page', key);
			}

			for (const m of text.matchAll(/\bfield\(\s*'([^']+)'/g)) {
				const key = m[1];
				referenced.add(`field.${key}`);
				checked += 1;
				if (!hasField(key, entities)) report(file, line, 'field', key);
			}

			// $t('common.x') / $t('field.x') / $t('views.x')
			for (const m of text.matchAll(/\$t\(\s*'((?:common|field|views)\.[^']+)'/g)) {
				const key = m[1];
				referenced.add(key);
				checked += 1;
				const ok = key.startsWith('common.')
					? has(messages.common, key.slice('common.'.length))
					: key.startsWith('field.')
						? hasField(key.slice('field.'.length), entities)
						: has(messages.views, key.slice('views.'.length));
				if (!ok) report(file, line, '$t', key);
			}
		});
	}
}

// 手工登记的动态键：存在性也要断言
for (const full of CONFIG.manualViews) {
	checked += 1;
	referenced.add(full);
	if (!has(messages.views, full)) missing.push(`  (manualViews)  views.${full}`);
}

/* ── 5. 反向：语言包里「定义了没人用」的键 ────────────────────────────── */

const flatKeys = (obj, prefix = '') =>
	Object.entries(obj || {}).flatMap(([k, v]) => {
		const keyPath = prefix ? `${prefix}.${k}` : k;
		return v !== null && typeof v === 'object' ? flatKeys(v, keyPath) : [keyPath];
	});

const dead = [];
for (const target of CONFIG.targets) {
	const subtree = target.namespace.split('.').reduce((o, k) => (o == null ? undefined : o[k]), messages.views);
	for (const keyPath of flatKeys(subtree)) {
		// page() 引用只记了相对路径，这里按 relative 判断
		if (!referenced.has(`${target.namespace}.${keyPath}`)) dead.push(`${target.namespace}.${keyPath}`);
	}
}

/* ── 6. 输出 ──────────────────────────────────────────────────────────── */

console.log(`[verify-keys] 检查 ${checked} 个键引用，覆盖 ${CONFIG.targets.length} 个命名空间`);

if (missing.length) {
	console.error('\n✗ 缺失键（语言包里不存在，运行时会原样输出 key）：');
	console.error(missing.join('\n'));
} else {
	console.log('✓ 全部键均已定义');
}

if (dead.length) {
	console.warn('\n⚠ 未被引用的键（确认后可删；枚举组用模板串取的会误报，人工过一眼）：');
	console.warn(dead.map(k => `  ${k}`).join('\n'));
} else {
	console.log('✓ 无冗余键');
}

process.exit(missing.length ? 1 : 0);
