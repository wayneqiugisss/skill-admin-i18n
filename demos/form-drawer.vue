<template>
	<!-- # 抽屉骨架：文案接入示例
	     1) label 走 field()，placeholder 走 page()
	     2) 校验 rules 放 computed（放 data 里切换语言不刷新）
	     3) footer 用 common.cancel / common.save
	     4) 本抽屉只被本页引用 → 文案归本页命名空间下的 saveDrawer 子节点 -->
	<el-drawer v-model="visible" :title="titleText" size="40%" direction="rtl" append-to-body destroy-on-close @closed="handleClosed">
		<el-form ref="form" class="field-drawer-form" :model="form" :rules="rules" label-width="120px">
			<el-card class="form-card" shadow="never">
				<template #header>
					<div class="card-head">
						<span class="card-title">{{ isLead ? page('saveDrawer.cardLead') : page('saveDrawer.cardRegister') }}</span>
						<span class="card-hint">{{ isLead ? page('saveDrawer.cardLeadHint') : page('saveDrawer.cardRegisterHint') }}</span>
					</div>
				</template>
				<el-form-item :label="field('custName')" prop="custName">
					<el-input v-model="form.custName" :placeholder="page('saveDrawer.custNamePlaceholder')" maxlength="100" show-word-limit clearable />
				</el-form-item>
				<el-form-item :label="field('custContact')" prop="custContact">
					<el-input v-model="form.custContact" :placeholder="page('saveDrawer.custContactPlaceholder')" maxlength="30" clearable />
				</el-form-item>
				<el-form-item :label="field('custPhone')" prop="custPhone">
					<el-input v-model="form.custPhone" :placeholder="page('saveDrawer.custPhonePlaceholder')" maxlength="11" clearable />
				</el-form-item>
				<el-form-item :label="field('remark')">
					<el-input v-model="form.remark" type="textarea" :rows="3" maxlength="200" show-word-limit :placeholder="page('saveDrawer.remarkPlaceholder')" />
				</el-form-item>
			</el-card>
		</el-form>

		<template #footer>
			<el-button :disabled="saving" @click="visible = false">{{ $t('common.cancel') }}</el-button>
			<el-button type="primary" :loading="saving" @click="submit">{{ $t('common.save') }}</el-button>
		</template>
	</el-drawer>
</template>

<script>
import { resolveField, resolveView } from '@/locales/helper';

// 抽屉只被 /eXenterprise/user/manage 引用 → 共用该页命名空间
const PAGE_NAMESPACE = 'eXenterprise.user.manage';
// 实体取抽屉实际调用的接口：$API.system.enterpriseUser.*
const ENTITY = 'enterpriseUser';

const emptyForm = () => ({ id: null, custName: '', custContact: '', custPhone: '', remark: '' });

export default {
	name: 'SourceSaveDrawer',
	emits: ['success', 'closed'],
	data() {
		return {
			visible: false,
			sourceType: 'LEAD',
			saving: false,
			form: emptyForm()
		};
	},
	computed: {
		isLead() {
			return this.sourceType === 'LEAD';
		},
		// 校验文案必须走 computed：data() 只在初始化时求值一次
		rules() {
			return {
				custName: [{ required: true, message: this.page('saveDrawer.ruleCustName'), trigger: 'blur' }],
				custContact: [{ required: true, message: this.page('saveDrawer.ruleCustContact'), trigger: 'blur' }],
				custPhone: [
					{ required: true, message: this.page('saveDrawer.ruleCustPhone'), trigger: 'blur' },
					{ pattern: /^1[3-9]\d{9}$/, message: this.page('saveDrawer.ruleCustPhoneFormat'), trigger: 'blur' }
				]
			};
		},
		titleText() {
			if (this.isLead) {
				return this.form.id ? this.page('saveDrawer.titleEditLead') : this.page('saveDrawer.titleCreateLead');
			}
			return this.form.id ? this.page('saveDrawer.titleEditRegister') : this.page('saveDrawer.titleCreateRegister');
		}
	},
	methods: {
		field(key) {
			return resolveField(this, ENTITY, key);
		},
		page(key, params) {
			return resolveView(this, PAGE_NAMESPACE, key, params);
		},
		async submit() {
			await this.$refs.form.validate();
			this.saving = true;
			try {
				const response = await this.$API.system.enterpriseUser.save(this.form);
				if (!response || response.code !== 200) {
					// 标准提示一律取 common.*，页面层不写「保存成功 / 保存失败」
					this.$message.error((response && response.message) || this.$t('common.saveFailed'));
					return;
				}
				this.$message.success(this.$t('common.saveSuccess'));
				this.$emit('success');
				this.visible = false;
			} finally {
				this.saving = false;
			}
		},
		handleClosed() {
			this.form = emptyForm();
			this.$refs.form && this.$refs.form.clearValidate();
			this.$emit('closed');
		}
	}
};
</script>
