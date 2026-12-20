<!--
  web 门户页面最小示例（Nuxt 3 + vue-i18n 9，JSON 语言包）

  照抄要点：
  1. setup 里 const { t, field, htmlLang } = useLocale()；非 setup 位置用 translate('k', { named }) from '~/libs/i18n'
  2. 动态文案数组必须 computed（切语言后刷新）；useHead 用函数形式
  3. 字段名 field('entity', 'key')：回退 field.<entity> → field.base
  4. 文案落点：locales/zh-CN/<ns>.json 与 locales/en/<ns>.json 逐键平价；参数 ICU 具名
  5. 模板里不要出现中文字面量；复用词走 common.*，字段走 field.*，页面专属走 <ns>.list.*
-->
<template>
	<section class="order-list">
		<h2>{{ t('orders.list.title') }}</h2>
		<p class="hint">{{ t('orders.list.hint', { count: rows.length }) }}</p>

		<div class="toolbar">
			<input v-model="keyword" :placeholder="t('common.inputOf', { name: field('order', 'tradeCode') })" />
			<ul class="tabs">
				<li v-for="item in statusTabs" :key="item.value" :class="{ active: status === item.value }" @click="status = item.value">{{ item.label }}</li>
			</ul>
		</div>

		<table>
			<thead>
				<tr>
					<th v-for="col in columns" :key="col.key">{{ field('order', col.key) }}</th>
				</tr>
			</thead>
			<tbody>
				<tr v-for="row in rows" :key="row.id">
					<td v-for="col in columns" :key="col.key">{{ row[col.key] }}</td>
				</tr>
			</tbody>
		</table>
		<p v-if="!rows.length" class="empty">{{ t('common.noData') }}</p>
	</section>
</template>

<script setup lang="ts">
const { t, field, htmlLang } = useLocale()

const keyword = ref('')
const status = ref('all')
const rows = ref<Array<Record<string, unknown>>>([])

// 列定义只存 key，列名由 field() 解析（field.order.tradeCode → field.base.*）
const columns = [
	{ key: 'tradeCode' },
	{ key: 'customerName' },
	{ key: 'amount' },
	{ key: 'createTime' }
]

// 切语言后重新求值；写成普通 const 数组会停留在旧语言
const statusTabs = computed(() => [
	{ value: 'all', label: t('common.all') },
	{ value: 'pending', label: t('orders.status.pending') },
	{ value: 'shipped', label: t('orders.status.shipped') }
])

// useHead 必须用函数形式，标题才能跟随语言切换
useHead(() => ({
	title: t('orders.list.title'),
	htmlAttrs: { lang: htmlLang.value }
}))

/* 非 setup 位置（store / utils / composable 内部函数）：
 *
 * import { translate } from '~/libs/i18n'
 * const message = translate('orders.list.hint', { count: 3 })
 */
</script>