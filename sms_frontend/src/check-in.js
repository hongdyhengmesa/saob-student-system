import { createApp } from 'vue'
import { createRouter, createWebHistory, RouterView } from 'vue-router'
import CheckInView from './views/CheckInView.vue'
import i18n from './i18n'
import './style.css'
import '@fortawesome/fontawesome-free/css/all.min.css'

// The temporary public site has no admin routes, sign-in or session bootstrap.
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', alias: '/check-in', component: CheckInView },
    { path: '/c/:classId/:subjectId', component: CheckInView },
  ],
})
createApp(RouterView).use(i18n).use(router).mount('#app')
