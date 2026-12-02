SCHULIO – YENİ ARAYÜZ PAKETİ

İÇİNDEKİLER
- index.html: sayfa iskeleti
- style.css: yeni IServ-esintili arayüz ve mobil görünüm
- app.js: Supabase giriş/çıkış, okul oluşturma ve sayfa yönlendirmeleri
- manifest.webmanifest + sw.js: PWA temel dosyaları
- logo.svg: Schulio simgesi

KURULUM
1. ZIP dosyasını bilgisayarına çıkar.
2. İçindeki dosyaları GitHub'daki sch toproot yerine (index.html, style.css, app.js vb. ile aynı klasöre) yükle ve eskilerinin üzerine yaz.
3. Netlify GitHub'a bağlıysa yeni deploy otomatik başlar.
4. Siteyi açıp Ctrl+F5 yap. Telefonda ana ekrana eklemek için Safari/Chrome paylaşım/menü seçeneğini kullan.

ÖNEMLİ
- Mevcut Supabase proje URL'si ve publishable key app.js içinde tutulmuştur. Publishable key tarayıcıda kullanılmak içindir; service_role/secret key eklemeyin.
- Bu sürüm giriş/çıkış, kullanıcı profilini okuma, okul bilgisini okuma ve create_my_school RPC çağrısını kullanır.
- Messenger, E-Mail, Dateien, Stundenplan, Klassenbuch ve Abwesenheiten sayfaları şu an arayüz/iskelet durumundadır. Bu modüller henüz mesaj, e-posta veya kayıt saklamaz. Bunun için ek Supabase tabloları, RLS politikaları ve bazı modüllerde sunucu/servis bağlantısı gerekir.
- Admin ekranı şu an yalnızca profiles.role = 'principal' olan kullanıcıya gösterilir. Gerçek yetki güvenliği sadece arayüzle sağlanamaz; Supabase RLS ve güvenli sunucu işlevleri kurulmalıdır.
- Gerçek öğrenci/çocuk verilerini bu prototipte kullanmayın.
