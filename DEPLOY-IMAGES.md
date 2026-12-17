# Նկարները Supabase Storage-ից → մեր սերվեր (Փուլ 1)

Նպատակը. բոլոր նկարները պահել և տալ **մեր VPS-ից** (`https://menus.am/uploads/...`),
Supabase Storage-ից կախվածությունը վերացնել։ Բազան այս փուլում **մնում է** Supabase-ում։

## Ինչպես է աշխատում

| | Առաջ | Հետո |
|---|---|---|
| Ֆայլը | Supabase bucket `menu-images` | `/var/www/menus-data/uploads/restaurants/<id>/<uuid>.webp` |
| Հղումը բազայում | `https://…supabase.co/storage/v1/object/public/menu-images/restaurants/…` | `https://menus.am/uploads/restaurants/…` |
| Ով է տալիս | Supabase | nginx (անմիջապես դիսկից, 1 տարի cache) |

- Ֆայլերի key-երը **նույնն են** (`restaurants/<id>/<uuid>.<ext>`), այնպես որ տեղափոխումը պարզապես prefix-ի փոփոխություն է։
- Ընտրությունը `.env`-ում է՝ `STORAGE_DRIVER=local | supabase`։ **Default-ը `supabase` է**, այսինքն՝ նոր կոդը deploy անելը ինքնին ոչինչ չի փոխում։
- Նկարի տեսակը որոշվում է **ֆայլի բայթերից**, ոչ թե բրաուզերի ասածից։ HTML/SVG-ն «նկար» անվան տակ չի անցնի (XSS-ի պաշտպանություն)։
- Գրելը ատոմար է (temp ֆայլ → `fsync` → `rename`), nginx-ը կիսատ ֆայլ երբեք չի տա։
- Ադմինի բաց մնացած հին էջը կարող է ուղարկել Supabase-ի հղում։ Backend-ը դա ավտոմատ փոխում է տեղական հղումով, եթե ֆայլն արդեն դիսկում է։ Այդպես «նկարը փոխվե՞լ է» ստուգումը սխալմամբ չի ջնջի նույն ֆայլը։
- Supabase-ի bucket-ը **ձեռք չի տրվում**. մինչև Փուլ 3 այն մնում է ամբողջական պահուստ։

## Նախքան սկսելը

```bash
ssh root@91.195.254.29
df -h /var/www                      # պետք է ≥ 2 GB ազատ (հիմա նկարները ~190 MB են)
grep -rn client_max_body_size /etc/nginx/   # կտեսնենք ներկա սահմանը
```

---

## 1 · STAGING (միշտ առաջինը)

### 1.1 Կոդը
```bash
cd /var/www/menus-staging
bash ops/backup-db.sh
git pull origin staging
cd backend && npm run build
pm2 restart api-staging --update-env      # driver-ը դեռ supabase է → ոչինչ չի փոխվել
cd ../frontend && npm run build && pm2 restart web-staging --update-env
```

### 1.2 Պանակը
```bash
mkdir -p /var/www/menus-staging-data/uploads
chmod 755 /var/www/menus-staging-data /var/www/menus-staging-data/uploads
```

### 1.3 Nginx
`ops/nginx-uploads.conf`-ի պարունակությունը տեղադրիր `staging.menus.am`-ի `server { }`-ի մեջ՝
`location / {`-ից **առաջ**, և `root`-ը դարձրու `/var/www/menus-staging-data`։
Եթե `client_max_body_size` արդեն կա այդ `server`-ում, երկրորդ անգամ մի՛ ավելացրու։
```bash
nano /etc/nginx/sites-available/staging.menus.am
nginx -t && systemctl reload nginx
```

### 1.4 `.env`
`/var/www/menus-staging/backend/.env`-ում ավելացրու (`SUPABASE_*`-ը **մի՛ ջնջիր**)․
```
STORAGE_DRIVER=local
UPLOAD_DIR=/var/www/menus-staging-data/uploads
PUBLIC_UPLOAD_BASE=https://staging.menus.am/uploads
```
⚠️ API-ն դեռ **մի՛ restart արա**. սկզբում ֆայլերը պատճենում ենք։

### 1.5 Ստուգում (ոչինչ չի փոխում)
```bash
cd /var/www/menus-staging/backend
npm run images:migrate -- --dry-run
```
Ցույց է տալիս, թե քանի հղում կա բազայում, քանիսը կներբեռնվեն, և արդյոք բազայի հետ կապը աշխատում է։

### 1.6 Ֆայլերի պատճենում (բազան չի փոխվում)
```bash
npm run images:migrate -- --copy
```
Ստուգիր, որ nginx-ը ֆայլը տալիս է (հղումը վերցրու `migration-reports/`-ի վերջին JSON-ից կամ ցանկացած `restaurants/...` ֆայլից)․
```bash
F=$(cd /var/www/menus-staging-data/uploads && find restaurants -type f | head -1); echo $F
curl -sI https://staging.menus.am/uploads/$F | grep -iE "^HTTP|content-type|cache-control"
# HTTP/2 200 · content-type: image/webp · cache-control: public, max-age=31536000, immutable
curl -sI https://staging.menus.am/uploads/restaurants/x.html | head -1   # 404 (միայն նկարներ)
```

