import { createApp } from 'vue';
import App from './renderer/App.vue';
import './renderer/styles/main.css';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';
import './renderer/styles/main.css';

createApp(App).use(ElementPlus, { locale: zhCn }).mount('#app');