# คู่มือการนำขึ้นใช้งานจริง (GitHub + Netlify + Supabase)

ระบบนี้ออกแบบให้ทำงานแบบ **Local First** (ข้อมูลจำลองในเครื่อง) เพื่อให้ทดลองใช้งานได้ครบทุกฟังก์ชันทันที และแยกชั้นเชื่อมต่อข้อมูลไว้เพื่อให้สลับไปใช้ **Supabase** ได้ง่ายเมื่อพร้อมขึ้นระบบจริง

## 1. เตรียมฐานข้อมูล Supabase
1. สร้างโปรเจกต์ใหม่บน Supabase
2. เปิดเมนู **SQL Editor** แล้วคัดลอกเนื้อหาจากไฟล์ `supabase/schema.sql` ไปกด **Run** เพื่อสร้างตารางทั้งหมด (Groups A–E) พร้อม Index และเปิดใช้ RLS
3. ไปที่ **Project Settings → API** แล้วคัดลอกค่า:
   - `Project URL`
   - `anon / public key`
4. **คำแนะนำด้านความปลอดภัย**: หากเคยนำ Key ไปวางในไฟล์ HTML สาธารณะ แนะนำให้กด Rotate / สร้าง Key ใหม่ และเปิดใช้ Supabase Auth + ปรับ RLS Policy ก่อนเปิดให้พนักงานใช้งานจริง

## 2. นำโค้ดขึ้น GitHub
1. สร้าง Repository ใหม่บน GitHub (แนะนำเป็น **Private Repository**)
2. ตรวจสอบว่าไฟล์ `.env` อยู่ใน `.gitignore` และห้ามอัปโหลด Key จริงขึ้น GitHub
3. Push โค้ดทั้งหมดขึ้นสาขา `main`

## 3. Deploy ขึ้น Netlify
1. เข้าสู่ Netlify แล้วเลือก **Add new site → Import an existing project** เชื่อมกับ GitHub Repository
2. ตรวจสอบ Build settings (ตั้งค่าไว้แล้วใน `netlify.toml`):
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
3. เพิ่ม **Environment variables** ใน Netlify:
   - `VITE_DATA_MODE` = `local` (หรือเปลี่ยนเป็น `supabase` เมื่อเชื่อมต่อตารางและ Auth พร้อมแล้ว)
   - `VITE_SUPABASE_URL` = Project URL ของคุณ
   - `VITE_SUPABASE_ANON_KEY` = Anon key ของคุณ
4. กด **Deploy site** — หน้าบ้านพนักงานจะอยู่ที่ `/` และหลังบ้านผู้ดูแลระบบจะอยู่ที่ `/admin` (รีเฟรชหน้าได้ทันทีไม่ขึ้น 404)

## 4. บัญชีทดสอบเริ่มต้น (โหมด Local)
| บทบาท | รหัสพนักงาน | PIN | หน้าเข้าใช้งาน |
| :--- | :--- | :--- | :--- |
| พนักงานทั่วไป (Non-Social) | `10002` | `123456` | `/` |
| สมาชิก Social Media Club | `18733` | `123456` | `/` |
| สมาชิก Social Media Club | `10003` | `123456` | `/` |
| สมาชิก Social Media Club (AUTO) | `10004` | `123456` | `/` |
| หัวหน้าทีม (CLSM) | `30001` | `123456` | `/` |
| ผู้ดูแลระบบ (Project Admin) | `90001` | `123456` | `/admin` |
