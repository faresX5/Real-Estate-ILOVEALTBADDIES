# دليل البدء السريع | Quick Start Guide

## 🚀 تشغيل المشروع في 5 دقائق

### المتطلبات الأساسية
- Node.js 18+
- npm أو yarn
- حساب Firebase (مجاني)
- حساب Cloudinary (مجاني)
- مفتاح DeepSeek API

---

## خطوة 1: تثبيت التبعيات

```bash
npm install
```

---

## خطوة 2: إعداد ملف البيئة

انسخ ملف `.env.example` إلى `.env`:

```bash
cp .env.example .env
```

ثم عدّل الملف وأضف القيم المطلوبة:

```env
# Server
PORT=3000
NODE_ENV=development

# Firebase (من Firebase Console)
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your-email@project.iam.gserviceaccount.com

# Cloudinary (من Cloudinary Dashboard)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# DeepSeek AI
DEEPSEEK_API_KEY=your-deepseek-key
DEEPSEEK_BASE_URL=https://api.deepseek.com

# JWT
JWT_SECRET=your-super-secret-key-change-this
JWT_EXPIRES_IN=24h

# API Keys (للوصول الخارجي)
API_KEYS=test-key-1,test-key-2
```

---

## خطوة 3: إعداد Firebase

### 3.1 إنشاء مشروع Firebase
1. اذهب إلى [Firebase Console](https://console.firebase.google.com/)
2. انقر "Add project"
3. أدخل اسم المشروع
4. اتبع الخطوات

### 3.2 تفعيل Firestore
1. في القائمة الجانبية، اختر "Firestore Database"
2. انقر "Create database"
3. اختر "Start in test mode" (للتطوير)
4. اختر الموقع الأقرب لك

### 3.3 الحصول على Service Account Key
1. اذهب إلى Project Settings (⚙️)
2. اختر تبويب "Service accounts"
3. انقر "Generate new private key"
4. احفظ ملف JSON
5. افتح الملف وانسخ القيم إلى `.env`:
   - `project_id` → `FIREBASE_PROJECT_ID`
   - `private_key` → `FIREBASE_PRIVATE_KEY`
   - `client_email` → `FIREBASE_CLIENT_EMAIL`

---

## خطوة 4: إعداد Cloudinary

### 4.1 إنشاء حساب
1. اذهب إلى [Cloudinary](https://cloudinary.com/)
2. سجل حساب مجاني
3. تحقق من البريد الإلكتروني

### 4.2 الحصول على المفاتيح
1. اذهب إلى Dashboard
2. انسخ القيم:
   - Cloud Name → `CLOUDINARY_CLOUD_NAME`
   - API Key → `CLOUDINARY_API_KEY`
   - API Secret → `CLOUDINARY_API_SECRET`

---

## خطوة 5: الحصول على DeepSeek API Key

### 5.1 التسجيل
1. اذهب إلى [DeepSeek](https://www.deepseek.com/)
2. سجل حساب
3. تحقق من البريد الإلكتروني

### 5.2 الحصول على API Key
1. اذهب إلى API Settings
2. انقر "Create API Key"
3. انسخ المفتاح إلى `DEEPSEEK_API_KEY`

---

## خطوة 6: تشغيل المشروع

### للتطوير
```bash
npm run dev
```

### للإنتاج
```bash
npm run build
npm start
```

---

## ✅ التحقق من التشغيل

### 1. افتح المتصفح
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

### 2. فحص الصحة
```
http://localhost:3000/health
```

يجب أن ترى:
```json
{
  "status": "OK",
  "services": {
    "database": "initialized",
    "imageStorage": "initialized",
    "aiService": "initialized"
  }
}
```

---

## 🧪 تشغيل الاختبارات

```bash
npm test
```

**ملاحظة**: الاختبارات تحتاج إلى Firebase credentials صحيحة.

---

## 📝 اختبار الـ APIs

### 1. تسجيل مستخدم جديد
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

### 2. إنشاء عقار
```bash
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
      "area": "الملقا",
      "city": "الرياض",
      "coordinates": {
        "latitude": 24.7136,
        "longitude": 46.6753
      }
    },
    "specifications": {
      "bedrooms": 3,
      "bathrooms": 2,
      "area": 150,
      "propertyType": "apartment",
      "furnished": true
    },
    "features": ["موقف سيارات", "مصعد"],
    "contactInfo": {
      "agentName": "أحمد محمد",
      "phoneNumber": "+966501234567",
      "email": "agent@example.com"
    }
  }'
```

### 3. البحث عن عقارات
```bash
curl -X POST http://localhost:3000/api/properties/search \
  -H "Content-Type: application/json" \
  -d '{
    "priceRange": {
      "min": 300000,
      "max": 700000
    },
    "location": {
      "city": "الرياض"
    },
    "propertyType": "apartment"
  }'
```

---

## 🐛 حل المشاكل الشائعة

### المشكلة: "Database initialization failed"
**الحل**: تأكد من:
- Firebase credentials صحيحة في `.env`
- Firestore مفعّل في Firebase Console
- الاتصال بالإنترنت يعمل

### المشكلة: "Image upload failed"
**الحل**: تأكد من:
- Cloudinary credentials صحيحة
- حساب Cloudinary نشط
- لم تتجاوز حد الاستخدام المجاني

### المشكلة: "AI service not available"
**الحل**: تأكد من:
- DeepSeek API key صحيح
- لديك رصيد كافٍ في حساب DeepSeek
- الاتصال بالإنترنت يعمل

### المشكلة: "Port 3000 already in use"
**الحل**: غيّر PORT في `.env`:
```env
PORT=3001
```

---

## 📚 الخطوات التالية

1. **اقرأ التوثيق الكامل**: `README.md`
2. **راجع التصميم**: `.kiro/specs/real-estate-backend/design.md`
3. **تصفح الكود**: ابدأ من `src/index.ts`
4. **جرب الـ APIs**: استخدم Postman أو curl
5. **اقرأ تقرير الحالة**: `PROJECT_STATUS.md`

---

## 🆘 الدعم

إذا واجهت أي مشكلة:
1. راجع ملف `README.md`
2. راجع ملف `PROJECT_STATUS.md`
3. تحقق من السجلات في `logs/`
4. افتح issue في GitHub

---

## ✨ نصائح مفيدة

### للتطوير
- استخدم `npm run dev` للتطوير (hot reload)
- راقب السجلات في `logs/combined.log`
- استخدم Postman لاختبار الـ APIs

### للإنتاج
- استخدم `NODE_ENV=production`
- فعّل HTTPS
- استخدم قاعدة بيانات production
- فعّل rate limiting
- راقب الأداء

---

**مبروك! 🎉 المشروع يعمل الآن**

للمزيد من المعلومات، راجع `README.md` و `PROJECT_STATUS.md`
