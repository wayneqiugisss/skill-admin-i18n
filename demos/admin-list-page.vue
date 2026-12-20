<!--
  admin 列表页最小示例（Options API）
  路由：/eXenterprise/customers/user → 命名空间 eXenterprise.customers.user，实体 enterpriseCustomer

  照抄要点：
  1. 模板零中文：列名 field(col.field)，页面文案 page('key')，通用词 $t('common.*')
  2. 下拉选项文案放 computed：切语言后自动刷新（写在 data() 里的常量数组不会刷新）
  3. 提示只走模板：成功 msgSuccess(this, 'save')，失败 msgFailed(this, 'delete', reason)
  4. 接口契约值（1/0）在方法里映射成展示词，不在模板里写三元中文
-->
<template>
	<div class="sc-table-page">
		<div class="sc-search-bar">
			<el-input v-model="search.keyword" :placeholder="$t('common.inputOf', { name: field('customerName') })" clearable @keyup.enter="searchList" />
			<el-select v-model="search.statusList" :placeholder="$t('common.allOf', { name: field('enableStatus') })" multiple collapse-tags clearable style="width: 220px">
				<el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
			</el-select>
			<el-button type="primary" @click="searchList">{{ $t('common.search') }}</el-button>
			<el-button @click="resetSearch">{{ $t('common.reset') }}</el-button>
			<el-button type="primary" icon="el-icon-plus" @click="add">{{ $t('msg.addOf', { label: $t('term.entity.customer') }) }}</el-button>
		</div>

		<div class="sc-table">
			<el-table :data="tableData" border stripe>
				<el-table-column
					v-for="col in tableColumns"
					:key="col.prop"
					:prop="col.prop"
					:label="col.labelKey ? $t(col.labelKey) : field(col.field)"
					:width="col.width"
					:min-width="col.minWidth"
					:align="col.align"
					:fixed="col.fixed"
					:show-overflow-tooltip="col.showOverflowTooltip"
				>
					<template v-if="col.slot === 'status'" #default="scope">
						<el-tag :type="scope.row.status === 1 ? 'success' : 'info'">{{ statusText(scope.row.status) }}</el-tag>
					</template>
					<template v-else-if="col.slot === 'action'" #default="scope">
						<el-button text type="primary" size="small" @click="edit(scope.row)">{{ $t('common.edit') }}</el-button>
						<el-button text type="danger" size="small" @click="remove(scope.row)">{{ $t('common.delete') }}</el-button>
					</template>
				</el-table-column>
			</el-table>
		</div>

		<save v-if="dialog.save" ref="saveDrawer" @success="loadList" />
	</div>
</template>

<script>
import { tableColumns } from './columns';
import save from './save';
import { resolveField, resolveView, msgSuccess, msgFailed } from '@/locales/helper';

// 本页文案命名空间与字段实体（视图层 → views.*，字段层 → field.*）
const PAGE_NAMESPACE = 'eXenterprise.customers.user';
const ENTITY = 'enterpriseCustomer';

export default {
	name: 'eXenterpriseCustomersUser',
	components: { save },
	data() {
		return {
			tableColumns,
			// 抽屉用 v-if 旗标：关闭即销毁内部状态
			dialog: { save: false },
			search: { keyword: '', statusList: [] },
			tableData: [],
			total: 0,
			currentPage: 1,
			pageSize: 20
		};
	},
	computed: {
		// 选项文案必须放 computed：切语言后重新求值
		statusOptions() {
			return [
				{ value: 1, label: this.$t('common.enabled') },
				{ value: 0, label: this.$t('common.disabled') }
			];
		}
	},
	mounted() {
		this.loadList();
	},
	methods: {
		field(key) {
			return resolveField(this, ENTITY, key);
		},

		page(key, params) {
			return resolveView(this, PAGE_NAMESPACE, key, params);
		},

		statusText(value) {
			// 契约值 1/0 来自接口，映射到展示词；不要在模板里写 value === 1 ? '启用' : '停用'
			return value === 1 ? this.$t('common.enabled') : this.$t('common.disabled');
		},

		async loadList() {
			const response = await this.$API.system.customer.list.get({ ...this.search, page: this.currentPage, pageSize: this.pageSize });
			if (!response || response.code !== 200) {
				this.$message.error(this.$t('msg.loadFailed'));
				return;
			}
			this.tableData = response.data.records;
			this.total = response.data.total;
		},

		searchList() {
			this.currentPage = 1;
			this.loadList();
		},

		resetSearch() {
			this.search = { keyword: '', statusList: [] };
			this.searchList();
		},

		add() {
			this.dialog.save = true;
			this.$nextTick(() => this.$refs.saveDrawer.open({ mode: 'add' }));
		},

		edit(row) {
			this.dialog.save = true;
			this.$nextTick(() => this.$refs.saveDrawer.open({ mode: 'edit', row }));
		},

		async remove(row) {
			try {
					await this.$confirm(
						this.$t('msg.confirmDeleteOf', { label: this.$t('term.entity.customer'), name: row.customerName }),
						this.$t('common.tip'),
						{ type: 'warning' }
					);
			} catch (e) {
				return; // 用户取消，不提示
			}
			const response = await this.$API.system.customer.delete.post({ id: row.id });
			if (response && response.code === 200) {
				// 「删除成功」——由 msg.success + term.action.delete 组合，页面不建键
				msgSuccess(this, 'delete');
				this.loadList();
			} else {
				// 「删除失败：<后端原因>」，没有后端原因时退化为「删除失败，请稍后重试」
				msgFailed(this, 'delete', response && response.message);
			}
		}
	}
};
</script>