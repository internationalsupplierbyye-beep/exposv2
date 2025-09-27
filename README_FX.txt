FX Exchange POS (GitHub Pages + Firestore)

✅ Profit = (SELL rate − BUY rate) × THB amount  (in MMK)
No “Check/Receive” — profit comes from the spread only.

Files
- index.html
- style.css
- app_fx_github.js
- README_FX.txt

Use
1) Rates
   - SELL (MMK/THB) = we sell THB to customer
   - BUY  (MMK/THB) = we buy THB from customer
   - THB per 100,000 MMK fields sync automatically.
   - Spread = SELL − BUY (shown, read-only).

2) Transaction
   - Type: SELL_THB (customer buys THB) or BUY_THB (customer sells THB).
   - Enter THB amount → Compute → MMK to collect/pay + Profit auto.
   - Save to Cloud → saved in Firestore.

3) Invoice/CSV
   - Open → Print or Save as PNG
   - Export CSV (all or current view)

Firebase Setup
- Auth → Enable Email/Password; create a staff user.
- Firestore → Create DB (Native)
- Rules (min):
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      match /records/{docId} {
        allow read, write: if request.auth != null;
      }
    }
  }
- Auth → Settings → Authorized domains → add <username>.github.io

GitHub Pages
- Put these files in a public repo root → Settings → Pages → build from main (root).