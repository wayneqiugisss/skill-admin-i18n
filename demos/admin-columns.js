/**
 * admin 列表列定义外抽：与页面 index.vue 同目录的 columns.js
 * ------------------------------------------------------------
 * 1. 只存 { prop, field, ...列属性 }，不存任何中文；列名由页面 field(col.field) 解析
 * 2. field 写字段层键（field.<entity>.<key>，实体缺键回退 field.base.<key>），不要写 views.* 键
 * 3. slot 标记需要自定义渲染的列；dash 标记空值显示为 --
 * 4. 字段与列名共用同一个键：禁止在 views 里再写一遍列名
 */
export const tableColumns = [
	{ prop: 'id', field: 'id', width: 90 },
	{ prop: 'customerName', field: 'customerName', minWidth: 160, showOverflowTooltip: true },
	{ prop: 'externalId', field: 'externalId', minWidth: 140, dash: true },
	{ prop: 'status', field: 'enableStatus', width: 100, align: 'center', slot: 'status' },
	{ prop: 'custLevelName', field: 'custLevelName', minWidth: 120 },
	{ prop: 'remark', field: 'remark', minWidth: 200, showOverflowTooltip: true, dash: true },
	{ prop: 'createTime', field: 'createTime', width: 170 },
	// 操作列不是数据字段：label 直接用 common.operation，不走 field()
	{ prop: 'action', labelKey: 'common.operation', width: 140, align: 'center', slot: 'action', fixed: 'right' }
];

// 检索区条件同样只存 key + 字段键，不存中文
export const SEARCH_FIELDS = [
	{ key: 'keyword', field: 'customerName', render: 'input' },
	{ key: 'statusList', field: 'enableStatus', render: 'select' },
	{ key: 'createTimeRange', field: 'createTime', render: 'dateRange' }
];