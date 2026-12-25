<template>
  <main class="account-page">
    <header class="flex items-center justify-between gap-2">
      <RouterLink to="/login" class="flex"><AppBrand /></RouterLink>
      <LanguageSwitcher />
    </header>
    <section class="account-panel" :class="{ wide }">
      <h1>{{ title }}</h1>
      <p class="account-description">{{ subtitle }}</p>
      <slot />
    </section>
  </main>
</template>

<script setup>
import AppBrand from './AppBrand.vue'
import LanguageSwitcher from './LanguageSwitcher.vue'

defineProps({ title: String, subtitle: String, wide: Boolean })
</script>

<style>
.account-page {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  padding: 24px clamp(16px, 4vw, 72px) 80px;
  gap: 30px;
  color: #17203b;
  background: url('../assets/campus.svg') center bottom / 100% auto no-repeat,
              linear-gradient(#eef2ff, #f8faff 55%, #eff2ff);
}
.account-panel {
  width: min(100%, 452px);
  margin: auto;
  padding: 36px 38px 30px;
  border: 1px solid #e1e6f3;
  border-radius: 22px;
  background: white;
  box-shadow: 0 16px 55px -22px #303a802e, 0 3px 8px #303a8006;
  font-size: 14px;
}
.account-panel.wide { width: min(100%, 610px); }
.account-panel h1 { font-size: 28px; font-weight: 750; letter-spacing: -.035em; line-height: 1.3; }
.locale-km .account-panel h1 { letter-spacing: normal; font-size: 24px; }
.account-description { margin: 7px 0 26px; color: #596780; }
.account-panel form, .account-panel fieldset { display: grid; gap: 18px; }
.account-panel fieldset { min-width: 0; gap: 14px; }
.account-panel legend { font-weight: 700; font-size: 16px; margin-bottom: 10px; }
.account-panel fieldset + fieldset { border-top: 1px solid #e7eaf2; padding-top: 14px; }
.account-panel fieldset + fieldset legend { float: left; width: 100%; margin: 0; }
.account-panel .field-label-row { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; }
.account-panel label { font-weight: 600; color: #334057; }
.account-panel .field-control, .account-panel .auth-input {
  margin-top: 6px;
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  min-height: 46px;
  border: 1px solid #cbd3e2;
  border-radius: 10px;
  padding-left: 13px;
  gap: 10px;
  transition: border-color .15s, box-shadow .15s;
}
.account-panel .field-control:focus-within, .account-panel .auth-input:focus {
  border-color: #6366f1;
  box-shadow: 0 0 0 3px #eef2ff;
  outline: none;
}
.account-panel .field-control.invalid { border-color: #dc3545; }
.account-panel .field-control input { width: 100%; min-width: 0; height: 44px; outline: none; border-radius: 9px; }
.account-panel input::placeholder { color: #69768c; }
.account-panel .field-icon, .account-panel .field-toggle svg { width: 19px; flex: none; color: #69768c; }
.account-panel .field-toggle { display: grid; place-items: center; height: 44px; width: 44px; flex: none; }
.account-panel .remember { display: flex; gap: 9px; align-items: center; font-weight: 500; cursor: pointer; }
.account-panel .remember input { width: 17px; height: 17px; accent-color: #4f46e5; }
.account-panel button[type=submit] {
  background: #4f46e5;
  color: white;
  min-height: 47px;
  border-radius: 10px;
  font-weight: 650;
  font-size: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  box-shadow: 0 3px 6px #3730a322;
}
.account-panel button[type=submit]:hover { background: #4338ca; }
.account-panel button:disabled { opacity: .7; cursor: wait; }
.account-panel .auth-footer { margin-top: 24px; padding-top: 20px; border-top: 1px solid #e7eaf2; color: #556179; text-align: center; }
.account-panel a { font-weight: 600; color: #4338ca; }
.account-panel a:hover { text-decoration: underline; }
.account-panel .field-link, .account-panel .form-hint, .account-panel .slow-hint { font-size: 13px; }
.account-panel .form-hint, .account-panel .slow-hint { color: #596780; }
.account-panel .field-error { margin-top: 5px; color: #b42332; font-size: 13px; }
.account-panel .auth-alert { background: #fff1f2; color: #a51933; padding: 12px; border-radius: 10px; margin-bottom: 18px; }
.account-panel .auth-alert--success { background: #ecfdf5; color: #065f46; }
.account-panel .auth-form { gap: 0; }
.account-panel .auth-input { margin-bottom: 18px; }
@media (min-width: 640px) {
  .account-panel fieldset { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .account-panel legend, .account-panel fieldset:first-child .field:first-of-type { grid-column: 1 / -1; }
}
@media (max-width: 639px) {
  .account-page { padding-top: 16px; gap: 22px; }
  .account-panel { padding: 26px 20px 22px; border-radius: 18px; }
  .account-panel h1 { font-size: 24px; }
  .account-panel input { font-size: 16px; }
}
</style>
