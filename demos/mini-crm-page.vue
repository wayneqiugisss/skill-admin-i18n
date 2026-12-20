<!--
  mini-crm 页面最小示例（uni-app + Vue 3 + TS，字典驱动生成语言包）

  照抄要点：
  1. 页面只 import { t, syncPageTitle } from '@/locales'；helper 的 resolveField / resolveView / msgSuccess / msgFailed 不需要 vm
  2. 不要手改 src/locales/** 与 src/locales/term/table.ts（生成物）：
     改文案 → 编辑 scripts/i18n/dict/{zh,en,meta}.txt → 在 mini-crm 目录执行 node scripts/i18n/gen-locales.mjs
  3. 字典三文件按行对齐：zh.txt 第 n 行 ↔ en.txt 第 n 行 ↔ meta.txt 第 n 行（<复用文件数> <标记>）
  4. 页面标题在 pages.json 用 %views.<route>.title%，onShow 调 syncPageTitle(route) 同步当前语言
  5. 模板里不要出现中文字面量；提示只走 msgSuccess / msgFailed 模板
-->
<template>
	<view class="order-list">
		<view class="search">
			<input v-model="keyword" :placeholder="t('msg.promptInput', { label: field('tradeCode') })" />
		</view>
		<view v-for="item in rows" :key="item.id" class="card" @click="goDetail(item.id)">
			<text class="title">{{ item.tradeCode }}</text>
			<text class="meta">{{ field('amount') }}：{{ item.amount }}</text>
		</view>
		<view v-if="!rows.length" class="empty">{{ page('emptyHint') }}</view>
	</view>
</template>

<script setup lang="ts">
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'
import { t, syncPageTitle } from '@/locales'
import { resolveField, resolveView, msgSuccess, msgFailed } from '@/locales/helper'

const PAGE_NAMESPACE = 'orders.list'
const ENTITY = 'order'

const keyword = ref('')
const rows = ref<Array<{ id: string; tradeCode: string; amount: string }>>([])

// 字段名走 field 回退链（field.order.* → field.base.*）
function field(key: string) {
	return resolveField(ENTITY, key)
}

// 页面专属文案：views.orders.list.<key>
function page(key: string, params?: Record<string, unknown>) {
	return resolveView(PAGE_NAMESPACE, key, params)
}

async function submit() {
	try {
		// ...调用提交接口
		uni.showToast({ title: msgSuccess('submit'), icon: 'success' }) // 「提交成功」
	} catch (error) {
		uni.showToast({ title: msgFailed('submit'), icon: 'none' }) // 「提交失败，请稍后重试」
	}
}

onShow(() => {
	// 传路由（不带 pages/ 前缀）→ 派生键 views.orders.list.title
	// 对应 pages.json："navigationBarTitleText": "%views.orders.list.title%"
	syncPageTitle('orders/list')
})
</script>