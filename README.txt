ARENA X V4.4 — SUPABASE CONNECTED BUILD

This build replaces the V4.3 local-only demo authentication and fake admin preview with Supabase Auth and database calls.

Configured project URL:
https://klyukiaicuxamfmxpyau.supabase.co

The publishable key is configured in app.js. It is intended for browser use. NEVER add a Supabase secret/service_role key to this repository.

EXPECTED DATABASE:
- public.user_roles(user_id, role), with the organiser account set to role='admin'
- public.tournaments(id, title, mode, slots, starts_at, rules)
- public.tournament_registrations(id, tournament_id, user_id, player_name)
- public.tournament_room_secrets(tournament_id, room_id, room_password)

IMPORTANT:
This build expects the database schema and RLS policies already applied in the Supabase project as discussed. In particular:
- tournaments: public SELECT; authenticated admin INSERT/UPDATE/DELETE
- registrations: authenticated users can INSERT only for themselves; SELECT available to display joined player names; admin management
- room secrets: SELECT only for the tournament's registered users or admins; admin management only
- user_roles: authenticated users can read their own role; admin check is enforced by RLS policies.

The app checks the authenticated user's role from user_roles before showing admin controls. Database RLS remains the actual security boundary; hiding admin controls in the UI is not security by itself.

DEPLOY:
1. Extract this ZIP.
2. In your GitHub repository, replace app.js and index.html with these updated files. Upload the other original assets unchanged.
3. Wait for GitHub Pages to redeploy, then open the site and refresh.
4. Test player signup/login first, then test admin login with the account already assigned role='admin'.
5. Test creating a test tournament, registering a separate player account, and confirming that only that registered account can read the room details.

KNOWN LIMITS:
- Teams and points are still local-device prototype features; they are not yet shared/server-backed.
- Leaderboard is still sample display data.
- Supabase JS is loaded from jsDelivr CDN, so the site needs internet access.
- If Supabase email confirmation is enabled, players must confirm their email before logging in.
- Do not use real room credentials until RLS has been tested with a non-admin account.


V4.5 SECURITY UI PATCH:
- Admin page navigation is blocked unless the current session role has been verified as admin.
- Admin login first signs out any previous session, then attempts fresh Supabase password authentication.
- Failed login clears client auth state and returns to the login page.
This is an additional UI guard only. Actual authorization must continue to be enforced by Supabase RLS policies. Test invalid credentials and verify that admin INSERT/UPDATE/DELETE requests are rejected for a non-admin account.


V4.6 GAME MODE SELECTOR
- Matches now opens a custom selection screen with only FULL MAP, CS, and LONE WOLF.
- Players select a category before seeing its tournaments.
- Admin tournament creation includes a separate Game mode field.
- IMPORTANT: In Supabase SQL Editor, run the V4.6 migration at the bottom of SUPABASE_SCHEMA.sql once before publishing tournaments with these categories. Existing tournaments default to Full Map.
- Keep the existing Supabase URL and publishable key in app.js unchanged.


V4.8 VISUAL BANNERS
This build adds original generated artwork images for Full Map, CS, and Lone Wolf cards, plus a real illustrated feature banner. Upload ALL files from this ZIP to the GitHub repository root and replace existing files. Do not upload only index.html/styles.css: the new JPG artwork files are required. The service worker cache version is bumped to v4.8. No new Supabase migration is required.
