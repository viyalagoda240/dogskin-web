# DogSkin Project — Handover & Next Steps
**Date:** 20 September 2026  
**Student:** Y. M. N. M. Yapa (SH/8530) — Tech Titans, Rajarata University of Sri Lanka  
**Group:** Tech Titans (5 members)

---

## What is already done ✅

| Part | Status | Where it lives |
|---|---|---|
| Dataset pipeline (Colab notebook) | Done | Google Drive → `dog_skin_dataset_v2.zip` |
| Model training (Colab notebook) | Done | Google Drive → `dog_skin_models/` |
| Trained model (TFLite, 6 classes) | Done | `dogskin_mobile/assets/model/` |
| Backend API (Node.js / Express) | Live | https://dogskin-api.vercel.app |
| Database (MySQL) | Live | Aiven free tier |
| Image storage | Live | Cloudinary (cloud name: da36zigd) |
| Email (verification codes) | Live | Brevo API |
| Flutter mobile app | Working | GitHub: viyalagoda240/dogskin-app |
| React web portal (code) | Built, not deployed | dogskin-web.zip (download from Claude) |

---

## GitHub repositories (account: viyalagoda240, all private)

- **API:** https://github.com/viyalagoda240/dogskin-api
- **Flutter app:** https://github.com/viyalagoda240/dogskin-app
- **Web portal:** NOT pushed yet (see step 2 below)

---

## Admin account
- **Email:** admin@dogskin.com
- **Password:** Admin12345
- **URL (local):** http://localhost:5173 (after deploying: https://dogskin-web.vercel.app)

---

## Services and their dashboards

| Service | Dashboard | Purpose |
|---|---|---|
| Vercel | vercel.com (account: diludesh) | Hosts the API (and soon the web portal) |
| Aiven | console.aiven.io | MySQL database |
| Cloudinary | cloudinary.com (cloud: da36zigd) | Stores scan photos |
| Brevo | app.brevo.com | Sends email verification codes |
| GitHub | github.com/viyalagoda240 | Code repositories |

---

## Files on your Mac (~/Downloads/files/)

```
dogskin-api/          ← Node.js backend (deployed to Vercel)
dogskin_mobile/       ← Flutter app (the runnable project)
dogskin_app/          ← source zip (not runnable, ignore)
dogskin-web/          ← React web portal (run npm install, then npm run dev)
```

---

## STEP 1 — Build the Android APK

```bash
cd ~/Downloads/files/dogskin_mobile
flutter build apk --release
```

APK output: `build/app/outputs/flutter-apk/app-release.apk`

- Open `build/app/outputs/flutter-apk/` in Finder
- Share `app-release.apk` via WhatsApp / Google Drive with your group
- To install on a phone: enable "Install unknown apps" in Android settings, then open the APK file

---

## STEP 2 — Deploy the web portal on Vercel

### 2a. Set it up locally first

```bash
cd ~/Downloads/files/dogskin-web
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173 → sign in as admin@dogskin.com / Admin12345  
Check the dashboard loads.

### 2b. Push to GitHub

```bash
cd ~/Downloads/files/dogskin-web
git init
git config user.name "dilshan udesh"
git config user.email "viyalagoda240@gmail.com"
git add .
git commit -m "DogSkin web portal"
gh repo create dogskin-web --private --source=. --push
```

### 2c. Deploy on Vercel

1. Go to **vercel.com** → **Add New → Project**
2. Import **viyalagoda240/dogskin-web**
3. Framework preset: **Vite**
4. Add environment variable: `VITE_API_URL` = `https://dogskin-api.vercel.app`
5. Click **Deploy**

Your portal address will be something like `https://dogskin-web.vercel.app`

---

## STEP 3 — Allow the portal in the API (CORS)

After the portal is deployed:

1. Go to **vercel.com** → open the **dogskin-api** project
2. **Settings → Environment Variables**
3. Add: `CORS_ORIGINS` = `https://dogskin-web.vercel.app,http://localhost:5173`
4. Click **Save**, then go to **Deployments → Redeploy** (the latest deployment)

Without this the portal shows "Cannot reach the server" in the browser.

