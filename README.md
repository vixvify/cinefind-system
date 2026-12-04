<div align="center">

<img src="assets/cinefind-logo.svg" alt="CineFind logo" width="104" height="104" />

# CineFind

**เลือกหนังที่ชอบ 5 เรื่อง แล้วค้นพบเรื่องถัดไปที่น่าดู**

CineFind ช่วยค้นหาหนังจากชุดข้อมูล TMDB และแนะนำหนังตามรสนิยมของคุณด้วยระบบแนะนำแบบ content-based

[เริ่มใช้งาน](#เริ่มใช้งาน) · [ฟีเจอร์](#ฟีเจอร์) · [วิธีใช้](#วิธีใช้) · [การตั้งค่า](#การตั้งค่า)

</div>

## โปรเจกต์นี้คืออะไร

CineFind เป็นเว็บค้นหาและแนะนำหนัง แบ่งเป็นสองส่วน: `app/` คือเว็บ Next.js สำหรับเลือกหนังและดูผลลัพธ์ ส่วน `service/` คือ API FastAPI ที่ประมวลผลคำแนะนำจากหนัง 5 เรื่องในคำขอเดียว โมเดลใช้ข้อมูลหนังจาก TMDB 5000 Movie Dataset และคำนวณความคล้ายด้วย TF-IDF และ cosine similarity

## ฟีเจอร์

- **ค้นหาหนัง** จากชื่อ ปีที่ฉาย และแนวหนังในแคตตาล็อก
- **เลือกหนังโปรด 5 เรื่อง** เพื่อใช้เป็นจุดเริ่มต้นในการแนะนำ
- **ดูผลแนะนำ 6 เรื่อง** หลังหน้าวิเคราะห์ พร้อมบันทึกเรื่องที่สนใจไว้ชั่วคราวบนหน้าผลลัพธ์
- **แสดงโปสเตอร์จาก TMDB** เมื่อใส่ API token; หากไม่มี token หรือรูปไม่พร้อม ระบบยังแสดงชื่อหนังและใช้งานต่อได้

## เริ่มใช้งาน

ต้องมี **Node.js 22.18+**, **Python 3.12+** และ npm ชุดข้อมูล CSV อยู่ใน `service/data/raw/` แล้ว

### ทางลัดด้วย Docker Compose

สร้างไฟล์โมเดลก่อนตามขั้นตอน [รันแบบแยกบริการ](#รันแบบแยกบริการ) แล้วสั่งจากโฟลเดอร์หลัก:

```sh
docker compose up --build
```

เปิด [http://localhost:3000](http://localhost:3000) โดย API จะอยู่ที่ [http://localhost:8000/docs](http://localhost:8000/docs)

### รันแบบแยกบริการ

ในเทอร์มินัลแรก ให้ติดตั้ง dependency และสร้างไฟล์โมเดล (ทำครั้งแรกหรือเมื่อข้อมูลเปลี่ยน):

```sh
cd service
python -m venv .venv
```

เปิด virtual environment ด้วย `source .venv/bin/activate` (macOS/Linux) หรือ `.\.venv\Scripts\Activate.ps1` (PowerShell) แล้วรัน:

```sh
python -m pip install -r requirements.txt
python -c "from pathlib import Path; Path('data/processed').mkdir(parents=True, exist_ok=True); Path('models').mkdir(parents=True, exist_ok=True)"
python -m scripts.build_model
python -m uvicorn app.main:app --reload
```

ในเทอร์มินัลที่สอง:

```sh
cd app
npm ci
npm run dev
```

เปิด [http://localhost:3000](http://localhost:3000) ค่าเริ่มต้นของแอปจะเรียก AI service ที่ `http://127.0.0.1:8000`

## วิธีใช้

1. ค้นหาหรือเลื่อนดูหนัง แล้วเลือกเรื่องที่ชอบให้ครบ 5 เรื่อง
2. กดปุ่มดูคำแนะนำและรอหน้าวิเคราะห์
3. เลือกดูหนังที่ระบบแนะนำ หรือกลับไปเปลี่ยน 5 เรื่องที่เลือก

## การตั้งค่า

โปสเตอร์เป็นฟีเจอร์เสริม คัดลอก `app/.env.example` เป็น `app/.env.local` แล้วตั้ง `TMDB_READ_ACCESS_TOKEN` หรือ `TMDB_API_KEY` จาก [TMDB API settings](https://www.themoviedb.org/settings/api) เก็บ key ไว้ฝั่งเซิร์ฟเวอร์เท่านั้น

หากรัน AI service ที่อื่น ให้ตั้ง `AI_SERVICE_URL` ใน `app/.env.local` หากย้าย CSV ให้ตั้ง `MOVIE_DATASET_PATH` เป็น path ของ `tmdb_5000_movies.csv` อ่านรายละเอียดใน [คู่มือแอป](app/README.md)

```text
app/       เว็บ Next.js, API route และหน้าผลแนะนำ
service/   FastAPI, ข้อมูลหนัง และโมเดลแนะนำ
compose.yaml
```

## ทดสอบ

```sh
cd app
npm test
npm run lint
npm run typecheck
npm run build
```

## License

เผยแพร่ภายใต้ [MIT License](LICENSE) ข้อมูลหนังมาจาก [TMDB 5000 Movie Dataset](https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata)
