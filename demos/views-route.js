/**
 * 页面文案语言包模板 —— admin/src/locales/zh-cn/views/<route>.js
 *
 * 文件名 = 路由把 / 换成 .：/eXenterprise/user/manage → eXenterprise.user.manage.js
 * 文件内不写命名空间外壳（common/field/views 那几层由汇总文件负责）。
 * 只被本页引用的抽屉，作为子节点写在这里（saveDrawer.* / certApply.*）。
 */
export default {
	search: {
		// 占位符 / 前缀与字段中文名完全一致时直接调 field()，不在这里抄一份：
		//   单位名称     → field('custName')
		//   联系人       → field('custContact')
		//   全部认证状态 → $t('common.allOf', { name: field('certStatus') })
		contactPlaceholder: '联系人 / 手机号',
		// 「注册时间」与本页字段 createTime 的中文不同名，属页面说法，留在页面层
		registeredAt: '注册时间'
	},
	listTip: '共 {total} 个注册用户 · 本页只做查看与资料维护，用户由官网注册自动进入',
	// 加载 / 保存 / 删除 / 提交的结果提示统一取 common.*，页面层不再保留这类键
	rowAction: {
		certify: '客户认证',
		certifying: '认证中',
		certified: '已认证',
		recertify: '重新认证'
	},
	saveDrawer: {
		titleCreateLead: '新增线索',
		titleCreateRegister: '新增注册用户',
		titleEditLead: '编辑线索',
		titleEditRegister: '编辑注册资料',
		cardLead: '线索信息',
		cardRegister: '注册信息',
		cardLeadHint: '销售人员录入的客户线索',
		cardRegisterHint: '终端用户在官网注册形成',
		custNamePlaceholder: '企业 / 机构全称',
		custContactPlaceholder: '姓名',
		custPhonePlaceholder: '11 位手机号',
		ownerNamePlaceholder: '归属销售，选填',
		remarkPlaceholder: '选填',
		ruleCustName: '请填写单位名称',
		ruleCustContact: '请填写联系人',
		ruleCustPhone: '请填写联系人手机号',
		ruleCustPhoneFormat: '手机号格式不正确',
		// 保存成功 / 失败取 common.saveSuccess / common.saveFailed；
		// 这里只保留「需要说明业务影响」的结果文案
		leadCreated: '线索已创建'
	}
};

// 登记：admin/src/locales/zh-cn/views/index.js —— 必须逐层嵌套，不能写成带点的字面 key
// import userManage from './eXenterprise.user.manage.js';
// export default {
// 	eXenterprise: { user: { manage: userManage } }
// };
