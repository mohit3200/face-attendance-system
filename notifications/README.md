# 🎭 FaceID Attendance — AI Face Recognition System

A premium, production-ready face attendance system using **face-api.js** + **Supabase**.

---

## 🚀 Quick Setup (5 minutes)

### Step 1: Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project
3. Copy your **Project URL** and **anon/public API key** from Settings → API

### Step 2: Configure the App
Open `js/config.js` and replace the placeholder values:
```js
const SUPABASE_URL      = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_PUBLIC_KEY';
```

### Step 3: Set Up the Database
In your Supabase Dashboard → **SQL Editor** → **New Query**, paste and run the full SQL from `js/config.js` (the block in the comment).

### Step 4: Enable Realtime
In Supabase Dashboard → **Database** → **Replication**, add the `attendance` table to the publication.

### Step 5: Enable Auth
In Supabase Dashboard → **Authentication** → **Providers**, make sure **Email** is enabled.

### Step 6: Open the App
Open `index.html` in a browser (Chrome recommended for best camera support).

> ⚠️ **HTTPS Required for Camera**: Use a local server like `npx serve .` or VS Code Live Server for camera access on local development.

---

## 📁 Project Structure

```
face-attendance/
├── index.html              # Main single-page app
├── css/
│   └── style.css           # Premium dark UI styles
├── js/
│   ├── config.js           # 🔧 CONFIGURE THIS FIRST — Supabase keys + SQL
│   ├── supabase-client.js  # Database helper functions
│   ├── face-engine.js      # face-api.js wrapper for detection & matching
│   ├── auth.js             # Login/signup/logout logic
│   ├── dashboard.js        # Stats, charts, realtime updates
│   ├── attendance.js       # Real-time camera attendance marking
│   ├── register.js         # Face registration (capture samples)
│   ├── reports.js          # Filterable reports + CSV export
│   └── app.js              # Router, app controller, toast notifications
└── README.md
```

---

## ✨ Features

| Feature | Details |
|---------|---------|
| **Face Detection** | SSD MobileNet v1 via face-api.js |
| **Recognition** | 128-dim embeddings, Euclidean distance matching |
| **Threshold** | Configurable 0.3–0.7 (default 0.50) |
| **Multi-face** | Detects all faces, marks the best match |
| **Duplicate Prevention** | One attendance per user per day |
| **Realtime** | Supabase Realtime subscriptions for live updates |
| **Privacy** | Only face embeddings stored, NO raw images |
| **Export** | CSV export with date/status filters |

---

## 🔒 Security Notes
- Face **embeddings** (128 numbers) are stored, never photos
- Row Level Security (RLS) enabled on all tables
- Users can only update their own profile
- Auth handled by Supabase (email + password, bcrypt hashed)

---

## 🖥️ Browser Support
- ✅ Chrome / Edge (recommended)
- ✅ Firefox
- ⚠️ Safari (limited camera API support)
- ❌ Internet Explorer (not supported)

---

## 📊 Database Schema

### `profiles` table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Links to auth.users |
| name | TEXT | User's full name |
| email | TEXT | User's email |
| face_data | JSONB | Array of embedding arrays |
| registered | BOOLEAN | Has face data |

### `attendance` table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Auto-generated |
| user_id | UUID | FK to profiles |
| date | DATE | YYYY-MM-DD |
| check_in_time | TIMESTAMPTZ | Full timestamp |
| status | TEXT | 'Present' or 'Absent' |
| confidence | FLOAT | Match confidence 0-1 |

---

## 🎨 Design
- **Theme**: Deep obsidian dark with electric indigo accents
- **Fonts**: Syne (display) + DM Sans (body)
- **Responsive**: Mobile-friendly with collapsible sidebar
- **Animations**: Face scan animation, counter animations, live badge

---

## 🛠️ Local Development
```bash
# Using Node.js serve
npx serve .

# Using Python
python -m http.server 8080

# Using VS Code
# Install "Live Server" extension and click "Go Live"
```

Then open `http://localhost:8080` (or whatever port).