---

## STEP 4 — First admin setup (in the web portal)

Sign in as **admin@dogskin.com / Admin12345**

### 4a. Diseases
- Go to **Admin → Diseases**
- Find **Bacterial dermatosis** → click **Hide**
  (the model does not predict this class, so it should not appear in the app)

### 4b. Register the AI model
- Go to **Admin → Model versions → + Register model**
- Fill in:
  - Version: `effb0-v2`
  - Backbone: `efficientnetb0`
  - Threshold: `60` (%)
  - Tick these 6 classes: `demodicosis`, `dermatitis`, `fungal_infection`, `healthy`, `hypersensitivity`, `ringworm`
  - Tick **Make this the active model**
- Click **Register**

### 4c. Add care instructions
- Go to **Admin → Instructions → + Add instruction**
- Add at least 2–3 instructions per disease (write these with a vet's input)
- Example categories: Home care, When to see a vet, Hygiene, Prevention

### 4d. Edit app pages
- Go to **Admin → App pages**
- Write the **About** text (what DogSkin is, who made it, university name)
- Write the **Medical disclaimer** (AI is not a diagnosis, always see a vet, etc.)

---

## STEP 5 — Approve a vet and test the full flow

1. Go to http://localhost:5173/register (or the Vercel URL)
2. Register a vet account (use a real email you can check)
3. Check that email for the verification code and verify
4. Sign back in as **admin@dogskin.com / Admin12345**
5. Go to **Admin → Users & vets** → find the new vet → click **Approve**
6. Sign in as the vet
7. Go to **Vet → Review queue** → you should see the "Hypersensitivity" scan waiting
8. Click **Open** → **Claim this case** → write your review → **Send review to owner**
9. Open the mobile app and check that the scan report has been updated

---

## STEP 6 — For the research report

Useful numbers to include:

- **Dataset:** classes × images per class (after augmentation), train/val/test split
- **Model:** EfficientNet-B0, 2-stage training (warm-up 15 epochs + fine-tune 21 epochs)
- **Results:** Val accuracy ~82%, Val AUC 0.970
- **System:** Flutter (on-device AI) + Node.js API + MySQL + Cloudinary + Brevo
- **AI-vs-vet agreement rate:** shown in Admin → Dashboard after a few reviews
- **Screenshots to include:** login, scan screen, AI result, report screen, vet review page, admin dashboard

---

## Useful commands (quick reference)

```bash
# Run the API locally
cd ~/Downloads/files/dogskin-api && npm start

# Run the Flutter app
cd ~/Downloads/files/dogskin_mobile && flutter run

# Run the web portal
cd ~/Downloads/files/dogskin-web && npm run dev

# Push API code changes
cd ~/Downloads/files/dogskin-api && git add . && git commit -m "update" && git push
# (Vercel redeploys automatically)

# Push Flutter app changes
cd ~/Downloads/files/dogskin_mobile && git add . && git commit -m "update" && git push

# Build a new APK after changes
cd ~/Downloads/files/dogskin_mobile && flutter build apk --release

# Run API tests
cd ~/Downloads/files/dogskin-api && npm run test:e2e

# Create a new admin account
cd ~/Downloads/files/dogskin-api && npm run create-admin -- "Name" email password
```

---

## Known issues / things to watch

1. **Vercel free plan sleeps** when unused. The first request after quiet time takes 5–10 seconds. This is normal.
2. **Brevo free plan** — emails sometimes land in Spam. Tell users to check the Spam folder during registration.
3. **Bacterial dermatosis** is in the database but NOT in the model. Hide it in Admin → Diseases.
4. **The model was trained on stock photos**, not real clinic photos. Accuracy on real photos may be lower. This is expected and should be mentioned in the report's limitations section.
5. **NDK warning during Flutter build** — ignore the "Premature EOF" NDK warning if it appears. The APK still builds.
6. **flutter doctor** shows a licence warning for Android. This does not stop the build. Ignore it.

---

*Generated by Claude (Anthropic) on 20 September 2026*
*DogSkin — Final Year Research Project, ICT, Rajarata University of Sri Lanka*