### 1.7 Միացում + բազայի թարմացում (մեկը մյուսի հետևից)
```bash
pm2 restart api-staging --update-env
pm2 logs api-staging --lines 30 --nostream | grep -i "image storage"
# → Image storage: local disk /var/www/menus-staging-data/uploads → https://staging.menus.am/uploads/

npm run images:migrate -- --apply        # ներբեռնում է մնացածը + թարմացնում է բազան մեկ transaction-ով
pm2 restart api-staging                  # մաքրում է մենյուների cache-ը
```
`--apply`-ը բազան **չի փոխի**, եթե թեկուզ մեկ ներբեռնում ձախողվել է. պարզապես նորից գործարկիր։
Supabase-ում արդեն չեղած ֆայլերը (404) կցուցադրվեն ցուցակով. դրանք պետք է ադմինից նորից վերբեռնել։

### 1.8 Smoke test — staging.menus.am
- [ ] Մենյուներից մեկում բոլոր նկարները երևում են
- [ ] DevTools → Network → `supabase.co` ֆիլտրով **ոչ մի** հարցում
- [ ] Ադմին. նոր նկար վերբեռնել → երևում է, հղումը `staging.menus.am/uploads/...` է
- [ ] Ադմին. գոյություն ունեցող նկարի crop-ը նորից բացել → բացվում է
- [ ] Ադմին. նկարը ջնջել → `/var/www/menus-staging-data/uploads/...`-ից էլ է ջնջվում
- [ ] QR կոդի էջը. լոգոն QR-ի մեջ երևում է
- [ ] `npm run images:migrate -- --dry-run` → «Legacy URLs in DB»-ն 0 է (կամ միայն 404 եղածները)

---

## 2 · PRODUCTION (միայն staging-ը ստուգելուց հետո)

Նույն քայլերն են, այս տարբերություններով․

| | Staging | Production |
|---|---|---|
| Կոդը | `/var/www/menus-staging` | `/var/www/resturant-menu` |
| PM2 | `api-staging` / `web-staging` | `api` / `web` |
| Պանակ | `/var/www/menus-staging-data/uploads` | `/var/www/menus-data/uploads` |
| nginx | `staging.menus.am`, `root /var/www/menus-staging-data` | `menus.am`, `root /var/www/menus-data` |
| `PUBLIC_UPLOAD_BASE` | `https://staging.menus.am/uploads` | `https://menus.am/uploads` |

```bash
cd /var/www/resturant-menu && bash ops/backup-db.sh && git pull origin staging
cd backend && npm run build && pm2 restart api --update-env
cd ../frontend && npm run build && pm2 restart web --update-env
mkdir -p /var/www/menus-data/uploads && chmod 755 /var/www/menus-data /var/www/menus-data/uploads
nano /etc/nginx/sites-available/menus.am && nginx -t && systemctl reload nginx
nano /var/www/resturant-menu/backend/.env          # STORAGE_DRIVER / UPLOAD_DIR / PUBLIC_UPLOAD_BASE
cd /var/www/resturant-menu/backend
npm run images:migrate -- --dry-run
npm run images:migrate -- --copy
# curl -sI https://menus.am/uploads/<ֆայլ> → 200 image/webp
pm2 restart api --update-env
npm run images:migrate -- --apply
pm2 restart api
```
Վերջում նույն smoke test-ը `menus.am`-ի վրա (esperanto, pane)։

---

## Հետ վերադարձ (rollback)

```bash
cd /var/www/resturant-menu/backend
npm run images:migrate -- --rollback --yes     # բազայի հղումները → Supabase
# .env → STORAGE_DRIVER=supabase
pm2 restart api --update-env
```
- Rollback-ը Supabase-ին է վերադարձնում **միայն** այն հղումները, որոնց ֆայլը Supabase-ում իրոք կա։ Միացումից հետո վերբեռնված նկարները մնում են տեղական հղումով, որ չկոտրվեն։ Դրա համար nginx-ի `/uploads/`-ը **մի՛ հանիր**։
- Դիսկի ֆայլերը չեն ջնջվում։

## Ինչ է փոխվել կոդում

| Ֆայլ | Ինչ |
|---|---|
| `backend/src/uploads/storage/local-disk.storage.ts` | Դիսկի driver. ատոմար գրել, path traversal-ի պաշտպանություն, 0644/0755 |
| `backend/src/uploads/storage/supabase.storage.ts` | Հին driver-ը (rollback-ի համար) |
| `backend/src/uploads/image-type.ts` | Տեսակը բայթերից (JPEG/PNG/WebP/GIF) |
| `backend/src/uploads/storage-key.ts` | Սեփականության ստուգումը հիմա ճանաչում է երկու prefix-ն էլ |
| `backend/src/uploads/legacy-urls.ts`, `legacy-url.middleware.ts` | Հին հղումների ավտոմատ փոխարինում |
| `backend/src/uploads/migration/image-migration.ts` | Տեղափոխման տրամաբանությունը (թեստավորված) |
| `backend/prisma/migrate-images-to-local.ts` | CLI՝ `npm run images:migrate` |
| `ops/nginx-uploads.conf` | nginx-ի կարգավորումը |
| `backend/test/*` | +60 թեստ (`npm test`) |

## Հաջորդը (Փուլ 2–3)
- Բազան VPS-ի PostgreSQL-ին (կայքն էլ կարագանա. հիմա բազան ուրիշ ռեգիոնում է)։
- `/var/www/menus-data`-ի ամենօրյա backup **ուրիշ սերվեր**։ Փուլ 3-ից հետո Supabase-ն այլևս պահուստ չի լինի։
- Մի քանի շաբաթ անց՝ `SUPABASE_*`-ի հեռացում և Supabase նախագծի փակում։
