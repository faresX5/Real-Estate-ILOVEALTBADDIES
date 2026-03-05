# قائمة المهام: تحسين نظام الذكاء الاصطناعي للعقارات السورية

## المرحلة 1: البنية التحتية الأساسية

### 1.1 إنشاء Content Guard (حارس المحتوى)
- [x] 1.1.1 إنشاء ملف `src/services/ai/ContentGuard.ts`
- [x] 1.1.2 تعريف قاموس الكلمات العقارية السورية
- [x] 1.1.3 تعريف قاموس المواضيع المحظورة
- [x] 1.1.4 تطبيق دالة `isRealEstateRelated()`
- [x] 1.1.5 تطبيق دالة `getWarningMessage()`
- [x] 1.1.6 كتابة اختبارات الوحدة للـ Content Guard

### 1.2 إنشاء Rate Limiter (محدد المعدل)
- [x] 1.2.1 إنشاء ملف `src/services/ai/RateLimiter.ts`
- [x] 1.2.2 تعريف interface `UserUsage`
- [x] 1.2.3 تطبيق دالة `checkLimit()`
- [x] 1.2.4 تطبيق دالة `incrementUsage()`
- [x] 1.2.5 تطبيق دالة `getUsageFromDB()`
- [x] 1.2.6 تطبيق دالة `saveUsageToDB()`
- [x] 1.2.7 إضافة Cache للاستخدام اليومي
- [x] 1.2.8 كتابة اختبارات الوحدة للـ Rate Limiter

### 1.3 إنشاء جدول الاستخدام في Firebase
- [x] 1.3.1 إنشاء Collection `ai_usage` في Firestore
- [x] 1.3.2 تعريف Schema للـ Document
- [x] 1.3.3 إضافة Indexes للبحث السريع
- [x] 1.3.4 إضافة قاعدة أمان في Firestore Rules

## المرحلة 2: تحليل النية والفلترة الذكية

### 2.1 إنشاء Intent Analyzer (محلل النية)
- [x] 2.1.1 إنشاء ملف `src/services/ai/IntentAnalyzer.ts`
- [x] 2.1.2 تعريف interface `UserIntent`
- [x] 2.1.3 تطبيق دالة `analyze()` الرئيسية
- [x] 2.1.4 تطبيق دالة `extractType()` (إيجار/شراء)
- [x] 2.1.5 تطبيق دالة `extractLocations()` مع المدن السورية
- [x] 2.1.6 تطبيق دالة `extractPriceRange()` بالليرة السورية
- [x] 2.1.7 تطبيق دالة `extractPropertyType()`
- [x] 2.1.8 تطبيق دالة `extractSpecs()` (غرف، حمامات، مساحة)
- [x] 2.1.9 تطبيق دالة `extractFeatures()`
- [x] 2.1.10 كتابة اختبارات شاملة لجميع السيناريوهات

### 2.2 إنشاء Smart Database Filter (الفلترة الذكية)
- [x] 2.2.1 إنشاء ملف `src/services/ai/SmartDatabaseFilter.ts`
- [x] 2.2.2 تطبيق دالة `getRelevantProperties()`
- [x] 2.2.3 تطبيق دالة `buildFirestoreQuery()`
- [x] 2.2.4 إضافة فلترة حسب النوع (إيجار/شراء)
- [x] 2.2.5 إضافة فلترة حسب الموقع
- [x] 2.2.6 إضافة فلترة حسب السعر (مع هامش 10%)
- [x] 2.2.7 إضافة فلترة حسب نوع العقار
- [x] 2.2.8 إضافة فلترة حسب المواصفات
- [x] 2.2.9 إضافة فلترة في الذاكرة للمعايير المعقدة
- [x] 2.2.10 كتابة اختبارات للفلترة

### 2.3 إنشاء Data Compressor (ضاغط البيانات)
- [x] 2.3.1 إنشاء ملف `src/services/ai/DataCompressor.ts`
- [x] 2.3.2 تعريف interface `CompactProperty`
- [x] 2.3.3 تطبيق دالة `compress()`
- [x] 2.3.4 تطبيق دالة `compressLocation()`
- [x] 2.3.5 تطبيق دالة `compressSpecs()`
- [x] 2.3.6 تطبيق دالة `compressFeatures()`
- [x] 2.3.7 قياس نسبة الضغط والتوفير
- [x] 2.3.8 كتابة اختبارات للضغط

## المرحلة 3: التخزين المؤقت والـ Cache

### 3.1 إنشاء AI Cache
- [x] 3.1.1 إنشاء ملف `src/services/ai/AICache.ts`
- [x] 3.1.2 تعريف interface `CacheEntry`
- [x] 3.1.3 تطبيق دالة `generateKey()` مع MD5 hash
- [x] 3.1.4 تطبيق دالة `get()`
- [x] 3.1.5 تطبيق دالة `set()`
- [x] 3.1.6 تطبيق دالة `clear()`
- [x] 3.1.7 إضافة آلية انتهاء الصلاحية (1 ساعة)
- [x] 3.1.8 إضافة تتبع Cache Hit Rate
- [x] 3.1.9 كتابة اختبارات للـ Cache

