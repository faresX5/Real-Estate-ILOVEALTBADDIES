#!/bin/bash

# Real Estate Backend Setup Script

echo "🏠 إعداد باكند موقع العقارات"
echo "================================"

# Check Node.js version
echo "📋 فحص إصدار Node.js..."
node --version

# Install dependencies
echo "📦 تثبيت التبعيات..."
npm install

# Create logs directory
echo "📁 إنشاء مجلد السجلات..."
mkdir -p logs

# Copy environment file
echo "⚙️ إعداد ملف البيئة..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "✅ تم إنشاء ملف .env - يرجى تحديث القيم المطلوبة"
else
    echo "✅ ملف .env موجود بالفعل"
fi

# Build the project
echo "🔨 بناء المشروع..."
npm run build

# Run tests
echo "🧪 تشغيل الاختبارات..."
npm test

echo ""
echo "✅ تم إعداد المشروع بنجاح!"
echo ""
echo "الخطوات التالية:"
echo "1. قم بتحديث ملف .env بالقيم الصحيحة"
echo "2. تأكد من إعداد Firebase وDeepSeek API"
echo "3. شغل المشروع باستخدام: npm run dev"
echo ""