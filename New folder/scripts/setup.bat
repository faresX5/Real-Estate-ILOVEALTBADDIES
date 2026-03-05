@echo off
echo 🏠 إعداد باكند موقع العقارات
echo ================================

REM Check Node.js version
echo 📋 فحص إصدار Node.js...
node --version

REM Install dependencies
echo 📦 تثبيت التبعيات...
npm install

REM Create logs directory
echo 📁 إنشاء مجلد السجلات...
if not exist logs mkdir logs

REM Copy environment file
echo ⚙️ إعداد ملف البيئة...
if not exist .env (
    copy .env.example .env
    echo ✅ تم إنشاء ملف .env - يرجى تحديث القيم المطلوبة
) else (
    echo ✅ ملف .env موجود بالفعل
)

REM Build the project
echo 🔨 بناء المشروع...
npm run build

REM Run tests
echo 🧪 تشغيل الاختبارات...
npm test

echo.
echo ✅ تم إعداد المشروع بنجاح!
echo.
echo الخطوات التالية:
echo 1. قم بتحديث ملف .env بالقيم الصحيحة
echo 2. تأكد من إعداد Firebase وDeepSeek API
echo 3. شغل المشروع باستخدام: npm run dev
echo.

pause