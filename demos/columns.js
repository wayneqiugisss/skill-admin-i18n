/**
 * 列定义外抽模板 —— 与页面同目录的 columns.js
 *
 * 约定：
 *   prop   —— 行数据字段（与后端字段一致）
 *   field  —— field() 的 key，只存 key，不存中文
 *   slot   —— 需要自定义渲染时给个标记名，模板按标记分支
 *   其余   —— width / minWidth / align / showOverflowTooltip 等纯展示属性
 */
export const tableColumns = [
	{ prop: 'custName', field: 'custName', minWidth: 240, showOverflowTooltip: true },
	{ prop: 'custContact', field: 'custContact', width: 110 },
	{ prop: 'custPhone', field: 'custPhone', width: 140 },
	{ prop: 'certStatus', field: 'certStatus', width: 110, align: 'center', slot: 'certStatus' },
	{ prop: 'createTime', field: 'createTime', width: 170 },
	{ prop: 'updateTime', field: 'updateTime', width: 170 }
];

/* ⚠️ 禁止写成下面这样，等于没抽离：
export const tableColumns = [
	{ prop: 'custName', label: '单位名称', width: 240 }
];
*/
