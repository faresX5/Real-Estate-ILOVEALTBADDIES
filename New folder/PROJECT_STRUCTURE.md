# 📁 هيكل المشروع - Project Structure

## نظرة عامة

```
real-estate-backend/
├── src/                    # الكود المصدري
├── dist/                   # الكود المترجم (بعد البناء)
├── logs/                   # ملفات اللوجات
├── public/                 # الملفات العامة
├── scripts/                # سكريبتات النشر
├── docs/                   # التوثيق
├── node_modules/           # المكتبات
└── [config files]          # ملفات الإعداد
```

## 📂 المجلدات الرئيسية

### `src/` - الكود المصدري

```
src/
├── config/                 # إعدادات التطبيق
│   ├── cloudinary.ts      # إعدادات Cloudinary
│   ├── firebase.ts        # إعدادات Firebase
│   └── index.ts           # تصدير الإعدادات
│
├── middleware/            # Express Middleware
│   ├── auth.ts           # مصادقة JWT
│   ├── errorHandler.ts   # معالجة الأخطاء
│   └── upload.ts         # رفع الملفات
│
├── routes/               # API Routes
│   ├── admin.ts         # مسارات الأدمن
│   ├── ai.ts            # مسارات الذكاء الاصطناعي
│   ├── analytics.ts     # مسارات الإحصائيات
│   ├── bookings.ts      # مسارات الحجوزات
│   ├── properties.ts    # مسارات العقارات
│   └── index.ts         # تجميع المسارات
│
├── services/            # Business Logic
│   ├── adminService.ts          # خدمة الأدمن
│   ├── aiService.ts             # خدمة الذكاء الاصطناعي
│   ├── analyticsService.ts      # خدمة الإحصائيات
│   ├── authService.ts           # خدمة المصادقة
│   ├── bookingService.ts        # خدمة الحجوزات
│   ├── cacheService.ts          # خدمة التخزين المؤقت
│   ├── database.ts              # خدمة قاعدة البيانات
│   ├── deepseekClient.ts        # عميل DeepSeek API
│   ├── imageProcessing.ts       # معالجة الصور
│   ├── imageStorage.ts          # تخزين الصور
│   ├── propertyService.ts       # خدمة العقارات
│   ├── systemIntegration.ts     # تكامل النظام
│   └── index.ts                 # تصدير الخدمات
│
├── types/               # TypeScript Types
│   ├── admin.ts        # أنواع الأدمن
│   └── index.ts        # أنواع عامة
│
├── utils/              # Utilities
│   ├── aiUtils.ts     # أدوات الذكاء الاصطناعي
│   ├── logger.ts      # نظام اللوجات
│   └── validation.ts  # التحقق من البيانات
│
└── index.ts           # نقطة الدخول الرئيسية
```

### `public/` - الملفات العامة

```
public/
└── admin.html         # صفحة لوحة الأدمن
```

### `scripts/` - سكريبتات النشر

```
scripts/
├── deploy.sh          # سكريبت نشر Linux/Mac
├── deploy.bat         # سكريبت نشر Windows
├── setup.sh           # سكريبت إعداد Linux/Mac
└── setup.bat          # سكريبت إعداد Windows
```

### `docs/` - التوثيق

```
docs/
├── admin-panel-guide.md           # دليل لوحة الأدمن
├── deepseek-api-integration.md    # دليل تكامل DeepSeek
└── image-storage-setup.md         # دليل إعداد تخزين الصور
```

### `logs/` - ملفات اللوجات

```
logs/
├── combined.log       # جميع اللوجات
├── error.log          # الأخطاء فقط
└── .gitkeep          # للحفاظ على المجلد في Git
```

## 📄 ملفات الإعداد

### ملفات TypeScript

- **`tsconfig.json`** - إعدادات TypeScript compiler
  - Target: ES2020
  - Module: CommonJS
  - Strict mode enabled
  - Source maps enabled

### ملفات Node.js

- **`package.json`** - معلومات المشروع والمكتبات
  - Scripts: build, start, dev, lint
  - Dependencies: Express, Firebase, Cloudinary, etc.
  - DevDependencies: TypeScript, ESLint, etc.

### ملفات Docker

- **`Dockerfile`** - صورة Docker للإنتاج
  - Multi-stage build
  - Node.js 18 Alpine
  - Optimized for production

- **`Dockerfile.dev`** - صورة Docker للتطوير
  - Hot reload enabled
  - Development dependencies included

