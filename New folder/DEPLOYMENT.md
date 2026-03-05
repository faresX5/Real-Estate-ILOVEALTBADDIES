# 🚀 دليل النشر - Deployment Guide

## خيارات النشر

### 1. النشر على VPS (Ubuntu/Debian)

#### المتطلبات
- Ubuntu 20.04+ أو Debian 11+
- Node.js 18+
- PM2 (Process Manager)
- Nginx (اختياري)

#### الخطوات

1. **تحديث النظام**
```bash
sudo apt update && sudo apt upgrade -y
```

2. **تثبيت Node.js**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

3. **تثبيت PM2**
```bash
sudo npm install -g pm2
```

4. **رفع المشروع**
```bash
# استنساخ المشروع
git clone <repository-url>
cd real-estate-backend

# تثبيت المكتبات
npm install

# إنشاء ملف .env
nano .env
# قم بنسخ المتغيرات من .env.example

# بناء المشروع
npm run build
```

5. **تشغيل بـ PM2**
```bash
# تشغيل التطبيق
pm2 start dist/index.js --name real-estate-backend

# حفظ التكوين
pm2 save

# تفعيل التشغيل التلقائي عند إعادة التشغيل
pm2 startup
```

6. **إعداد Nginx (اختياري)**
```bash
sudo apt install nginx -y

# إنشاء ملف تكوين
sudo nano /etc/nginx/sites-available/real-estate-backend
```

محتوى الملف:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
# تفعيل الموقع
sudo ln -s /etc/nginx/sites-available/real-estate-backend /etc/nginx/sites-enabled/

# اختبار التكوين
sudo nginx -t

# إعادة تشغيل Nginx
sudo systemctl restart nginx
```

7. **إعداد SSL (Let's Encrypt)**
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

### 2. النشر على Heroku

1. **تثبيت Heroku CLI**
```bash
curl https://cli-assets.heroku.com/install.sh | sh
```

2. **تسجيل الدخول**
```bash
heroku login
```

3. **إنشاء التطبيق**
```bash
heroku create your-app-name
```

4. **إضافة المتغيرات البيئية**
```bash
heroku config:set PORT=3000
heroku config:set NODE_ENV=production
heroku config:set FIREBASE_PROJECT_ID=your-project-id
# ... باقي المتغيرات
```

5. **النشر**
```bash
git push heroku main
```

### 3. النشر على Railway

1. **إنشاء حساب على [Railway](https://railway.app/)**

2. **ربط GitHub Repository**

3. **إضافة المتغيرات البيئية في Dashboard**

4. **النشر التلقائي عند Push**

### 4. النشر على DigitalOcean App Platform

1. **إنشاء حساب على [DigitalOcean](https://www.digitalocean.com/)**

2. **إنشاء App جديد**

3. **ربط GitHub Repository**

4. **تكوين Build Command**:
```
npm run build
```

5. **تكوين Run Command**:
```
npm start
```

6. **إضافة المتغيرات البيئية**

### 5. النشر باستخدام Docker

#### على VPS

1. **تثبيت Docker**
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

2. **تثبيت Docker Compose**
```bash
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

3. **بناء وتشغيل**
```bash
# إنشاء ملف .env
cp .env.example .env
nano .env

# بناء وتشغيل
docker-compose up -d

# عرض اللوجات
docker-compose logs -f
```

#### على AWS ECS

1. **بناء الصورة**
```bash
docker build -t real-estate-backend .
```

2. **رفع إلى ECR**
```bash
aws ecr get-login-password --region region | docker login --username AWS --password-stdin account-id.dkr.ecr.region.amazonaws.com
docker tag real-estate-backend:latest account-id.dkr.ecr.region.amazonaws.com/real-estate-backend:latest
docker push account-id.dkr.ecr.region.amazonaws.com/real-estate-backend:latest
```

3. **إنشاء Task Definition و Service في ECS**

## 🔧 إعدادات ما بعد النشر

### 1. مراقبة الأداء

```bash
# مراقبة PM2
pm2 monit

# عرض اللوجات
pm2 logs real-estate-backend

# عرض الحالة
pm2 status
```

### 2. النسخ الاحتياطي

```bash
# نسخ احتياطي لقاعدة البيانات (Firebase)
# استخدم Firebase Console أو gcloud CLI

# نسخ احتياطي للملفات
tar -czf backup-$(date +%Y%m%d).tar.gz /path/to/project
```

### 3. التحديثات

```bash
# سحب آخر التحديثات
git pull origin main

# تثبيت المكتبات الجديدة
npm install

# بناء المشروع
npm run build

# إعادة تشغيل PM2
pm2 restart real-estate-backend
```

## 🔒 أفضل الممارسات الأمنية

1. **استخدم HTTPS دائماً**
2. **قم بتحديث المكتبات بانتظام**
```bash
npm audit
npm audit fix
```

3. **استخدم متغيرات بيئية قوية**
4. **فعّل Firewall**
```bash
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

5. **راقب اللوجات بانتظام**

## 📊 المراقبة والتنبيهات

### استخدام PM2 Plus (اختياري)
```bash
pm2 link <secret-key> <public-key>
```

### استخدام New Relic (اختياري)
```bash
npm install newrelic
```

## 🆘 استكشاف الأخطاء

### التطبيق لا يعمل
```bash
# تحقق من اللوجات
pm2 logs real-estate-backend --lines 100

# تحقق من الحالة
pm2 status

# إعادة التشغيل
pm2 restart real-estate-backend
```

### مشاكل الذاكرة
```bash
# زيادة حد الذاكرة
pm2 start dist/index.js --name real-estate-backend --max-memory-restart 500M
```

### مشاكل الاتصال بـ Firebase
- تحقق من صحة Service Account
- تحقق من صلاحيات Firestore
- تحقق من الاتصال بالإنترنت

## 📞 الدعم

للمساعدة في النشر، يرجى فتح Issue في GitHub.

---

Good luck with your deployment! 🚀
