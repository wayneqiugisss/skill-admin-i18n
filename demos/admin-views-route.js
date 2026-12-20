/**
 * admin 页面层语言包：src/locales/zh-cn/views/<路由把 / 换成 .>.js（默认导出文案对象）
 * ------------------------------------------------------------
 * 只放页面专属骨架文案：字段名走 field.*，通用提示走 msg.* / common.*，都不在此重复定义。
 * 键名 camelCase，深度 ≤ 4；叶键后缀只用白名单：
 *   Title / Label / Placeholder / Hint / Empty / Confirm / Success / Failed / Count / Unit
 * （Tip / Desc / Text / Sub / Error 一律并入 Hint / Failed）
 * 参数一律 ICU 具名 {name}，不用 {0}；含 @ { } | 的文案按 vue-i18n 规则转义
 */
export default {
	// 页面标题 / Tab 标题
	title: '客户管理',
	tabTitle: '客户列表',

	// 页面专属说明与空态（common 里没有同句才写在这里）
	listHint: '仅展示已审核通过的客户，待审核客户请到「客户审核」处理',
	emptyHint: '暂无客户，点击右上角「新增客户」开始创建',

	// 页面专属业务确认 / 业务结果提示（通用「新增成功 / 保存失败」不要写在这里，用 msg.* + term.action.*）
	disableConfirm: '停用后该客户将无法下单，确定停用「{name}」吗？',
	grantSuccess: '授权已更新',
	grantFailed: '授权更新失败，请稍后重试',

	// 数值 + 单位
	orderCount: '{count} 单',

	// 同一路由下的子区块用嵌套对象分组
	grantDrawer: {
		title: '客户授权',
		scopeLabel: '可购范围',
		scopeHint: '不勾选任何范围表示沿用上级组织配置',
		// 只有业务语义才落 views；「保存失败」请用 msgFailed(this, 'save', reason)
		saveFailed: '授权保存失败，请稍后重试'
	}
};

/*
 * 登记示例 —— src/locales/zh-cn/views/index.js
 * 命名空间必须真正嵌套（vue-i18n 用「.」取值，键名里不能带点）：
 *
 * import customersUser from './eXenterprise.customers.user.js';
 * export default withGenerated({
 *   ...,
 *   eXenterprise: {
 *     ...,
 *     customers: { ...customersShared, user: customersUser, ... },
 *   },
 * });
 *
 * 页面侧：const PAGE_NAMESPACE = 'eXenterprise.customers.user'; resolveView(this, PAGE_NAMESPACE, 'grantDrawer.title')
 */