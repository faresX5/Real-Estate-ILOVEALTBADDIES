# 🤝 دليل المساهمة - Contributing Guide

شكراً لاهتمامك بالمساهمة في مشروع Real Estate Backend! نرحب بجميع المساهمات.

## 📋 جدول المحتويات

- [كيفية المساهمة](#كيفية-المساهمة)
- [معايير الكود](#معايير-الكود)
- [عملية Pull Request](#عملية-pull-request)
- [الإبلاغ عن المشاكل](#الإبلاغ-عن-المشاكل)
- [اقتراح ميزات جديدة](#اقتراح-ميزات-جديدة)

## كيفية المساهمة

### 1. Fork المشروع

انقر على زر "Fork" في أعلى الصفحة لإنشاء نسخة من المشروع في حسابك.

### 2. استنساخ المشروع

```bash
git clone https://github.com/your-username/real-estate-backend.git
cd real-estate-backend
```

### 3. إنشاء Branch جديد

```bash
git checkout -b feature/amazing-feature
```

أو للإصلاحات:

```bash
git checkout -b fix/bug-fix
```

### 4. إعداد البيئة

```bash
# تثبيت المكتبات
npm install

# نسخ ملف البيئة
cp .env.example .env

# تعديل المتغيرات
nano .env
```

### 5. إجراء التغييرات

قم بإجراء التغييرات المطلوبة مع الالتزام بمعايير الكود.

### 6. Commit التغييرات

```bash
git add .
git commit -m "feat: add amazing feature"
```

### 7. Push إلى GitHub

```bash
git push origin feature/amazing-feature
```

### 8. فتح Pull Request

افتح Pull Request من branch الخاص بك إلى `main` branch في المشروع الأصلي.

## معايير الكود

### TypeScript

- استخدم TypeScript لجميع الملفات
- حدد الأنواع بوضوح
- تجنب استخدام `any` قدر الإمكان
- استخدم interfaces و types

### تنسيق الكود

```bash
# فحص الكود
npm run lint

# إصلاح المشاكل تلقائياً
npm run lint:fix
```

### معايير التسمية

- **الملفات**: camelCase (مثل: `propertyService.ts`)
- **Classes**: PascalCase (مثل: `PropertyService`)
- **Functions**: camelCase (مثل: `getPropertyById`)
- **Constants**: UPPER_SNAKE_CASE (مثل: `MAX_FILE_SIZE`)
- **Interfaces**: PascalCase مع I في البداية (مثل: `IPropertyService`)

### هيكل الملفات

```
src/
├── config/          # إعدادات التطبيق
├── middleware/      # Express middleware
├── routes/          # API routes
├── services/        # Business logic
├── types/           # TypeScript types
├── utils/           # Utility functions
└── index.ts         # Entry point
```

### التعليقات

- اكتب تعليقات واضحة بالإنجليزية
- استخدم JSDoc للدوال العامة
- اشرح الكود المعقد

مثال:

```typescript
/**
 * Get property by ID
 * @param id - Property ID
 * @returns Promise<Property | null>
 */
async getPropertyById(id: string): Promise<Property | null> {
  // Implementation
}
```

### معالجة الأخطاء

- استخدم try-catch blocks
- ارمِ أخطاء واضحة
- سجل الأخطاء باستخدام logger

```typescript
try {
  // Code
} catch (error) {
  logger.error('Error message:', error);
  throw new Error('User-friendly error message');
}
```

### Logging

استخدم Winston logger:

```typescript
import { logger } from '../utils/logger';

logger.info('Info message');
logger.error('Error message', error);
logger.warn('Warning message');
logger.debug('Debug message');
```

## عملية Pull Request

### قبل فتح PR

1. ✅ تأكد من أن الكود يعمل بدون أخطاء
2. ✅ قم بتشغيل `npm run build` للتأكد من عدم وجود أخطاء TypeScript
3. ✅ قم بتشغيل `npm run lint` للتأكد من جودة الكود
4. ✅ تأكد من أن التغييرات لا تكسر الوظائف الموجودة
5. ✅ اكتب وصف واضح للتغييرات

### قالب Pull Request

```markdown
## الوصف
وصف مختصر للتغييرات

## نوع التغيير
- [ ] إصلاح خطأ (Bug fix)
- [ ] ميزة جديدة (New feature)
- [ ] تحسين (Enhancement)
- [ ] توثيق (Documentation)
- [ ] أخرى (Other)

## التغييرات
- تغيير 1
- تغيير 2
- تغيير 3

## الاختبار
كيف تم اختبار التغييرات؟

## Screenshots (إن وجدت)
أضف صور إن كانت التغييرات تؤثر على الواجهة

## Checklist
- [ ] الكود يتبع معايير المشروع
- [ ] قمت بمراجعة الكود بنفسي
- [ ] أضفت تعليقات للكود المعقد
- [ ] قمت بتحديث التوثيق
- [ ] التغييرات لا تولد warnings جديدة
```

### مراجعة الكود

- سيتم مراجعة PR الخاص بك من قبل المشرفين
- قد يُطلب منك إجراء تعديلات
- كن متعاوناً ومنفتحاً للملاحظات

## الإبلاغ عن المشاكل

### قبل الإبلاغ

1. تحقق من Issues الموجودة
2. تأكد من أنها مشكلة حقيقية وليست خطأ في الإعداد
3. جرب إعادة إنتاج المشكلة

### قالب Issue

```markdown
## وصف المشكلة
وصف واضح ومختصر للمشكلة

## خطوات إعادة الإنتاج
1. اذهب إلى '...'
2. انقر على '...'
3. شاهد الخطأ

## السلوك المتوقع
ماذا كنت تتوقع أن يحدث؟

## السلوك الفعلي
ماذا حدث بالفعل؟

## Screenshots
أضف صور إن أمكن

## البيئة
- OS: [مثل: Ubuntu 20.04]
- Node.js: [مثل: 18.0.0]
- npm: [مثل: 8.0.0]

## معلومات إضافية
أي معلومات أخرى مفيدة
```

## اقتراح ميزات جديدة

### قالب Feature Request

```markdown
## وصف الميزة
وصف واضح للميزة المقترحة

## المشكلة التي تحلها
ما المشكلة التي ستحلها هذه الميزة؟

## الحل المقترح
كيف تقترح تنفيذ هذه الميزة؟

## البدائل
هل فكرت في حلول بديلة؟

## معلومات إضافية
أي معلومات أخرى أو screenshots
```

## أنواع المساهمات

### 🐛 إصلاح الأخطاء
- ابحث عن Issues مع label "bug"
- اقرأ الوصف جيداً
- اختبر الإصلاح بشكل شامل

### ✨ ميزات جديدة
- ناقش الميزة أولاً في Issue
- تأكد من أنها تتماشى مع أهداف المشروع
- اكتب كود نظيف وموثق

### 📝 التوثيق
- تحسين README
- إضافة أمثلة
- تصحيح الأخطاء الإملائية
- ترجمة التوثيق

### 🎨 تحسينات الكود
- Refactoring
- تحسين الأداء
- تحسين قابلية القراءة

## قواعد السلوك

### كن محترماً
- احترم جميع المساهمين
- كن بناءً في ملاحظاتك
- تقبل النقد البناء

### كن متعاوناً
- ساعد الآخرين
- شارك معرفتك
- كن صبوراً

### كن محترفاً
- اكتب كود نظيف
- اتبع المعايير
- وثق عملك

## الحصول على المساعدة

إذا كنت بحاجة إلى مساعدة:

1. اقرأ التوثيق
2. ابحث في Issues المغلقة
3. افتح Issue جديد مع label "question"
4. كن واضحاً ومحدداً في سؤالك

## الترخيص

بالمساهمة في هذا المشروع، فإنك توافق على أن مساهماتك ستكون مرخصة تحت نفس ترخيص المشروع (MIT License).

---

شكراً لمساهمتك! 🎉

كل مساهمة، مهما كانت صغيرة، تساعد في تحسين المشروع.
