SCHULIO – YENİ ARAYÜZ PAKETİ

BU PAKETTE NELER VAR?
- index.html: yeni Schulio ekran yapısı ve IServ-esintili sol menü
- style.css: modern, mobil uyumlu tasarım
- app.js: Supabase giriş/çıkış, profil/okul yükleme ve sayfa yönlendirmeleri
- manifest.webmanifest + sw.js: PWA temel dosyaları
- logo.svg: Schulio simgesi
- database/fix_create_my_school.sql: okul oluşturma fonksiyonu için principal rolü uyumluluk düzeltmesi

KURULUM
1. ZIP dosyasını bilgisayarına çıkar.
2. GitHub'da Babapiroo422-debug/schulio deposunu aç.
3. ZIP'in içindeki dosyaları deponun ana klasörüne yükle. index.html, style.css ve app.js dosyalarının eskilerinin üzerine yazılmalı. database klasörünü de ekle.
4. Supabase > SQL Editor bölümüne gir. database/fix_create_my_school.sql dosyasını aç, içindeki SQL kodunun tamamını çalıştır.
5. Netlify GitHub'a bağlıysa yeni yayın otomatik başlar. Tamamlanınca siteyi Ctrl+F5 ile yenile.

ÖNEMLİ – GERÇEK DURUM
- Mevcut Supabase proje URL'si ve publishable key app.js içinde bulunur. Publishable key tarayıcıda kullanılmak içindir. service_role veya secret key'i asla tarayıcı koduna koyma.
- Bu sürüm gerçek Supabase oturum açma, profil okuma, okul okuma ve create_my_school RPC çağrısını kullanır.
- Messenger, E-Mail, Dateien, Stundenplan, Klassenbuch ve Abwesenheiten şu an çalışan gezinme ekranları/arayüz iskeletleridir; henüz mesaj, e-posta, dosya, ders programı veya devamsızlık kayıtlarını veritabanına kaydetmez.
- E-Mail için ayrıca bir posta servisi gerekir. Kullanıcı oluşturma ve rollerin güvenliği için sunucu tarafı Edge Function/RLS kuralları gerekir.
- Yönetim menüsü arayüzde principal rolüne gösterilir; gerçek güvenlik yalnızca arayüzle sağlanamaz. Gerçek okul verileri eklemeden önce Supabase RLS ve sunucu tarafı yetkilendirme kurulmalıdır.
- Gerçek öğrenci/çocuk verilerini bu prototipte kullanma.
