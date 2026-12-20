#!/usr/bin/env node
/**
 * JSON 语言包通用校验 —— 适用于 locales/<code>/<ns>.json 结构（web 门户）
 *
 * 检查项：
 *   E 结构   JSON 解析失败 / 多套一层命名空间外壳 / 值不是字符串
 *   E 平价   源语言有而目标语言缺的键、目标语言多出的键、整个命名空间文件缺失
 *   E 空值   字符串 trim 后为空
 *   E 占位符 具名 {name} 集合与源语言不一致；{0} 位置参数（ warn，规范要求具名）
 *   E 保留字 未转义 @ { } （vue-i18n 会解析成 linked / 占位符）；复数 branch0 带前导空白
 *   W 同文案 源语言里同一句文案出现在多个键（词泛滥信号）
 *   W 中文   目标语言里出现中文（可能是漏翻或品牌名，需人工确认）
 *
 * 用法：node check-json-packs.mjs <localesDir> [--source=zh-CN] [--strict]
 *   <localesDir>  形如 web/locales，其下每个子目录是一种语言（tenant-packs 等非语言目录自动跳过）
 *   --source      源语言目录名，默认 zh-CN；平价与占位符都以它为基准
 *   --strict      把 W 也当作失败
 * 退出码：0 通过，1 有 E（或 --strict 下有 W），2 用法 / 目录错误
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const argv = process.argv.slice(2)
const dirArg = argv.find(a => !a.startsWith('--'))
const sourceArg = argv.find(a => a.startsWith('--source='))
const SOURCE = sourceArg ? sourceArg.slice('--source='.length) : 'zh-CN'
const STRICT = argv.includes('--strict')

if (!dirArg) {
	console.error('用法：node check-json-packs.mjs <localesDir> [--source=zh-CN] [--strict]')
	process.exit(2)
}
const ROOT = path.resolve(dirArg)
if (!statSync(ROOT, { throwIfNoEntry: false })?.isDirectory()) {
	console.error(`目录不存在：${ROOT}`)
	process.exit(2)
}

/** 语言目录 = ROOT 下一层子目录；tenant-packs / 点开头目录不是语言 */
const codes = readdirSync(ROOT, { withFileTypes: true })
	.filter(d => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'tenant-packs')
	.map(d => d.name)
	.sort()
if (!codes.includes(SOURCE)) {
	console.error(`源语言目录 ${SOURCE} 不存在于 ${ROOT}（现有：${codes.join(', ') || '无'}）`)
	process.exit(2)
}

const errors = []
const warnings = []
const err = (m) => errors.push(m)
const warn = (m) => warnings.push(m)

/** 把嵌套对象拍平成 { 'a.b.c': '文案' } */
function flatten(node, prefix, out) {
	for (const [k, v] of Object.entries(node)) {
		const key = prefix ? `${prefix}.${k}` : k
		if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out)
		else out[key] = v
	}
	return out
}

/** 读取一种语言：{ ns: { key: value } } */
function loadLocale(code) {
	const dir = path.join(ROOT, code)
	const result = {}
	for (const file of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
		const ns = path.basename(file, '.json')
		let json
		try {
			json = JSON.parse(readFileSync(path.join(dir, file), 'utf8'))
		} catch (e) {
			err(`${code}/${file} JSON 解析失败：${e.message}`)
			continue
		}
		if (!json || typeof json !== 'object' || Array.isArray(json)) {
			err(`${code}/${file} 顶层必须是对象`)
			continue
		}
		/* 文件名即命名空间，内部不能再包一层同名外壳（运行期会变成 ns.ns.*） */
		const top = Object.keys(json)
		if (top.length === 1 && top[0] === ns) {
			err(`${code}/${file} 多套了一层 "${ns}" 外壳，应直接以子键开头`)
			json = json[ns]
		}
		result[ns] = flatten(json, '', {})
	}
	return result
}

const packs = Object.fromEntries(codes.map(code => [code, loadLocale(code)]))
const source = packs[SOURCE]
const CJK = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/

