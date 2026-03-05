# 🏢 Real Estate Backend - باكند موقع العقارات

نظام متكامل لإدارة العقارات مع الذكاء الاصطناعي

## 🚀 المميزات

### 1. إدارة العقارات
- إضافة وتعديل وحذف العقارات
- البحث المتقدم والفلترة
- رفع وإدارة الصور
- دعم البيع والإيجار

### 2. الذكاء الاصطناعي (DeepSeek)
- اقتراحات ذكية للعقارات
- توليد أوصاف تلقائية
- تحليل تفضيلات المستخدمين
- تقدير الأسعار

### 3. نظام الحجز والواتساب
- حجز المواعيد
- إرسال رسائل واتساب تلقائية
- إدارة الحجوزات

### 4. الإحصائيات والتحليلات
- إحصائيات العقارات
- تحليل المناطق الشائعة
- تقارير شاملة

### 5. لوحة الأدمن
- إدارة المستخدمين
- مراقبة النظام
- الإحصائيات المتقدمة

## 📋 المتطلبات

- Node.js 18+
- Firebase Account
- Cloudinary Account
- DeepSeek API Key

## 🔧 التثبيت

### 1. استنساخ المشروع
```bash
git clone <repository-url>
cd real-estate-backend
```

### 2. تثبيت المكتبات
```bash
npm install
```

### 3. إعداد المتغيرات البيئية
انسخ ملف `.env.example` إلى `.env` وقم بتعبئة القيم:

```bash
cp .env.example .env
```

قم بتعديل `.env`:
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=your-service-account@project.iam.gserviceaccount.com

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# DeepSeek AI Configuration
DEEPSEEK_API_KEY=your-deepseek-api-key
DEEPSEEK_BASE_URL=https://api.deepseek.com/v1

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Admin Configuration
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your-secure-password
```

### 4. إعداد Firebase
1. أنشئ مشروع في [Firebase Console](https://console.firebase.google.com/)
2. فعّل Firestore Database
3. أنشئ Service Account وحمّل ملف JSON
4. انسخ القيم إلى `.env`

### 5. إعداد Cloudinary
1. أنشئ حساب في [Cloudinary](https://cloudinary.com/)
2. احصل على Cloud Name, API Key, API Secret
3. انسخ القيم إلى `.env`

### 6. إعداد DeepSeek
1. احصل على API Key من [DeepSeek](https://platform.deepseek.com/)
2. انسخ القيمة إلى `.env`

## 🏃 التشغيل

### Development Mode
```bash
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

## 📁 هيكل المشروع

```
src/
├── config/          # إعدادات Firebase و Cloudinary
├── middleware/      # Middleware (Auth, Upload, Error Handler)
├── routes/          # API Routes
├── services/        # Business Logic
│   ├── adminService.ts
│   ├── aiService.ts
│   ├── analyticsService.ts
│   ├── authService.ts
│   ├── bookingService.ts
│   ├── cacheService.ts
│   ├── database.ts
│   ├── deepseekClient.ts
│   ├── imageProcessing.ts
│   ├── imageStorage.ts
│   ├── propertyService.ts
│   └── systemIntegration.ts
├── types/           # TypeScript Types
├── utils/           # Utilities (Logger, Validation)
└── index.ts         # Entry Point
```

## 🔌 API Endpoints

### Properties
- `GET /api/properties` - جلب جميع العقارات
- `GET /api/properties/:id` - جلب عقار محدد
- `POST /api/properties` - إضافة عقار جديد
- `PUT /api/properties/:id` - تحديث عقار
- `DELETE /api/properties/:id` - حذف عقار
- `POST /api/properties/search` - البحث المتقدم
- `POST /api/properties/smart-search` - البحث الذكي بالـ AI

### AI Features
- `POST /api/ai/suggestions` - الحصول على اقتراحات ذكية
- `POST /api/ai/analyze-preferences` - تحليل تفضيلات المستخدم

### Bookings
- `POST /api/bookings` - إنشاء حجز
- `GET /api/bookings/:id` - جلب حجز محدد

### Analytics
- `GET /api/analytics/properties` - إحصائيات العقارات
- `GET /api/analytics/popular-areas` - المناطق الشائعة
- `GET /api/analytics/report` - تقرير شامل

### Admin
- `POST /api/admin/login` - تسجيل دخول الأدمن
- `GET /api/admin/stats` - إحصائيات النظام
- `PUT /api/admin/username` - تحديث اسم المستخدم
- `PUT /api/admin/password` - تحديث كلمة المرور

### Health Check
- `GET /health` - فحص صحة النظام
- `GET /` - معلومات API

## 🐳 Docker

### بناء الصورة
```bash
docker build -t real-estate-backend .
```

### تشغيل Container
```bash
docker run -p 3000:3000 --env-file .env real-estate-backend
```

### Docker Compose
```bash
docker-compose up -d
```

## 📝 Scripts

- `npm run build` - بناء المشروع
- `npm start` - تشغيل Production
- `npm run dev` - تشغيل Development
- `npm run lint` - فحص الكود
- `npm run lint:fix` - إصلاح مشاكل الكود

## 🔒 الأمان

- JWT Authentication
- Helmet.js للحماية
- CORS Configuration
- Input Validation
- Rate Limiting
- Secure Headers

## 📊 Logging

يستخدم المشروع Winston للـ logging:
- `logs/combined.log` - جميع اللوجات
- `logs/error.log` - الأخطاء فقط

## 🤝 المساهمة

المساهمات مرحب بها! يرجى:
1. Fork المشروع
2. إنشاء Branch جديد
3. Commit التغييرات
4. Push إلى Branch
5. فتح Pull Request

## 📄 الترخيص

MIT License

## 📞 الدعم

للدعم والاستفسارات، يرجى فتح Issue في GitHub.

---

Made with ❤️ for Real Estate Management
