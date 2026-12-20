/**
 * admin 原子词登记：src/locales/term/table.js（唯一真值，手写）
 * ------------------------------------------------------------
 * word(zh, en, cat, flags) → { zh, en, cat, ...flags }
 * 六类：entity 实体 · attr 属性 · mod 修饰 · action 动作 · status 状态 · fixed 固定
 *
 * 规则：
 * 1. 登记前先查重：rg -n "'客户'" src/locales/term/table.js —— 同一中文只能出现一次（对象同名键会静默覆盖）
 * 2. en 是锁定译法：命中词表的词，英文必须用词表译法（Customer 不写 Client，Code 不写 Number）
 * 3. 只有租户可能改叫法的词才加 { overridable: true }；加了就要在 tenant-packs/<code>.js 的 en 段给英文
 * 4. 词表只收可复用的「词」，不收句子、不收页面专属长描述（那些归 views.*）
 * 5. 用词收敛：新增（不用 添加/创建/新建）、编辑（不用 修改/变更）、删除（不用 移除/清除）
 *
 * 下面是片段示例：分别加到 table.js 对应类目对象下（不要整段复制，先 rg 查重）
 */

// entity 类目：业务对象。租户会改叫法的（客户 → 门店）加 overridable
const entity = {
	customer: word('客户', 'Customer', 'entity', { overridable: true }),
	storeCustomer: word('门店客户', 'Store Customer', 'entity'),
	customerLevel: word('客户等级', 'Customer Level', 'entity')
};

// attr 类目：字段修饰词，与 field.base 配合派生英文字段名
const attr = {
	code: word('编码', 'Code', 'attr'),
	name: word('名称', 'Name', 'attr'),
	level: word('等级', 'Level', 'attr')
};

// action 类目：动作词，与 msg.* 模板组合 → msg.success + { action: term.action.save } = 「保存成功」
const action = {
	save: word('保存', 'Save', 'action'),
	submit: word('提交', 'Submit', 'action'),
	export: word('导出', 'Export', 'action'),
	disable: word('停用', 'Disable', 'action')
};

// status 类目：状态词
const status = {
	enabled: word('启用', 'Enabled', 'status'),
	disabled: word('停用', 'Disabled', 'status')
};

// fixed 类目：系统固定词，不可覆写
const fixed = {
	system: word('系统', 'System', 'fixed')
};

export { entity, attr, action, status, fixed };