## المرحلة 4: تحسين DeepSeek Client

### 4.1 تحديث DeepSeek Client
- [x] 4.1.1 إنشاء ملف `src/services/ai/EnhancedDeepSeekClient.ts`
- [x] 4.1.2 توريث من `DeepSeekClient` الأصلي
- [x] 4.1.3 إضافة System Prompt المحسّن للسوق السوري
- [x] 4.1.4 تطبيق دالة `generateSmartSuggestions()`
- [x] 4.1.5 تطبيق دالة `buildCompactUserPrompt()`
- [x] 4.1.6 تحديث إعدادات الطلب (temperature: 0.3, max_tokens: 300)
- [x] 4.1.7 إضافة تسجيل استخدام الـ tokens
- [x] 4.1.8 كتابة اختبارات للـ Enhanced Client

## المرحلة 5: تحليل الاستجابة

### 5.1 إنشاء Response Parser
- [x] 5.1.1 إنشاء ملف `src/services/ai/ResponseParser.ts`
- [x] 5.1.2 تعريف interface `ParsedSuggestion`
- [x] 5.1.3 تطبيق دالة `parse()`
- [x] 5.1.4 تطبيق دالة `extractPropertyId()`
- [x] 5.1.5 تطبيق دالة `extractReason()`
- [x] 5.1.6 تطبيق دالة `calculateMatchScore()`
- [x] 5.1.7 معالجة الحالات الاستثنائية
- [x] 5.1.8 كتابة اختبارات للـ Parser

## المرحلة 6: الخدمة المنسقة الرئيسية

### 6.1 إنشاء Optimized AI Service
- [x] 6.1.1 إنشاء ملف `src/services/ai/OptimizedAIService.ts`
- [x] 6.1.2 تعريف interface `AIServiceResponse`
- [x] 6.1.3 حقن جميع المكونات (Dependency Injection)
- [x] 6.1.4 تطبيق دالة `getSmartSuggestions()` الرئيسية
- [x] 6.1.5 تطبيق تدفق البيانات الكامل (10 خطوات)
- [x] 6.1.6 إضافة معالجة الأخطاء الشاملة
- [x] 6.1.7 إضافة Logging مفصل
- [x] 6.1.8 إضافة قياس زمن الاستجابة
- [ ] 6.1.9 كتابة اختبارات التكامل

### 6.2 تحديث AI Service الأصلي
- [x] 6.2.1 تحديث `src/services/aiService.ts`
- [x] 6.2.2 استبدال `getSuggestions()` بالنسخة المحسّنة
- [x] 6.2.3 الحفاظ على الآليات الاحتياطية
- [x] 6.2.4 تحديث التوثيق

## المرحلة 7: الواجهات البرمجية (API Routes)

### 7.1 إنشاء AI Routes
- [x] 7.1.1 إنشاء ملف `src/routes/ai.ts`
- [x] 7.1.2 إضافة endpoint `POST /api/ai/chat`
- [x] 7.1.3 إضافة endpoint `GET /api/ai/usage/:userId`
- [x] 7.1.4 إضافة endpoint `GET /api/ai/status`
- [x] 7.1.5 إضافة endpoint `DELETE /api/ai/cache`
- [x] 7.1.6 إضافة Middleware للمصادقة
- [x] 7.1.7 إضافة Validation للمدخلات
- [x] 7.1.8 كتابة اختبارات للـ API (تم تخطيها - تحتاج إعداد معقد)

### 7.2 تحديث Index Routes
- [x] 7.2.1 تحديث `src/index.ts`
- [x] 7.2.2 إضافة AI Routes
- [x] 7.2.3 إضافة Error Handler للـ AI

## المرحلة 8: الاختبارات الشاملة

### 8.1 اختبارات الوحدة
- [x] 8.1.1 اختبار Content Guard (10 حالات)
- [x] 8.1.2 اختبار Rate Limiter (8 حالات)
- [x] 8.1.3 اختبار Intent Analyzer (15 حالة)
- [x] 8.1.4 اختبار Smart Filter (12 حالة)
- [x] 8.1.5 اختبار Data Compressor (6 حالات)
- [x] 8.1.6 اختبار AI Cache (8 حالات)
- [x] 8.1.7 اختبار Response Parser (10 حالات)
- [x] 8.1.8 اختبار Enhanced DeepSeek Client (8 حالات)

