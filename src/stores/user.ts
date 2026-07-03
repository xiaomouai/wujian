import { reactive } from 'vue'

export interface CurrentUser {
  id: string
  name: string
  department?: string
}

const state = reactive<CurrentUser>({
  id: 'user_guanliyuan',
  name: '关丽园',
  department: '儿科门诊',
})

export function useUserStore() {
  return {
    state,
  }
}
