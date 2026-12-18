
import {
  createRouter,
  createWebHistory,
} from 'vue-router'

import AppLayout from '../layouts/AppLayout.vue'
import { getUser, isAuthenticated } from '../utils/auth'
import { getRoleId, ROLE_IDS } from '../utils/permissions'

const LoginView = () => import('../views/LoginView.vue')
const StudentRegisterView = () => import('../views/StudentRegisterView.vue')
const ForgotPasswordView = () => import('../views/ForgotPasswordView.vue')
const ResetPasswordView = () => import('../views/ResetPasswordView.vue')
const DashboardView = () => import('../views/DashboardView.vue')
const StudentsView = () => import('../views/StudentsView.vue')
const TeachersView = () => import('../views/TeachersView.vue')
const SubjectsView = () => import('../views/SubjectsView.vue')
const ClassesView = () => import('../views/ClassesView.vue')
const ScoresView = () => import('../views/ScoresView.vue')
const ReportView = () => import('../views/ReportView.vue')
const AnalyticsView = () => import('../views/AnalyticsView.vue')
const SettingsView = () => import('../views/SettingsView.vue')
const AttendanceView = () => import('../views/AttendanceView.vue')
const ScheduleView = () => import('../views/ScheduleView.vue')
const CheckInView = () => import('../views/CheckInView.vue')
const UsersView = () => import('../views/UsersView.vue')
const CoursesView = () => import('../views/CoursesView.vue')
const AssessmentsView = () => import('../views/AssessmentsView.vue')
const MyLearningView = () => import('../views/MyLearningView.vue')
const MyResultsView = () => import('../views/MyResultsView.vue')
const HelpHubView = () => import('../views/HelpHubView.vue')
const StudentSpinView = () => import('../views/StudentSpinView.vue')
const AnnouncementsView = () => import('../views/AnnouncementsView.vue')
const NotificationsView = () => import('../views/NotificationsView.vue')
const NotFoundView = () => import('../views/NotFoundView.vue')

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginView,
    meta: {
      public: true,
      titleKey: 'topbar.pages.login',
    },
  },
  {
    path: '/register-student',
    name: 'student-register',
    component: StudentRegisterView,
    meta: {
      public: true,
      titleKey: 'topbar.pages.studentRegister',
    },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: ForgotPasswordView,
    meta: {
      public: true,
      title: 'Forgot password',
    },
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: ResetPasswordView,
    meta: {
      public: true,
      title: 'Reset password',
    },
  },
  {
    path: '/',
    component: AppLayout,
    // Guests land on the public website; students start in their learning
    // space while staff land on the dashboard.
    redirect: () => {
      if (!isAuthenticated()) return '/login'
      return getRoleId(getUser()) === ROLE_IDS.STUDENT
        ? '/my-learning'
        : '/dashboard'
    },
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: DashboardView,
        meta: {
          titleKey: 'topbar.pages.dashboard',
        },
      },

      {
        path: 'students',
        name: 'students',
        component: StudentsView,
        meta: {
          titleKey: 'topbar.pages.students',
        },

      },

      {
        path: 'teachers',
        name: 'teachers',
        component: TeachersView,
        meta: {
          titleKey: 'topbar.pages.teachers',
        },
      },

      {
        path: 'subjects',
        name: 'subjects',
        component: SubjectsView,
        meta: {
          titleKey: 'topbar.pages.subjects',
        },
      },

      {
        path: 'classes',
        name: 'classes',
        component: ClassesView,
        meta: {
          titleKey: 'topbar.pages.classes',
        },
      },

      {
        path: 'attendance',
        name: 'attendance',
        component: AttendanceView,
        meta: {
          titleKey: 'topbar.pages.attendance',
        },
      },

      {
        path: 'schedule',
        name: 'schedule',
        component: ScheduleView,
        meta: {
          titleKey: 'topbar.pages.schedule',
        },
      },

      {
        path: 'scores',
        name: 'scores',
        component: ScoresView,
        meta: {
          titleKey: 'topbar.pages.scores',
        },
      },

      {
        path: 'report',
        name: 'report',
        component: ReportView,
        meta: {
          titleKey: 'topbar.pages.report',
        },
      },

      {
        path: 'analytics',
        name: 'analytics',
        component: AnalyticsView,
        meta: {
          titleKey: 'topbar.pages.analytics',
        },
      },

      {
        path: 'settings',
        name: 'settings',
        component: SettingsView,
        meta: {
          titleKey: 'topbar.pages.settings',
        },
      },

      {
        path: 'courses',
        name: 'courses',
        component: CoursesView,
        meta: {
          titleKey: 'topbar.pages.courses',
          roles: [ROLE_IDS.ADMIN, ROLE_IDS.TEACHER, ROLE_IDS.HEAD_TEACHER],
        },
      },

      {
        path: 'assessments',
        name: 'assessments',
        component: AssessmentsView,
        meta: {
          titleKey: 'topbar.pages.assessments',
          roles: [ROLE_IDS.ADMIN, ROLE_IDS.HEAD_TEACHER, ROLE_IDS.TEACHER],
        },
      },

      {
        path: 'my-learning',
        name: 'my-learning',
        component: MyLearningView,
        meta: {
          titleKey: 'topbar.pages.myLearning',
          roles: [ROLE_IDS.STUDENT],
        },
      },
      {
        path: 'my-results',
        name: 'my-results',
        component: MyResultsView,
        meta: {
          titleKey: 'topbar.pages.myResults',
          roles: [ROLE_IDS.STUDENT],
        },
      },

      {
        path: 'help-hub',
        name: 'help-hub',
        component: HelpHubView,
        meta: {
          titleKey: 'topbar.pages.helpHub',
          roles: [
            ROLE_IDS.ADMIN,
            ROLE_IDS.TEACHER,
            ROLE_IDS.HEAD_TEACHER,
            ROLE_IDS.STUDENT,
          ],
        },
      },

      {
        path: 'announcements',
        name: 'announcements',
        component: AnnouncementsView,
        meta: {
          titleKey: 'topbar.pages.announcements',
          roles: [
            ROLE_IDS.ADMIN,
            ROLE_IDS.TEACHER,
            ROLE_IDS.STAFF,
            ROLE_IDS.HEAD_TEACHER,
            ROLE_IDS.STUDENT,
          ],
        },
      },

      {
        path: 'notifications',
        name: 'notifications',
        component: NotificationsView,
        meta: {
          titleKey: 'topbar.pages.notifications',
          roles: [
            ROLE_IDS.ADMIN,
            ROLE_IDS.TEACHER,
            ROLE_IDS.STAFF,
            ROLE_IDS.HEAD_TEACHER,
            ROLE_IDS.STUDENT,
          ],
        },
      },

      {
        path: 'student-spin',
        name: 'student-spin',
        component: StudentSpinView,
        meta: {
          titleKey: 'topbar.pages.studentSpin',
          roles: [ROLE_IDS.ADMIN, ROLE_IDS.TEACHER, ROLE_IDS.HEAD_TEACHER],
        },
      },

      {
        path: 'users',
        name: 'users',
        component: UsersView,
        meta: {
          titleKey: 'topbar.pages.users',
          roles: [ROLE_IDS.ADMIN],
        },
      },

    ],

  },

  // Compact link used by printed QR codes. Keeping the payload short makes the
  // QR pattern much simpler to scan; the full ?class=&subjectId= form below is
  // still supported for older codes.
  {
    path: '/c/:classId/:subjectId?',
    name: 'check-in-compact',
    component: CheckInView,
    meta: {
      public: true,
      titleKey: 'topbar.pages.checkIn',
    },
  },
  {
    path: '/check-in',
    name: 'check-in',
    component: CheckInView,
    meta: {
      public: true,
      titleKey: 'topbar.pages.checkIn',
    },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: NotFoundView,
    meta: {
      public: true,
      titleKey: 'notFound.title',
    },
  },

]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to) {
    // Keep anchors such as /welcome#features working.
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }

    return {
      top: 0,
    }
  },
})

router.beforeEach((to) => {
  const authenticated = isAuthenticated()

  if (to.meta?.public) {
    // Already signed in? Skip the login screen.
    if (authenticated && to.name === 'login') {
      return {
        name:
          getRoleId(getUser()) === ROLE_IDS.STUDENT
            ? 'my-learning'
            : 'dashboard',
      }
    }

    return true
  }

  if (!authenticated) {
    return {
      name: 'login',
      query: {
        redirect: to.fullPath,
      },
    }
  }

  // Role-restricted pages redirect to the user's home page. The API enforces
  // the same rules server-side.
  if (to.meta?.roles) {
    const roleId = getRoleId(getUser())

    if (!to.meta.roles.includes(roleId)) {
      return {
        name: roleId === ROLE_IDS.STUDENT ? 'my-learning' : 'dashboard',
      }
    }
  }

  // Students only get the learning space; other private pages are staff tools.
  const STUDENT_PAGES = ['my-learning', 'my-results', 'announcements', 'notifications', 'help-hub']

  if (
    getRoleId(getUser()) === ROLE_IDS.STUDENT &&
    !STUDENT_PAGES.includes(to.name)
  ) {
    return { name: 'my-learning' }
  }

  return true
})

export default router
