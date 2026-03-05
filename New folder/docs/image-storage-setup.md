# إعداد تخزين الصور باستخدام Cloudinary

## نظرة عامة

تم تنفيذ نظام تخزين الصور باستخدام Cloudinary بدلاً من Firebase Storage لتوفير التكلفة. يوفر Cloudinary حتى 25GB مجاناً مع ميزات متقدمة لمعالجة الصور.

## المكونات المنفذة

### 1. تكوين Cloudinary (`src/config/cloudinary.ts`)
- إعداد اتصال Cloudinary مع المتغيرات البيئية
- اختبار الاتصال
- خيارات الرفع والحذف المحسنة

### 2. خدمة معالجة الصور (`src/services/imageProcessing.ts`)
- معالجة الصور باستخدام Sharp
- تحسين الجودة والحجم
- إنشاء أحجام متعددة للصور المتجاوبة
- التحقق من صحة الصور

### 3. خدمة تخزين الصور (`src/services/imageStorage.ts`)
- رفع الصور إلى Cloudinary
- حذف الصور
- إنشاء روابط محسنة
- إدارة صور العقارات

### 4. وسطاء رفع الملفات (`src/middleware/upload.ts`)
- معالجة رفع الملفات باستخدام Multer
- التحقق من نوع وحجم الملفات
- معالجة الأخطاء

### 5. واجهات برمجية للصور (`src/routes/images.ts`)
- رفع الصور المتعددة
- حذف الصور
- فحص صحة الخدمة
- إنشاء روابط محسنة

## الميزات المنفذة

### معالجة الصور
- ✅ ضغط وتحسين الصور تلقائياً
- ✅ إنشاء أحجام متعددة (thumbnail, medium, large)
- ✅ دعم تنسيقات JPEG, PNG, WebP
- ✅ تحويل إلى WebP للضغط الأفضل
- ✅ استخراج الألوان المهيمنة

### التحقق والأمان
- ✅ التحقق من نوع الملف
- ✅ فحص حجم الملف (حد أقصى 5MB)
- ✅ التحقق من أبعاد الصورة
- ✅ حد أقصى 10 صور لكل عقار

### التخزين والإدارة
- ✅ رفع إلى Cloudinary مع تنظيم المجلدات
- ✅ إنشاء روابط محسنة مع تحويلات
- ✅ حذف الصور مع التنظيف
- ✅ معالجة الأخطاء الشاملة

## متغيرات البيئة المطلوبة

```env
# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Image Processing
MAX_IMAGE_SIZE=5242880  # 5MB
IMAGE_QUALITY=80
```

## استخدام الواجهات البرمجية

### رفع الصور
```bash
POST /api/images/upload
Content-Type: multipart/form-data

# رفع صور متعددة
curl -X POST http://localhost:3000/api/images/upload \
  -F "images=@image1.jpg" \
  -F "images=@image2.jpg"
```

### حذف صورة
```bash
DELETE /api/images/:publicId

curl -X DELETE http://localhost:3000/api/images/real-estate%2Fproperties%2Ftest-123
```

### فحص صحة الخدمة
```bash
GET /api/images/health

curl http://localhost:3000/api/images/health
```

### إنشاء رابط محسن
```bash
GET /api/images/optimize/:publicId?width=800&height=600&quality=80

curl "http://localhost:3000/api/images/optimize/real-estate%2Fproperties%2Ftest-123?width=800&height=600"
```

## الاختبارات

تم إنشاء اختبارات شاملة في `src/services/imageStorage.test.ts`:
- اختبار تهيئة الخدمة
- اختبار اتصال Cloudinary
- اختبار معالجة الصور
- اختبار التحقق من الملفات
- اختبار رفع الصور
- اختبار إنشاء الروابط

## الحالة الحالية

✅ **مكتمل**: تم تنفيذ جميع المكونات الأساسية لتخزين الصور
✅ **مختبر**: الخدمة تعمل بنجاح مع Cloudinary
✅ **موثق**: تم توثيق جميع الواجهات والاستخدامات

## الخطوات التالية

1. دمج خدمة الصور مع خدمة العقارات (المهمة القادمة)
2. إضافة اختبارات تكامل مع العقارات
3. تحسين معالجة الأخطاء
4. إضافة ميزات متقدمة (watermark, filters)

## ملاحظات التطوير

- استخدام Cloudinary بدلاً من Firebase Storage يوفر 25GB مجاناً
- معالجة الصور تتم محلياً باستخدام Sharp قبل الرفع
- الصور تُحفظ في مجلدات منظمة حسب العقار
- إنشاء أحجام متعددة تلقائياً للاستجابة
- دعم كامل للتحقق من الأمان والجودة