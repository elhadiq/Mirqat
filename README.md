# مرقاة فيبوناتشي — لعبة أسئلة علمية

15 درجة، نقاط تتبع فيبوناتشي (100، 200، 300، 500 … 98 700)، محطتان آمنتان عند 5 و10،
ثلاث وسائل مساعدة (حذف خيارين، تلميح، تبديل السؤال)، انسحاب، مؤقت اختياري. عند الخطأ يظهر الحل المفصل.

## الملفات
- `questions.json` بنك الأسئلة (88 سؤالا). المستوى `tier` من 1 إلى 5: الدرجات 1–3 من المستوى 1، 4–6 من المستوى 2، إلخ.
  لكل سؤال: `id`، `tier`، `field` (المجال)، `q`، `options` (4)، `answer` (رقم الخيار الصحيح، من 0)، `hint`، `explain` (شرح قصير)، `solution` (خطوات الحل المفصل).
  اللعبة تخلط ترتيب الخيارات في كل مرة، فيمكن وضع الخيار الصحيح في أي موضع.
- `src/` الصفحة (index.html, style.css, app.js) والخط Noto Naskh Arabic (رخصة OFL).
- `build.py` يبني `dist/index.html` (ملف واحد يعمل دون أنترنيت) وينسخه إلى تطبيق أندرويد.
- `android/` غلاف WebView؛ `bash android/build-apk.sh` ينتج `android/build/mirqat.apk`.
- `tools/verify.py` يتحقق حسابيا من كل جواب (عدّ شامل، حساب دقيق أو محاكاة).
- `tools/play-test.js` يلعب جولات آلية ويتحقق من القواعد (يحتاج jsdom).

## إضافة أسئلة
أضف عناصر إلى `questions.json`، ثم: `python3 build.py && bash android/build-apk.sh`.
يُستحسن إضافة فحص للسؤال في `tools/verify.py` إن كان قابلا للحساب.

## اللعب والتحميل
- العب في المتصفح: https://elhadiq.github.io/Mirqat/
- تطبيق أندرويد: [download/mirqat.apk](download/mirqat.apk)

الخط Noto Naskh Arabic تحت رخصة SIL OFL (src/fonts/LICENSE-OFL.txt).
