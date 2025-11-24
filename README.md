# 🤖 AI Website Manager - مدير الموقع بالذكاء الاصطناعي

موقع ويب مزود بخادم MCP (Model Context Protocol) يتيح للذكاء الاصطناعي إدارة الموقع بالكامل عن بُعد.

## 🎯 المميزات

هذا المشروع يوفر خادم MCP كامل يمكن ربطه مع أي ذكاء اصطناعي (مثل Claude أو ChatGPT) ليتمكن من:

- ✅ **قراءة الملفات**: قراءة محتوى أي ملف في المشروع
- ✅ **كتابة الملفات**: إنشاء ملفات جديدة أو تعديل الموجودة
- ✅ **حذف الملفات**: إزالة الملفات غير المرغوبة
- ✅ **إدارة المجلدات**: إنشاء وحذف المجلدات
- ✅ **عرض المحتوى**: استعراض بنية الملفات والمجلدات
- ✅ **نقل الملفات**: نقل وإعادة تسمية الملفات

## 🚀 البدء السريع

### 1. تثبيت المتطلبات

```bash
npm install
```

### 2. تشغيل الخادم محلياً

```bash
npm run dev
```

الموقع سيعمل على: `http://localhost:8888`

### 3. نشر على Netlify

المشروع جاهز للنشر على Netlify:

```bash
git add .
git commit -m "Initial MCP server setup"
git push
```

## 🔧 الأدوات المتاحة في MCP

خادم MCP يوفر الأدوات التالية:

### `read_file`
قراءة محتوى ملف من الموقع

**المدخلات:**
- `path` (string): مسار الملف نسبة لجذر المشروع

**مثال:**
```json
{
  "path": "public/index.html"
}
```

### `write_file`
إنشاء أو تعديل ملف في الموقع

**المدخلات:**
- `path` (string): مسار الملف
- `content` (string): محتوى الملف

**مثال:**
```json
{
  "path": "public/new-page.html",
  "content": "<!DOCTYPE html>..."
}
```

### `delete_file`
حذف ملف من الموقع

**المدخلات:**
- `path` (string): مسار الملف المراد حذفه

### `list_files`
عرض قائمة الملفات والمجلدات في مسار معين

**المدخلات:**
- `path` (string, اختياري): مسار المجلد (افتراضياً: الجذر)

### `create_directory`
إنشاء مجلد جديد

**المدخلات:**
- `path` (string): مسار المجلد الجديد

### `move_file`
نقل أو إعادة تسمية ملف

**المدخلات:**
- `source` (string): المسار الأصلي
- `destination` (string): المسار الجديد

## 🔗 الاتصال بخادم MCP

### نقطة النهاية (API Endpoint)

```
https://page-ai.netlify.app/api/mcp
```

### استخدام MCP مع Claude Desktop

أضف التكوين التالي إلى ملف `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "website-manager": {
      "url": "https://page-ai.netlify.app/api/mcp",
      "transport": "http"
    }
  }
}
```

### استخدام MCP مع أدوات أخرى

يمكنك استخدام MCP SDK للاتصال بالخادم:

```javascript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';

const client = new Client({
  name: 'my-client',
  version: '1.0.0',
});

// الاتصال بالخادم
await client.connect({
  url: 'https://page-ai.netlify.app/api/mcp',
});

// استخدام الأدوات
const result = await client.callTool('read_file', {
  path: 'public/index.html',
});
```

## 🔒 الأمان

الخادم مزود بحماية ضد:

- ❌ الوصول إلى ملفات خارج دليل المشروع
- ❌ الوصول إلى مجلد `.git`
- ❌ الوصول إلى مجلد `node_modules`
- ❌ الوصول إلى ملفات `.env`

## 📁 هيكل المشروع

```
.
├── public/              # الملفات الثابتة (HTML, CSS, JS)
│   └── index.html      # الصفحة الرئيسية
├── netlify/
│   └── functions/      # Netlify Functions
│       └── mcp.js      # خادم MCP
├── src/
│   └── mcp-server.js   # نسخة standalone من خادم MCP
├── package.json        # تبعيات المشروع
├── netlify.toml        # إعدادات Netlify
└── README.md          # هذا الملف
```

## 🧪 اختبار الخادم

يمكنك اختبار الخادم بزيارة الموقع والضغط على زر "اختبر الاتصال"، أو باستخدام cURL:

```bash
curl https://page-ai.netlify.app/api/mcp
```

النتيجة المتوقعة:
```json
{
  "name": "Website Management MCP Server",
  "version": "1.0.0",
  "description": "MCP server for AI-powered website management",
  "capabilities": ["read_file", "write_file", "delete_file", "list_files", "create_directory", "move_file"]
}
```

## 📝 أمثلة الاستخدام

### مثال 1: قراءة ملف

```bash
# باستخدام MCP client
await client.callTool('read_file', {
  path: 'public/index.html'
});
```

### مثال 2: إنشاء صفحة جديدة

```bash
await client.callTool('write_file', {
  path: 'public/about.html',
  content: `<!DOCTYPE html>
<html>
<head><title>About</title></head>
<body><h1>About Us</h1></body>
</html>`
});
```

### مثال 3: عرض الملفات

```bash
await client.callTool('list_files', {
  path: 'public'
});
```

## 🌐 الدعم والمساعدة

- **موقع Netlify**: [page-ai.netlify.app](https://page-ai.netlify.app)
- **MCP Documentation**: [modelcontextprotocol.io](https://modelcontextprotocol.io)

## 📄 الترخيص

MIT License - يمكنك استخدام وتعديل المشروع بحرية.

---

تم البناء بواسطة الذكاء الاصطناعي ❤️ 🤖
