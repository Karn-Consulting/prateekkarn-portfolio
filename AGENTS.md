# Architecture rules

- Use the shared Footer component on the homepage and secondary pages so contact details, legal links, and footer presentation remain consistent.
- Visitor locations use browser-resolved public IP hints and server-side geolocation, not proxy location headers; these analytics hints must never authorize access.