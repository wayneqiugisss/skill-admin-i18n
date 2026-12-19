<template>
	<!-- # 列表页骨架：文案接入示例
	     1) 搜索区：字段前缀走 field()，占位符走 page()，通用词走 $t('common.*')
	     2) 表格：列由 columns.js 驱动，label 走 field(col.field)
	     3) 列定义里的中文一条都不要留在这里 -->
	<el-container direction="vertical">
		<div class="search-area">
			<el-row :gutter="20" style="margin-bottom: 10px;">
				<el-col :span="8">
					<!-- 占位符与字段同中文 → 直接 field()；只有「页面另有说法」时才走 page() -->
					<el-input v-model="search.custName" :placeholder="field('custName')" clearable>
						<template #prefix><span class="prefix-label">{{ field('custName') }}</span></template>
					</el-input>
				</el-col>
				<el-col :span="8">
					<el-input v-model="search.contactKeyword" :placeholder="page('search.contactPlaceholder')" clearable>
						<template #prefix><span class="prefix-label">{{ field('custContact') }}</span></template>
					</el-input>
				</el-col>
				<el-col :span="8">
					<!-- 「全部XX」用 common.allOf + 字段名拼，不新增 certStatusPlaceholder 这类键 -->
					<el-select v-model="search.certStatus" :placeholder="$t('common.allOf', { name: field('certStatus') })" clearable style="width: 100%;">
						<template #prefix><span class="prefix-label">{{ field('certStatus') }}</span></template>
						<el-option v-for="item in certStatusOptions" :key="item.value" :label="item.label" :value="item.value" />
					</el-select>
				</el-col>
			</el-row>

			<el-row :gutter="20" style="margin-bottom: 10px;" :class="{ 'default-hide': !searchExpanded }">
				<el-col :span="8">
					<sc-date-picker
						v-model="search.createTimeRange"
						type="daterange"
						:range-separator="$t('common.to')"
						:start-placeholder="$t('common.startDate')"
						:end-placeholder="$t('common.endDate')"
						value-format="YYYY-MM-DD"
						style="width: 100%;"
						clearable
						need-prefix
						:prefix="page('search.registeredAt')"
					/>
				</el-col>
			</el-row>

			<el-row :gutter="20">
				<el-col :span="24">
					<div class="search-actions">
						<el-button type="primary" icon="el-icon-search" @click="upsearch">{{ $t('common.search') }}</el-button>
						<el-button icon="el-icon-refresh" @click="resetSearch">{{ $t('common.reset') }}</el-button>
						<el-button text :icon="searchExpanded ? 'el-icon-arrow-up' : 'el-icon-arrow-down'" @click="searchExpanded = !searchExpanded">
							{{ searchExpanded ? $t('common.collapse') : $t('common.expand') }}
						</el-button>
						<span class="list-tip">{{ page('listTip', { total }) }}</span>
					</div>
				</el-col>
			</el-row>
		</div>

		<el-main class="nopadding">
			<div class="local-table">
				<scTable class="local-table__table" :data="tableData" row-key="id" stripe border hide-pagination hide-do>
					<!-- 列定义见同目录 columns.js：label 只存字段 key，中文由 field() 解析 -->
					<el-table-column
						v-for="col in tableColumns"
						:key="col.prop"
						:prop="col.prop"
						:label="field(col.field)"
						:width="col.width"
						:min-width="col.minWidth"
						:align="col.align"
						:show-overflow-tooltip="col.showOverflowTooltip"
					>
						<!-- 默认插槽必须始终提供；条件分支写在插槽内部，不要写在 <template #default> 上 -->
						<template #default="scope">
							<el-tag v-if="col.slot === 'certStatus'" :type="certStatusTagType(scope.row.certStatus)" size="small">
								{{ certStatusText(scope.row.certStatus) }}
							</el-tag>
							<template v-else>{{ scope.row[col.prop] }}</template>
						</template>
					</el-table-column>
				</scTable>
			</div>
		</el-main>
	</el-container>
</template>

<script>
import { resolveField, resolveView } from '@/locales/helper';
import { tableColumns } from './columns';

// 命名空间 = 路由把 / 换成 .，与 zh-cn/views/index.js 里的嵌套结构一致
const PAGE_NAMESPACE = 'eXenterprise.user.manage';
// 实体名 = $API 上的实体：this.$API.system.enterpriseUser.*
const ENTITY = 'enterpriseUser';

export default {
	name: 'EnterpriseUserManage',
	data() {
		return {
			tableColumns, // 列定义是纯静态数据，可以直接放 data
			total: 0,
			tableData: [],
			searchExpanded: false,
			search: { custName: '', contactKeyword: '', certStatus: '', createTimeRange: [] }
		};
	},
	computed: {
		// 枚举项来自 $DICT，不进语言包
		certStatusOptions() {
			return this.$DICT.getDictOptions('certStatus') || [];
		}
	},
	methods: {
		// 字段中文名：field.<entity>.<key> → field.base.<key>
		field(key) {
			return resolveField(this, ENTITY, key);
		},
		// 页面文案：views.<namespace>.<key>
		page(key, params) {
			return resolveView(this, PAGE_NAMESPACE, key, params);
		},
		certStatusText(status) {
			return this.$DICT.getDictName('certStatus', status) || '—';
		},
		// 标签颜色的映射与语言无关，留在页面内即可
		certStatusTagType(status) {
			const map = { 0: 'info', 1: 'warning', 2: 'success' };
			return map[status] || 'info';
		},
		async loadList() {
			const response = await this.$API.system.enterpriseUser.list(this.search);
			if (!response || response.code !== 200) {
				// 标准提示只来自 common，页面层不定义 loadFailed
				this.$message.error((response && response.message) || this.$t('common.loadFailed'));
				return;
			}
			this.tableData = response.data.rows || [];
			this.total = response.data.total || 0;
		}
	}
};
</script>
