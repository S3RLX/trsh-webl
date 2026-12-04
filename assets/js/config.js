/* ==========================================================
   TRSH — konfigurasi Supabase
   Isi dua nilai di bawah dari:
   Supabase Dashboard → Project Settings → API (atau "API Keys")
   - SUPABASE_URL       : Project URL  (https://xxxx.supabase.co)
   - SUPABASE_ANON_KEY  : anon / publishable key
   Kunci anon AMAN dipublikasikan — keamanan dijaga oleh RLS (lihat supabase/schema.sql).
   JANGAN PERNAH menaruh service_role / secret key di file ini.
   Kosongkan keduanya untuk kembali ke mode lokal (localStorage).
   ========================================================== */
window.TRSH_CONFIG = {
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',
  BUCKET: 'product-images',
  FONT_BUCKET: 'store-fonts',
};
