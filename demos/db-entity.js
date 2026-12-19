/**
 * 实体字段语言包模板 —— admin/src/locales/zh-cn/db/<entity>.js
 *
 * 实体名取 $API 路径上的键：this.$API.system.enterpriseUser.list → enterpriseUser
 * 只放「名词性字段名」：不放句子、按钮文案、列宽、formatter、枚举值显示名。
 * 通用字段（createTime/updateTime/remark/status/name/sort/id）不写，走 field.base 回退。
 */
export default {
	custName: '单位名称',
	custContact: '联系人',
	custPhone: '联系人手机号',
	ownerName: '销售负责人',
	certStatus: '认证状态'
};

// 登记：admin/src/locales/zh-cn/db/index.js
// import enterpriseUser from './enterpriseUser.js';
// export default { enterpriseUser };

/* ── 同义字段：引用，不抄 ──────────────────────────────────────────
 * 同一业务含义、同一叫法，只是挂在另一张单据上时，import 后直接引用：
 *
 * import enterpriseUser from './enterpriseUser.js';
 *
 * export default {
 * 	applyNo: '认证单号',
 * 	custName: enterpriseUser.custName,      // 客户名称
 * 	custContact: enterpriseUser.custContact,
 * 	custPhone: enterpriseUser.custPhone
 * };
 *
 * 改一处，两张单据同步生效。字段叫法真的不同时（客户「客户名称」 vs 角色「角色名称」）
 * 各写各的，不许为了复用强行统一。详见 rules/dedup-rule.md §3。
 */
