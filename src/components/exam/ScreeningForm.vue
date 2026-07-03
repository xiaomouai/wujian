<script setup lang="ts">
import { computed, watch } from 'vue'
import type { ScreeningField } from '../../types/exam'
import { calcBmi, groupScreeningFields } from '../../utils/screening'

const fields = defineModel<ScreeningField[]>('fields', { required: true })

const groups = computed(() => groupScreeningFields(fields.value))

const height = computed(() => Number(fields.value.find((f) => f.key === 'height')?.value))
const weight = computed(() => Number(fields.value.find((f) => f.key === 'weight')?.value))

watch([height, weight], ([h, w]) => {
  if (h && w) {
    const bmiField = fields.value.find((f) => f.key === 'bmi')
    if (bmiField) bmiField.value = calcBmi(h, w)
  }
})

function fieldSpan(field: ScreeningField) {
  return field.span ?? 6
}

function fieldPrecision(field: ScreeningField) {
  return field.precision ?? (field.key.includes('Vision') || field.key === 'bmi' ? 1 : 0)
}

function fieldStep(field: ScreeningField) {
  return field.step ?? (field.key.includes('Vision') ? 0.1 : 1)
}

function fieldMin(field: ScreeningField) {
  if (field.key.includes('Sphere') || field.key.includes('Cylinder')) return -10
  return 0
}
</script>

<template>
  <div class="screening-form">
    <section v-for="group in groups" :key="group.category" class="screening-section">
      <div class="section-header">
        <span class="section-title">{{ group.title }}</span>
      </div>

      <el-form label-position="top" class="section-form" size="small">
        <el-row :gutter="12">
          <el-col v-for="field in group.fields" :key="field.key" :span="fieldSpan(field)">
            <el-form-item :label="field.label" class="compact-item">
              <el-input-number
                v-if="field.type === 'number'"
                v-model="field.value as number"
                :min="fieldMin(field)"
                :precision="fieldPrecision(field)"
                :step="fieldStep(field)"
                :disabled="field.readonly"
                controls-position="right"
                size="small"
                style="width: 100%"
              />
              <el-select
                v-else-if="field.type === 'select'"
                v-model="field.value as string"
                size="small"
                style="width: 100%"
              >
                <el-option
                  v-for="opt in field.options"
                  :key="opt.value"
                  :label="opt.label"
                  :value="opt.value"
                />
              </el-select>
              <el-input
                v-else
                v-model="field.value as string"
                size="small"
                :placeholder="field.key === 'bloodPressure' ? '如 120/80' : '请输入'"
              />
              <span v-if="field.normalRange" class="range-hint">
                {{ field.normalRange }}{{ field.unit ? ` ${field.unit}` : '' }}
              </span>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </section>
  </div>
</template>

<style scoped>
.screening-form {
  padding: 0;
}

.screening-section {
  margin-bottom: 12px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  overflow: hidden;
}

.section-header {
  padding: 8px 12px;
  background: #f5f7fa;
  border-bottom: 1px solid #ebeef5;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  padding-left: 8px;
  border-left: 3px solid #57b9b9;
}

.section-form {
  padding: 10px 12px 2px;
}

.compact-item {
  margin-bottom: 8px;
}

:deep(.compact-item .el-form-item__label) {
  padding-bottom: 2px;
  line-height: 1.2;
  font-size: 13px;
}

:deep(.compact-item .el-form-item__content) {
  line-height: 1.2;
}

.range-hint {
  display: block;
  font-size: 11px;
  color: #909399;
  margin-top: 2px;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
