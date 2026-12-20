<!--
  admin 表单抽屉最小示例（Options API）

  照抄要点：
  1. 标题走模板：新增{label} / 编辑{label}，label 传 term 原子词，不要每页写「新增客户」「编辑客户」
  2. 校验 rules 放 computed：rules 里引用了 $t，切语言后重新求值，错误提示跟着切
  3. props 默认值不能写 this.$t（此时 this 为 undefined）；需要默认文案用 () => i18n.global.t()
  4. label 一律 field('key')，placeholder 一律 $t('msg.promptInput', { label })
  5. 保存结果只走 msgSuccess / msgFailed，不在 views 里建「保存成功」
-->
<template>
	<el-drawer v-model="visible" :title="drawerTitle" size="480px" destroy-on-close @closed="resetForm">
		<el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
			<el-form-item :label="field('customerName')" prop="customerName">
				<el-input v-model="form.customerName" :placeholder="$t('msg.promptInput', { label: field('customerName') })" maxlength="50" />
			</el-form-item>
			<el-form-item :label="field('externalId')" prop="externalId">
				<el-input v-model="form.externalId" :placeholder="$t('common.externalIdPlaceholder')" maxlength="64" />
			</el-form-item>
			<el-form-item :label="field('enableStatus')" prop="status">
				<el-radio-group v-model="form.status">
					<el-radio v-for="item in statusOptions" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
				</el-radio-group>
			</el-form-item>
			<el-form-item :label="field('remark')" prop="remark">
				<el-input v-model="form.remark" type="textarea" :rows="3" :placeholder="$t('common.remarkPlaceholder')" maxlength="200" />
			</el-form-item>
		</el-form>
		<template #footer>
			<el-button @click="visible = false">{{ $t('common.cancel') }}</el-button>
			<el-button type="primary" :loading="saving" @click="submit">{{ $t('common.save') }}</el-button>
		</template>
	</el-drawer>
</template>

<script>
import i18n from '@/locales';
import { resolveField, msgSuccess, msgFailed } from '@/locales/helper';

const ENTITY = 'enterpriseCustomer';

export default {
	name: 'CustomerSaveDrawer',
	props: {
		// 需要文案默认值时用函数形式读 i18n.global；禁止在 props 默认值里写 this.$t
		defaultRemark: { type: String, default: () => i18n.global.t('common.none') }
	},
	data() {
		return {
			visible: false,
			saving: false,
			mode: 'add',
			rowId: null,
			form: this.emptyForm()
		};
	},
	computed: {
		drawerTitle() {
			const label = this.$t('term.entity.customer');
			return this.mode === 'add' ? this.$t('msg.addOf', { label }) : this.$t('msg.editOf', { label });
		},
		statusOptions() {
			return [
				{ value: 1, label: this.$t('common.enabled') },
				{ value: 0, label: this.$t('common.disabled') }
			];
		},
		// rules 依赖 $t → 切语言后重新生成，校验提示跟着切
		rules() {
			return {
				customerName: [{ required: true, message: this.$t('msg.required', { label: this.field('customerName') }), trigger: 'blur' }],
				externalId: [{ pattern: /^[A-Za-z0-9_-]+$/, message: this.$t('msg.invalidFormat', { label: this.field('externalId') }), trigger: 'blur' }]
			};
		}
	},
	methods: {
		field(key) {
			return resolveField(this, ENTITY, key);
		},
		emptyForm() {
			return { customerName: '', externalId: '', status: 1, remark: '' };
		},
		open({ mode, row }) {
			this.mode = mode;
			this.rowId = row ? row.id : null;
			this.form = row ? { ...this.emptyForm(), ...row } : this.emptyForm();
			this.visible = true;
		},
		resetForm() {
			if (this.$refs.formRef) this.$refs.formRef.clearValidate();
			this.form = this.emptyForm();
		},
		submit() {
			this.$refs.formRef.validate(async valid => {
				if (!valid) return;
				this.saving = true;
				try {
					const api = this.mode === 'add' ? this.$API.system.customer.add : this.$API.system.customer.update;
					const response = await api.post({ ...this.form, id: this.rowId });
					if (response && response.code === 200) {
						// 「保存成功」
						msgSuccess(this, 'save');
						this.visible = false;
						this.$emit('success');
					} else {
						// 「保存失败：<后端原因>」/「保存失败，请稍后重试」
						msgFailed(this, 'save', response && response.message);
					}
				} finally {
					this.saving = false;
				}
			});
		}
	}
};
</script>