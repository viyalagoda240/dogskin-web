# 🐶 DogSkin Web Portal (vets & admins)

React + Vite web portal that talks to the DogSkin API. Dog owners use the Flutter app; this portal is for **veterinarians** and **administrators**.

## What's inside

**Vet**
- **Dashboard** — unclaimed cases, cases claimed by you, cases waiting for owner photos, and how often you agreed with the AI
- **Review queue** — filter by open / mine / waiting for photos / AI unsure; oldest first
- **Case page** — all photos (click to zoom), the AI's top-3 with confidence bars, owner and dog details, the dog's past scans, and messages with the owner
- **Review form** — confirm, correct the diagnosis, ask for more photos, or recommend a clinic visit; set affected area %, severity and urgency; write your opinion; add your own instructions; tick app instructions that don't apply (they're crossed out in the owner's app)
- **Claim / release** so two vets never review the same case
- **My reviews** and **profile** (clinic details, whether owners may see your phone number)

**Admin**
- **Dashboard** — users, scans, open cases, and the AI-vs-vet agreement rate (useful for your report)
- **Users & vets** — approve or revoke vet licenses, suspend, delete, create accounts
- **Care instructions** — add/edit/delete per disease and severity; medication is always locked until a vet confirms
- **Diseases** — add or hide diseases; codes must match the model's `labels.txt`
- **Model versions** — register a trained model with its classes, metrics and confidence threshold; the app reads the active one
- **App pages** — edit About, Disclaimer, Privacy, Terms shown in the mobile app
- **Activity log** — every admin action

## Run it on your computer

```bash
npm install
cp .env.example .env     # VITE_API_URL is already set to the hosted API
npm run dev              # http://localhost:5173
```

Sign in with your admin account, or register as a vet at `/register`.

## Deploy free on Vercel

```bash
git init
git add .
git commit -m "DogSkin web portal"
gh repo create dogskin-web --private --source=. --push
```

Then on vercel.com: **Add New → Project → dogskin-web**.

- **Framework preset:** Vite
- **Environment variable:** `VITE_API_URL` = `https://dogskin-api.vercel.app`
- Click **Deploy**

### Important: allow the portal in the API
The API only accepts browser requests from addresses you list. In the **dogskin-api** project on Vercel:

**Settings → Environment Variables → `CORS_ORIGINS`** =
```
https://dogskin-web-xi.vercel.app,http://localhost:5173
```
(use your real portal address), then **Redeploy** the API. Without this, the portal shows "Cannot reach the server" in the browser even though the API works.

## Notes
- Tokens are kept in `localStorage`, so closing the tab keeps you signed in. Always sign out on shared computers.
- The API sleeps when unused; the first request after a quiet period can take a few seconds.
- Owners who try to sign in here are told to use the mobile app instead.
