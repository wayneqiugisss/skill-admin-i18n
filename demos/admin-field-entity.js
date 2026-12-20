/**
 * admin 字段层语言包：src/locales/zh-cn/db/<entity>.js（默认导出 { 字段key: '中文名' }）
 * ------------------------------------------------------------
 * 1. 一个数据实体一个文件；键 = 前端 prop / 后端 DTO 字段名（camelCase），字段与列名共用同一个键
 * 2. ≥3 个实体共用的字段名不要在每个实体重复写，上提到 field.base.js（name / status / remark / createTime / enableStatus / mobile …）
 * 3. 本文件只写 zh-cn；en 由 `npm run i18n:genfields` 按 term 词表生成到 src/locales/en/field/<entity>.js，不手翻
 * 4. 新建文件后必须在 src/locales/zh-cn/db/index.js 登记两处（import + 导出对象），否则页面取到键名
 * 5. 源词一律写默认叫法（客户）；「门店」只允许出现在 tenant-packs/<code>.js
 * 6. 同一实体内同义字段只保留一个键，例如「客户编码 / 客户编号 / 客户号」统一为 externalId
 */
export default {
	// 实体级覆盖：同名键在 base 里是泛指（外部ID），本实体给出业务叫法
	externalId: '客户编码',

	// 只写本实体特有、且 field.base 没有的字段
	custTypeName: '客户类型',
	custIndustryPath: '所属行业',
	custLevelName: '客户等级',
	custEmail: '联系邮箱',
	custRegion: '所在区域',
	custTags: '客户标签',
	archiveStatus: '归档状态',
	ownerName: '负责人',
	account: '登录账号',
	priceGroup: '价格组'
};

/*
 * 登记示例 —— src/locales/zh-cn/db/index.js
 *
 * import enterpriseCustomer from './enterpriseCustomer.js';
 * ...
 * export default {
 *   ...,
 *   enterpriseCustomer,
 *   ...
 * };
 *
 * 生成英文 —— 在 admin 目录执行：npm run i18n:genfields
 * （按 term 词表把「客户类型」派生为 Customer Type，写入 src/locales/en/field/enterpriseCustomer.js）
 */