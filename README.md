# ระบบขอเลื่อนกำหนดตรวจสอบอุปกรณ์

ตัวอย่างระบบสำหรับยื่นและพิจารณาคำขอเลื่อนกำหนดตรวจสอบอุปกรณ์ ใช้ NestJS, React, PostgreSQL และ Prisma อ่านข้อสมมติฐานของนโยบายและขอบเขตงานใน [DECISIONS.docx](DECISIONS.docx)

## โครงสร้าง

- `seed.sql` สร้างตาราง `app_user` และ `equipment` พร้อมข้อมูลตั้งต้น 5 ผู้ใช้และ 20 อุปกรณ์
- `backend/` API, Prisma schema, migration และ unit tests
- `frontend/` หน้าแสดงอุปกรณ์ ยื่นคำขอ และพิจารณาคำขอ
- `.github/workflows/ci.yml` ขั้นตอนตรวจ lint, build และ test ของโจทย์

## เริ่มใช้งานในเครื่อง

ต้องมี Node.js 20.19.5 ขึ้นไปและ npm, Docker Compose ที่เปิดใช้งาน Docker daemon อยู่ พอร์ต 55432, 3100 และ 5173 ต้องว่าง ชุดคำสั่งติดตั้ง ตรวจ lint, build และ test ผ่านบน Node.js 20.19.5 แล้ว

รันคำสั่งเหล่านี้จาก root ของ repo:

```bash
docker compose up -d
cd backend
npm ci
```

Docker โหลด `seed.sql` เฉพาะตอนสร้าง volume ฐานข้อมูลครั้งแรก หากเป็นฐานข้อมูลใหม่ที่ Docker เพิ่งโหลด seed ให้บันทึกว่า migration ตั้งต้นของสองตารางเดิมมีอยู่แล้ว แล้วจึงสร้างตารางคำขอ:

```bash
DATABASE_URL='postgresql://appuser:devpassword@127.0.0.1:55432/inspection' npx prisma migrate resolve --applied 20261123143219_init_equipment
DATABASE_URL='postgresql://appuser:devpassword@127.0.0.1:55432/inspection' npx prisma migrate deploy
```

คำสั่ง `migrate resolve` ใช้ครั้งเดียวกับฐานข้อมูลที่ `seed.sql` สร้างตารางตั้งต้นแล้ว หากเคย resolve หรือ deploy แล้ว ให้ใช้เฉพาะ `migrate deploy` ห้ามใช้ `resolve` เพื่อข้าม migration ที่ยังไม่เคยรันบนฐานข้อมูลใหม่ที่ไม่มีตารางตั้งต้น

เปิด backend ในเทอร์มินัลแรก:

```bash
cd backend
PORT=3100 DATABASE_URL='postgresql://appuser:devpassword@127.0.0.1:55432/inspection' npm run dev
```

เปิด frontend ในอีกเทอร์มินัล:

```bash
cd frontend
npm ci
npm run dev
```

เปิด `http://localhost:5173` หน้าเว็บส่ง `/api` ไป backend ที่ `http://localhost:3100` ผ่าน Vite proxy ฐานข้อมูลอยู่ที่ `localhost:55432` หากตั้ง `DATABASE_URL` ไว้ใน `backend/.env` ให้ตรวจว่าชี้ไปฐานข้อมูลนี้ก่อนรัน API หรือ migration

## ทดลองขั้นตอนหลัก

เลือกผู้ใช้ Somchai (ID 1, `requester`) แล้วดูรายการอุปกรณ์และยื่นคำขอ วันที่ใหม่ต้องอยู่หลังกำหนดตรวจปัจจุบัน ระบบเลือกบทบาทผู้พิจารณาตามเงื่อนไขใน `DECISIONS.docx` เปลี่ยนผู้ใช้เป็น Wichai (ID 3, `supervisor`) หรือ Anan (ID 5, `department_manager`) เพื่อดูเฉพาะคำขอที่เข้าบทบาทนั้นและอนุมัติหรือปฏิเสธ การอนุมัติจะปรับ `equipment.next_due_date`; การปฏิเสธจะไม่ปรับ

API ใช้ `X-User-Id` จากข้อมูล seed เพื่อจำลองผู้ใช้ ไม่ใช่ระบบยืนยันตัวตนจริง จุดหลักคือ `GET /equipment`, `POST /deferral-requests`, `GET /deferral-requests/pending`, `POST /deferral-requests/:id/approve` และ `POST /deferral-requests/:id/reject`

## ตรวจงาน

```bash
cd backend
npm run lint
npm run build
npm test
cd ../frontend
npm run lint
npm run build
```

CI ที่โจทย์ให้กำหนด Node.js 20 ผ่านขั้นตอนเดียวกันเมื่อทดลองในเครื่องด้วย Node.js 20.19.5 แต่ npm แจ้งเตือนว่า dependency สำหรับเครื่องมือพัฒนาบางตัวระบุ engine เป็น Node.js รุ่นใหม่กว่า จึงควรตรวจผล CI บน GitHub อีกครั้งเมื่อ push งาน