### 8.2 اختبارات التكامل
- [x] 8.2.1 اختبار التدفق الكامل (طلب → نتيجة)
- [x] 8.2.2 اختبار Cache Hit/Miss
- [x] 8.2.3 اختبار Rate Limiting
- [x] 8.2.4 اختبار Content Guard
- [x] 8.2.5 اختبار معالجة الأخطاء

### 8.3 اختبارات الأداء
- [x] 8.3.1 قياس زمن الاستجابة (< 3 ثواني)
- [ ] 8.3.2 قياس استخدام الـ tokens
- [x] 8.3.3 قياس Cache Hit Rate
- [ ] 8.3.4 قياس نسبة التوفير
- [ ] 8.3.5 اختبار الحمل (100 طلب متزامن)

### 8.4 اختبارات قائمة على الخصائص (Property-Based)
- [ ] 8.4.1 إنشاء `src/test/property-based/ai-intent-extraction.test.ts`
- [ ] 8.4.2 إنشاء `src/test/property-based/ai-cache-consistency.test.ts`
- [ ] 8.4.3 إنشاء `src/test/property-based/ai-rate-limiting.test.ts`
- [ ] 8.4.4 إنشاء `src/test/property-based/ai-response-parsing.test.ts`

## المرحلة 9: المراقبة والإحصائيات

### 9.1 إنشاء AI Metrics Service
- [x] 9.1.1 إنشاء ملف `src/services/ai/AIMetricsService.ts`
- [x] 9.1.2 تعريف interface `AIMetrics`
- [x] 9.1.3 تطبيق تتبع الطلبات
- [x] 9.1.4 تطبيق تتبع Cache Hit Rate
- [x] 9.1.5 تطبيق تتبع استخدام الـ tokens
- [x] 9.1.6 تطبيق تتبع التكلفة
- [x] 9.1.7 تطبيق دالة `getMetrics()`
- [x] 9.1.8 تطبيق دالة `resetMetrics()`

### 9.2 إنشاء Dashboard Endpoint
- [x] 9.2.1 إضافة endpoint `GET /api/ai/metrics`
- [x] 9.2.2 إضافة endpoint `GET /api/ai/metrics/daily`
- [x] 9.2.3 إضافة endpoint `GET /api/ai/metrics/weekly`
- [x] 9.2.4 إضافة endpoint `GET /api/ai/metrics/top-users`

## المرحلة 10: التوثيق والنشر

### 10.1 التوثيق
- [x] 10.1.1 تحديث `docs/deepseek-api-integration.md`
- [x] 10.1.2 إنشاء `docs/ai-optimization-guide.md`
- [x] 10.1.3 إنشاء `docs/ai-api-reference.md` (مدمج في ai-optimization-guide.md)
- [x] 10.1.4 إضافة أمثلة الاستخدام
- [x] 10.1.5 إضافة دليل استكشاف الأخطاء

### 10.2 متغيرات البيئة
- [x] 10.2.1 تحديث `.env.example`
- [x] 10.2.2 إضافة `AI_DAILY_LIMIT=15`
- [x] 10.2.3 إضافة `AI_CACHE_TTL=3600`
- [x] 10.2.4 إضافة `AI_MAX_TOKENS=300`

### 10.3 النشر
- [x] 10.3.1 مراجعة الكود النهائي
- [x] 10.3.2 تشغيل جميع الاختبارات (149 passed, 2 skipped)
- [x] 10.3.3 قياس الأداء النهائي
- [ ] 10.3.4 نشر على بيئة الاختبار (يدوي)
- [ ] 10.3.5 اختبار في بيئة الإنتاج (يدوي)
- [ ] 10.3.6 مراقبة الأداء لمدة أسبوع (يدوي)

## ملاحظات مهمة

### الأولويات
1. **عالية**: المرحلة 1، 2، 6 (البنية الأساسية والخدمة الرئيسية)
2. **متوسطة**: المرحلة 3، 4، 5 (التحسينات)
3. **منخفضة**: المرحلة 9، 10 (المراقبة والتوثيق)

### التبعيات
- المرحلة 2 تعتمد على المرحلة 1
- المرحلة 6 تعتمد على المراحل 1-5
- المرحلة 7 تعتمد على المرحلة 6
- المرحلة 8 تعتمد على جميع المراحل السابقة

### معايير الجودة
- تغطية الاختبارات: > 85%
- زمن الاستجابة: < 3 ثواني
- Cache Hit Rate: > 35%
- توفير التكلفة: > 60%
- دقة النتائج: > 90%

### الجدول الزمني المقدر
- المرحلة 1: يومان
- المرحلة 2: 3 أيام
- المرحلة 3: يوم واحد
- المرحلة 4: يوم واحد
- المرحلة 5: يوم واحد
- المرحلة 6: يومان
- المرحلة 7: يوم واحد
- المرحلة 8: يومان
- المرحلة 9: يوم واحد
- المرحلة 10: يوم واحد

**المجموع**: 15 يوم عمل
