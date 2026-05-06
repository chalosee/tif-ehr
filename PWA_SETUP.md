# TIF E-HR — คู่มือติดตั้ง PWA

## ไฟล์ที่เพิ่มเข้ามา

```
public/
  manifest.json          ← PWA manifest (ชื่อแอป, สี, icon)
  sw.js                  ← Service Worker (Offline support)
  favicon.ico
  icons/
    icon-72x72.png
    icon-96x96.png
    icon-128x128.png
    icon-144x144.png
    icon-152x152.png     ← iOS homescreen icon
    icon-192x192.png     ← Android icon (main)
    icon-384x384.png
    icon-512x512.png     ← Android splash / maskable
index.html               ← อัปเดต: เพิ่ม PWA meta tags + SW registration
vite.config.ts           ← อัปเดต: publicDir + build options
```

---

## วิธี Deploy (ต้องใช้ HTTPS เท่านั้น — PWA บังคับ)

### ตัวเลือก A: Netlify (แนะนำ — ฟรี + ง่ายที่สุด)
1. `npm run build` → ได้โฟลเดอร์ `dist/`
2. ไปที่ https://netlify.com → Drop the `dist/` folder
3. ได้ URL เช่น `https://tif-ehr.netlify.app`
4. แชร์ลิงก์ให้พนักงาน → กด "Add to Home Screen"

### ตัวเลือก B: Cloudflare Pages (ฟรี)
1. `npm run build`
2. Push ขึ้น GitHub repo
3. Connect repo ใน https://pages.cloudflare.com

### ตัวเลือก C: Self-hosted (VPS / server)
```bash
npm run build
# Copy dist/ ไปยัง nginx web root
# ต้องมี SSL certificate (Let's Encrypt ฟรี)
```

---

## วิธีที่พนักงานติดตั้งบนมือถือ

### Android (Chrome)
1. เปิด URL ของแอปใน Chrome
2. รอ 3 วินาที → แบนเนอร์ "ติดตั้ง TIF E-HR" จะขึ้น
3. กด **ติดตั้ง** → แอปจะอยู่บน Home Screen
4. (ถ้าแบนเนอร์ไม่ขึ้น: Chrome menu ⋮ → "Add to Home Screen")

### iPhone / iPad (Safari)
1. เปิด URL ใน **Safari** (ต้องเป็น Safari เท่านั้น)
2. กดปุ่ม Share 📤 (ตรงกลางล่าง)
3. เลือก **"Add to Home Screen"**
4. กด **Add** → icon จะอยู่บน Home Screen

---

## ข้อจำกัด PWA vs Native App

| ฟีเจอร์ | PWA | Native (.apk/.ipa) |
|--------|-----|-------------------|
| ไม่ต้อง App Store | ✅ | ❌ ต้องผ่าน Store |
| ทำงาน Offline | ✅ (ข้อมูล cache) | ✅ |
| Push Notification | ✅ Android / ❌ iOS < 16.4 | ✅ |
| ใช้ Google Sheets | ✅ | ✅ |
| ไอคอนบน Home Screen | ✅ | ✅ |
| อัปเดตอัตโนมัติ | ✅ (ไม่ต้องลง app ใหม่) | ❌ ต้อง update |

---

## หมายเหตุ
- Google Sheets API calls จะไม่ถูก cache (ข้อมูลจริงเสมอ)
- Service Worker จะ cache โค้ดและ assets → โหลดเร็วขึ้นมาก
- iOS 16.4+ รองรับ Push Notification ผ่าน PWA แล้ว
