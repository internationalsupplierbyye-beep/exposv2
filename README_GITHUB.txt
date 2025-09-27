GitHub Pages + Firestore (Email/Password Login)

Files
- index.html
- style.css
- app_github_cloud.js
- README_GITHUB.txt (this file)

Firebase Setup
1) Authentication → Sign-in method → Enable **Email/Password**.
   - Create at least one user for your staff.
2) Firestore → Create database (Native mode).
3) Firestore Rules (simple; any signed-in user can read/write):
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /records/{docId} {
         allow read, write: if request.auth != null;
       }
     }
   }
   Publish the rules.

GitHub Pages Hosting
1) Create a public repo (e.g., exchange-pos). Put these 3 files in the repo root.
2) Commit & push.
3) Repo → Settings → Pages → Build from **main** branch (root) → Save.
4) Wait until the site is live at: https://<username>.github.io/<repo>/
5) Firebase Console → Auth → **Settings** → Authorized domains → Add:
   - <username>.github.io
   - (If using a custom domain: yourdomain.com)

Common Issues
- "This domain is not authorized": add your GitHub Pages domain in Authorized domains.
- "insufficient permissions": you’re not logged in or rules aren’t published.
- Nothing loads: hard refresh (Ctrl/Cmd+Shift+R) or append ?v=1 to bust cache.

Usage
- Click **Login** → Email/Password → Save transactions.
- All connected users see the same records in real time.
- Use **Export CSV** and **Invoice → Print/PNG** for receipts.
