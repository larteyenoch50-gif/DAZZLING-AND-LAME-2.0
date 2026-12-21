# Dazzling & Lame (members-only site)

Same pages and look as the design prototype, with sign-in and saving on top.
- `pages/` the prototype pages. `engine.js` + `store.js` + `app.js` run them on Firebase.
- Collections all start with `v2_` so the old site is untouched. Rules: `firestore-rules-to-add.txt`.
- Admin email is set in `data.js`. Test without Firebase: add `?demo=1` to the address.
- Never put member emails or phone numbers in these files; they live in the database only.
