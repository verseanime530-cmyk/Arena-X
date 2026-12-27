ARENA X V4.2 — visual refresh + live tournament countdown

UPLOAD
1. Extract this ZIP.
2. Upload the CONTENTS of arena_x_web_v3 into the ROOT of your GitHub Arena-X repository.
3. Replace old files, including sw.js, app.js, index.html and styles.css.
4. Keep battle-royale-banner.png in the same root folder.
5. Commit changes. After deployment, reload the website and clear browser cache if old UI remains.

WHAT CHANGED
- Cleaner, higher-contrast header/hero and tournament UI.
- Live countdown on every tournament card, updating every second using the device's local timezone.
- Countdown shows days/hours/minutes/seconds and switches to MATCH STARTED after the scheduled time.
- Admin can add Room ID/password when creating an event and update/share them later through Manage tournaments > Edit room.
- Registered players see room credentials in tournament details; non-registered visitors see an announcement message instead.
- Service-worker cache version updated.

IMPORTANT SECURITY STATUS
The current GitHub Pages app is still a FRONT-END LOCAL PREVIEW. Its admin email screen is NOT secure authentication and localStorage is not an online database. Do not use it to protect real room credentials or private player data yet.

A secure backend starter is included as SUPABASE_SCHEMA.sql. It creates database tables and row-level security policies for admin-only tournament management, public player-name registration, and room details visible only to registered players or admins. It is NOT connected automatically. Before calling the admin panel secure, you must create a Supabase project, enable verified email authentication, run the SQL, add the admin's Auth user UUID to public.arena_admins, and connect the website using the Supabase project URL and publishable/anon key. Never put a service-role key or password in app.js or share it in chat.

No cash prizes, betting, or paid entry features are included. This is an independent community esports project and is not affiliated with Garena or Free Fire.
