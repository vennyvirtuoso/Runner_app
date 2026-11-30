# Relay — IIT Placement Runner War Room

A centralized, mobile-first real-time coordination app for IIT placement candidates and their runner squads, built with **Next.js (App Router)**, **Tailwind CSS**, and **Supabase Realtime**, ready for 1-click deployment on **Vercel**.

## Key Features

- **Multi-Candidate War Rooms:** You and your friends each create your own private War Room and add/invite your respective runners. One account can be a **Candidate** in your own War Room and a **Runner** in friends' War Rooms simultaneously.
- **1-Tap Live Interview Status & Timer:** Flip between `FREE`, `IN INTERVIEW` (with company, round, room, and ticking timer), `ON THE WAY`, `BREAK`, and `OFFER / DONE`.
- **Structured Interview Call Cards:** Runners log incoming company POC calls in 5 seconds (urgency badge, room/venue, POC phone, 1-tap action chips, and `I'm Handling POC` claim state so runners never double-call a coordinator).
- **Walk-Out Briefing:** The moment you finish an interview, unseen calls logged while you were inside are surfaced at the top — automatically sorted by **Urgency** and your **Company Priority Shortlist (#1, #2, #3...)**.
- **Direct Runner Roster & WhatsApp Invites:** Add your runners' names & phone numbers, share your 6-character Squad Code or 1-tap WhatsApp join link (`/?join=CODE&name=...`), and track each runner's station (`Holding Phone`, `At LHC`, etc.).
- **Zero-Config Demo Mode + Live Supabase Mode:** Works out-of-the-box locally with cross-tab `BroadcastChannel` real-time sync, and upgrades seamlessly to real multi-device sync when Supabase env vars are added.

---

## Run Locally (Instant Demo Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use the **Demo Switch** bar (or open two browser tabs as **Vijendra** and **Rahul**) to test live Candidate ↔ Runner sync immediately.

---

## Deploy Live on Vercel with Supabase (Free Tier — ~3 mins)

### 1. Create a Free Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Open **SQL Editor → New Query**, paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Go to **Authentication → Providers**:
   - Enable **Anonymous Sign-Ins** (for 1-tap Name + Phone check-in with zero password friction), and/or
   - Enable **Google** OAuth if you want Google Sign-In.
4. Go to **Project Settings → API** and copy:
   - `Project URL` (`NEXT_PUBLIC_SUPABASE_URL`)
   - `anon public` key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)

### 2. Deploy to Vercel
1. Push this repo to GitHub and import it in [vercel.com/new](https://vercel.com/new).
2. Add Environment Variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Click **Deploy**! Students can open the Vercel URL on their phones and tap **Add to Home Screen** (PWA ready).
