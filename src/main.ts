import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { initLocale } from './i18n'

// 先定语言再挂载，避免 <html lang> 与页面标题出现中文闪烁
initLocale()

createApp(App).mount('#app')