- **`docker-compose.yml`** - تكوين Docker Compose للإنتاج
- **`docker-compose.dev.yml`** - تكوين Docker Compose للتطوير

### ملفات البيئة

- **`.env`** - متغيرات البيئة (غير مضمن في Git)
- **`.env.example`** - مثال على متغيرات البيئة

### ملفات Git

- **`.gitignore`** - ملفات مستثناة من Git
  - node_modules/
  - dist/
  - .env
  - logs/

### ملفات ESLint

- **`.eslintrc.js`** - قواعد ESLint
  - TypeScript support
  - Recommended rules
  - Custom rules

### ملفات Docker Ignore

- **`.dockerignore`** - ملفات مستثناة من Docker build
  - node_modules/
  - dist/
  - .git/
  - logs/

### ملفات Make

- **`Makefile`** - أوامر Make للتطوير
  - build, start, dev
  - docker commands
  - cleanup commands

## 🔧 ملفات التوثيق

- **`README.md`** - التوثيق الرئيسي
- **`DEPLOYMENT.md`** - دليل النشر
- **`CONTRIBUTING.md`** - دليل المساهمة
- **`CHANGELOG.md`** - سجل التغييرات
- **`PROJECT_STRUCTURE.md`** - هذا الملف

## 📊 تدفق البيانات

```
Request → Express → Middleware → Routes → Services → Database
                                                   ↓
Response ← Express ← Routes ← Services ← Database
```

### مثال: إضافة عقار جديد

```
1. POST /api/properties
2. → auth middleware (التحقق من JWT)
3. → upload middleware (رفع الصور)
4. → properties route
5. → propertyService.createProperty()
6. → imageStorage.uploadPropertyImages()
7. → database.collection('properties').add()
8. ← Response with created property
```

## 🔐 الأمان

### Middleware Stack

```
Request
  ↓
helmet (Security headers)
  ↓
cors (CORS policy)
  ↓
express.json (Body parser)
  ↓
auth (JWT verification)
  ↓
Routes
  ↓
Services
  ↓
Response
```

## 📝 معايير التسمية

### الملفات
- **Services**: `[name]Service.ts` (مثل: `propertyService.ts`)
- **Routes**: `[name].ts` (مثل: `properties.ts`)
- **Types**: `[name].ts` (مثل: `admin.ts`)
- **Utils**: `[name].ts` (مثل: `logger.ts`)

### الكود
- **Classes**: PascalCase (مثل: `PropertyService`)
- **Functions**: camelCase (مثل: `getPropertyById`)
- **Constants**: UPPER_SNAKE_CASE (مثل: `MAX_FILE_SIZE`)
- **Interfaces**: PascalCase مع I (مثل: `IPropertyService`)

## 🚀 عملية البناء

```bash
npm run build
```

### ما يحدث:

1. TypeScript Compiler يقرأ `tsconfig.json`
2. يترجم جميع ملفات `.ts` في `src/`
3. ينتج ملفات `.js` في `dist/`
4. ينشئ `.d.ts` files (type definitions)
5. ينشئ source maps للـ debugging

### الناتج:

```
dist/
├── config/
├── middleware/
├── routes/
├── services/
├── types/
├── utils/
└── index.js
```

## 📦 المكتبات الرئيسية

### Production Dependencies
- **express** - Web framework
- **firebase-admin** - Firebase SDK
- **cloudinary** - Image storage
- **axios** - HTTP client
- **jsonwebtoken** - JWT authentication
- **bcryptjs** - Password hashing
- **winston** - Logging
- **helmet** - Security
- **cors** - CORS handling
- **joi** - Validation
- **multer** - File upload
- **sharp** - Image processing

### Development Dependencies
- **typescript** - TypeScript compiler
- **ts-node-dev** - Development server
- **eslint** - Code linting
- **@types/** - TypeScript types

## 🔄 دورة التطوير

```
1. تعديل الكود في src/
2. npm run dev (auto-reload)
3. اختبار التغييرات
4. npm run lint (فحص الكود)
5. npm run build (بناء للإنتاج)
6. git commit & push
7. النشر
```

## 📈 التوسع المستقبلي

### مجلدات مقترحة للإضافة:

```
src/
├── controllers/       # فصل Controllers عن Routes
├── models/           # نماذج البيانات
├── validators/       # مدققات مخصصة
├── helpers/          # دوال مساعدة
├── constants/        # ثوابت التطبيق
└── interfaces/       # واجهات TypeScript
```

---

آخر تحديث: 2024-01-XX
