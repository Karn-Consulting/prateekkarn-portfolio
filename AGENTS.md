# Architecture rules

- Use the shared Footer component on the homepage and secondary pages so contact details, legal links, and footer presentation remain consistent.
- Visitor locations use browser-resolved public IP hints and server-side geolocation, not proxy location headers; these analytics hints must never authorize access.
- The visits dashboard is admin-only through row-level security (`has_role` + `user_roles`, owners listed in `dashboard_owners`); never gate it in the browser alone, because visit rows hold IP-based details.
- AI visit summaries are written in an edge function from SQL aggregates only (`weekly_visit_stats`), so no IP address or single visit row is ever sent to the model.
