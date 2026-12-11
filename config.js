/* إعدادات الموقع — عدل هذا الملف فقط عند الربط مع Firebase
   1) الصق إعدادات مشروع Firebase في firebase (من Project settings > Your apps > Web app)
   2) ضع بريدك في adminEmails ليكون لك لوحة الموافقة على الطلاب
   ما دام apiKey فارغا يعمل الموقع في «وضع المعاينة» على جهازك فقط. */
window.APP_CONFIG = {
  appName: 'عالم المايك',
  designer: 'أنس أبو سنينة',
  adminEmails: ['ضع-بريدك-هنا@example.com'],
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  }
};
