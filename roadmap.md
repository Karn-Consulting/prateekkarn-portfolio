# Roadmap

- [x] Tag every visit as human / datacenter / vpn / unknown in the visits table
- [x] Backfill existing rows with their label
- [x] Verify the live logging service saves the label on a real visit
- [x] Answer: how email works after buying a domain here (email marketing setup)
- [x] Answer: when the Pro plan expires

- [x] Add a private weekly visits dashboard at /dashboard
- [x] Show likely human traffic, locations, referral sources and pages from SQL totals
- [x] Use AI Gateway to write and save a weekly summary (first summary: 14–20 December)
- [x] Verify summary generation and anonymous-access rejection; check desktop and phone layouts with mocked sign-in
- [ ] Check the real owner sign-in and Refresh summary flow — waits for the owner to sign in (temporary test-user creation was declined)

- [x] Rebuild the Executive Dashboard and Attribution Simulator demos inside the site (sample data), replacing the dead .in embeds

- [x] Load secondary pages only when visited, keeping the homepage eager
- [x] Serve resized WebP images and lazy-load below-the-fold media without changing the design
- [x] Verify the production bundle, key routes, passcodes and responsive layouts after the speed work

- [x] Save a visit even when the visitor leaves quickly or the address lookup is slow
