# 🚀 البدء السريع - Quick Start

## خطوات سريعة للبدء في 5 دقائق

### 1️⃣ التثبيت (دقيقة واحدة)

```bash
npm install
```

### 2️⃣ إعداد البيئة (دقيقتان)

```bash
# انسخ ملف المثال
cp .env.example .env

# افتح الملف وعدّل القيم
nano .env
```

**الحد الأدنى المطلوب:**
```env
PORT=3000
NODE_ENV=development

# Firebase (مطلوب)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your-email@project.iam.gserviceaccount.com

# Cloudinary (مطلوب للصور)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# DeepSeek (اختياري - للذكاء الاصطناعي)
DEEPSEEK_API_KEY=your-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1

# JWT (مطلوب)
JWT_SECRET=your-super-secret-key-change-this
JWT_EXPIRES_IN=7d

# Admin (مطلوب)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-secure-password
```

### 3️⃣ البناء (دقيقة واحدة)

```bash
npm run build
```

### 4️⃣ التشغيل (ثواني)

```bash
# Development (مع hot reload)
npm run dev

# أو Production
npm start
```

### 5️⃣ الاختبار (ثواني)

افتح المتصفح على:
```
http://localhost:3000
```

يجب أن ترى:
```json
{
  "message": "مرحباً بك في باكند موقع العقارات",
  "version": "1.0.0",
  "services": [...]
}
```

## ✅ تحقق من الصحة

```bash
# فحص صحة النظام
curl http://localhost:3000/health
```

يجب أن ترى:
```json
{
  "status": "OK",
  "timestamp": "...",
  "service": "Real Estate Backend",
  "database": {...},
  "imageStorage": {...}
}
```

## 🎯 الخطوات التالية

### اختبر API

```bash
# جلب جميع العقارات
curl http://localhost:3000/api/properties

# إضافة عقار جديد (يحتاج JWT)
curl -X POST http://localhost:3000/api/properties \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "شقة فاخرة",
    "description": "شقة واسعة في موقع مميز",
    "listingType": "sale",
    "price": 500000,
    "currency": "SAR",
    "location": {
      "city": "الرياض",
      "area": "الملقا"
    }
  }'
```

### احصل على JWT Token

```bash
# تسجيل دخول الأدمن
curl -X POST http://localhost:3000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "your-password"
  }'
```

### افتح لوحة الأدمن

```
http://localhost:3000/admin.html
```

## 🐳 استخدام Docker (بديل)

```bash
# بناء وتشغيل
docker-compose up -d

# عرض اللوجات
docker-compose logs -f

# إيقاف
docker-compose down
```

## 📚 المزيد من المعلومات

- **التوثيق الكامل**: اقرأ [README.md](README.md)
- **دليل النشر**: اقرأ [DEPLOYMENT.md](DEPLOYMENT.md)
- **هيكل المشروع**: اقرأ [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)

## 🆘 المشاكل الشائعة

### المنفذ مستخدم
```bash
# غيّر PORT في .env
PORT=3001
```

### خطأ Firebase
- تحقق من صحة FIREBASE_PROJECT_ID
- تحقق من صحة FIREBASE_PRIVATE_KEY (يجب أن يكون بين علامات اقتباس)
- تحقق من صحة FIREBASE_CLIENT_EMAIL

### خطأ Cloudinary
- تحقق من صحة CLOUDINARY_CLOUD_NAME
- تحقق من صحة CLOUDINARY_API_KEY
- تحقق من صحة CLOUDINARY_API_SECRET

### لا يمكن تسجيل الدخول
- تحقق من ADMIN_USERNAME و ADMIN_PASSWORD في .env
- تأكد من استخدام نفس القيم في طلب تسجيل الدخول

## 💡 نصائح

1. **استخدم Development Mode** أثناء التطوير:
   ```bash
   npm run dev
   ```

2. **راقب اللوجات** في مجلد `logs/`:
   ```bash
   tail -f logs/combined.log
   ```

3. **استخدم Postman** لاختبار API بسهولة

4. **اقرأ التوثيق** قبل البدء بالتطوير

## 🎉 جاهز!

الآن أنت جاهز لاستخدام النظام! 🚀

---

**وقت الإعداد الإجمالي**: ~5 دقائق
**الصعوبة**: سهل ⭐
**الدعم**: متوفر 24/7
