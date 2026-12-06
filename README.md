# Jea's Brew & Bites

## Customer sign-in setup

The site is static and hosted on GitHub Pages. Sign-in is provided by Supabase Auth; set up a Supabase project before using the login page:

1. In Supabase, enable **Authentication → Providers → Email** and choose whether email confirmation is required.
2. In **Authentication → URL Configuration**, set the site URL to `https://chimechimy-ux.github.io/Jea-s-Brew-and-Bites/`. Add that URL and `https://chimechimy-ux.github.io/Jea-s-Brew-and-Bites/**` to the allowed redirect URLs so confirmation links can preserve the checkout return path. Add local development URLs if needed.
3. Copy the project URL and its public publishable key (or legacy anon key) from the Supabase project API settings into `auth-config.js`.
4. Open `login.html` on the deployed site and test registration, confirmation (if enabled), sign-in, and sign-out. Test that an unsigned visitor can build a basket but is prompted to sign in before sending an order.

Only the project URL and public publishable/anon key belong in `auth-config.js`; these values are intended for browser use. **Never put a Supabase service-role or secret key in this repository or frontend.** Configure appropriate Row Level Security policies for any data accessed from the browser.

New sign-ups are customer accounts. Do not let users choose a staff/admin role in the form. Staff roles must be assigned through a trusted server-side process using Supabase's Admin API, and any privileged data or actions must be separately protected by server-side checks and database policies. The login page only displays a role claim from trusted `app_metadata`; it does not secure the public website or create a staff dashboard.

The checkout gate checks for a valid Supabase user before opening the Messenger or email order flow. Because this GitHub Pages site has no order backend and sends orders directly to those services, the browser gate is a user-flow restriction, not server-enforced authorization.
