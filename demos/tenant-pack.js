/**
 * 租户语言包（admin）：src/locales/tenant-packs/<租户编码>.js
 * ------------------------------------------------------------
 * 1. 稀疏覆写：只写与默认包的差异，没写的键沿用默认包
 * 2. 优先覆写 term 原子词：term.entity.customer 改成「门店」后，含「客户」的字段名 / 菜单 / 句子自动派生
 * 3. 只有 term.table 里标了 overridable: true 的词才允许覆写（i18n:tenantcheck 会拦）
 * 4. en 段必须英文；源码与默认包一律写源词「客户」，「门店」只允许出现在本目录
 * 5. 菜单覆写 systemMenu.<菜单编码>：键 = 菜单 path 把 / 换成 _（见 admin 实际文件）
 *
 * web：web/locales/tenant-packs/<code>.json，结构相同（"zh-CN" / "en" 两段）
 * mini-crm：mini-crm/src/locales/tenant-packs/<code>.ts，只覆写 term.entity.customer + field.base.buyerCustomer
 */
export default {
	'zh-cn': {
		term: {
			entity: {
				// 一处改词，全局派生：客户编码 → 门店编码、新增客户 → 新增门店、客户管理 → 门店管理
				customer: '门店'
			}
		},
		// 字段级特例：原子词派生不出来的说法才在这里写
		field: {
			base: {
				buyerCustomer: '门店'
			},
			enterpriseCustomer: {
				externalId: '门店编码'
			}
		},
		// 菜单：系统菜单名不走原子词派生，需要时在此覆写
		systemMenu: {
			eXenterprise_customers_manage: '门店管理',
			eXenterprise_customers_audit: '门店审核'
		}
	},
	en: {
		term: {
			entity: {
				customer: 'Store'
			}
		},
		field: {
			base: {
				buyerCustomer: 'Store'
			},
			enterpriseCustomer: {
				externalId: 'Store Code'
			}
		},
		systemMenu: {
			eXenterprise_customers_manage: 'Store Management',
			eXenterprise_customers_audit: 'Store Audit'
		}
	}
};