/** 文案本身的质量检查（对每种语言都做） */
function checkMessage(code, ns, key, value) {
	const where = `${code}/${ns}.json  ${key}`
	if (value === null || value === undefined) {
		err(`${where}  值为 null（缺键请直接删键，不要留 null）`)
		return
	}
	if (typeof value !== 'string') {
		err(`${where}  值必须是字符串，当前为 ${Array.isArray(value) ? 'array' : typeof value}`)
		return
	}
	if (!value.trim()) {
		/* 源语言空文案一定是缺陷；目标语言可能刻意留空（如英文无单位词），降为提示 */
		if (code === SOURCE) err(`${where}  空文案`)
		else warn(`${where}  目标语言空文案（若为刻意留空如单位词，可忽略）`)
		return
	}
	/* 先剔除已转义的保留字 {literal}，再检查剩余内容 */
	const raw = value.replace(/\{'[@{}|]'\}/g, '')
	if (raw.includes('@')) {
		err(`${where}  未转义 @（会解析成 linked message），字面量请写 {'@'}`)
	}
	for (let i = 0; i < raw.length; i++) {
		const ch = raw[i]
		if (ch === '{' && !/[A-Za-z0-9_']/.test(raw[i + 1] ?? '')) {
			err(`${where}  未转义 {，字面量请写 {'{'}`)
			break
		}
		if (ch === '}' && !/[A-Za-z0-9_']/.test(raw[i - 1] ?? '')) {
			err(`${where}  未转义 }，字面量请写 {'}'}`)
			break
		}
	}
	/* 复数：`|` 分支；branch0 带前导空白会被 vue-i18n 保留、其余分支的前导空白被剥掉 */
	if (/(?<!')\|/.test(value)) {
		const branch0 = value.split(/(?<!')\|/)[0]
		if (/^\s/.test(branch0)) {
			err(`${where}  复数 branch0 带前导空白（渲染不对称），分隔符应移到调用处：${JSON.stringify(value)}`)
		}
	}
}

/** 占位符集合（具名 + 位置） */
function placeholders(value) {
	const named = new Set()
	const positional = new Set()
	for (const m of value.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*|[0-9]+)\}/g)) {
		if (/^[0-9]+$/.test(m[1])) positional.add(m[1])
		else named.add(m[1])
	}
	return { named, positional }
}

/* ─── 1. 逐语言：结构 / 空值 / 保留字 / 复数 / 位置参数 / 目标语言中文 ─── */
for (const code of codes) {
	for (const [ns, entries] of Object.entries(packs[code])) {
		for (const [key, value] of Object.entries(entries)) {
			checkMessage(code, ns, key, value)
			if (typeof value !== 'string') continue
			const { positional } = placeholders(value)
			if (positional.size) warn(`${code}/${ns}.json  ${key}  使用位置参数 ${[...positional].map(p => `{${p}}`).join(' ')}，规范要求具名 {name}`)
			if (code !== SOURCE && CJK.test(value)) {
				const sample = value.match(CJK)?.[0] ?? ''
				warn(`${code}/${ns}.json  ${key}  目标语言含中文「${sample}…」，请确认是否漏翻`)
			}
		}
	}
}

/* ─── 2. 平价 + 占位符：以源语言为基准 ─── */
for (const code of codes) {
	if (code === SOURCE) continue
	for (const [ns, srcEntries] of Object.entries(source)) {
		const dst = packs[code][ns]
		if (!dst) {
			err(`${code} 缺少命名空间文件 ${ns}.json（源语言 ${SOURCE} 有）`)
			continue
		}
		for (const key of Object.keys(srcEntries)) {
			if (!(key in dst)) {
				err(`${code}/${ns}.json  缺键  ${key}`)
				continue
			}
			const a = placeholders(String(srcEntries[key]))
			const b = placeholders(String(dst[key]))
			const missing = [...a.named].filter(p => !b.named.has(p))
			const extra = [...b.named].filter(p => !a.named.has(p))
			if (missing.length || extra.length) {
				err(`${code}/${ns}.json  ${key}  占位符不一致（源 {${[...a.named].join(',')}} ≠ 目标 {${[...b.named].join(',')}}）`)
			}
		}
		for (const key of Object.keys(dst)) {
			if (!(key in srcEntries)) err(`${code}/${ns}.json  多余键（源语言没有）  ${key}`)
		}
	}
	for (const ns of Object.keys(packs[code])) {
		if (!(ns in source)) err(`${code} 多出命名空间文件 ${ns}.json（源语言 ${SOURCE} 没有）`)
	}
}

/* ─── 3. 同文案异键（仅源语言；词泛滥信号） ─── */
{
	const seen = new Map()
	for (const [ns, entries] of Object.entries(source)) {
		for (const [key, value] of Object.entries(entries)) {
			if (typeof value !== 'string' || !value.trim()) continue
			const text = value.trim()
			if (!seen.has(text)) seen.set(text, [])
			seen.get(text).push(`${ns}:${key}`)
		}
	}
	for (const [text, keys] of seen) {
		if (keys.length > 1) warn(`${SOURCE}  同文案异键（${keys.length}）："${text}" ← ${keys.join('  ')}`)
	}
}

/* ─── 输出 ─── */
const total = errors.length + warnings.length
const failed = errors.length > 0 || (STRICT && warnings.length > 0)
if (warnings.length) {
	console.log(`\n⚠ 提示 ${warnings.length} 条${STRICT ? '（--strict 视为失败）' : '（不阻塞）'}：`)
	for (const w of warnings) console.log('  ' + w)
}
if (errors.length) {
	console.log(`\n✗ 错误 ${errors.length} 条：`)
	for (const e of errors) console.log('  ' + e)
}
if (!total) {
	console.log(`✓ ${ROOT}  语言 ${codes.join(' / ')}  全部通过（源语言 ${SOURCE}）`)
} else {
	console.log(`\n${failed ? '✗' : '✓'} ${ROOT}  语言 ${codes.join(' / ')}  错误 ${errors.length}，提示 ${warnings.length}`)
}
process.exit(failed ? 1 : 0)
