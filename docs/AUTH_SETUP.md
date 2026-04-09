# Auth Provider Setup

## 1. Google OAuth

### Google Cloud Console
1. Go to https://console.cloud.google.com/apis/credentials
2. Create a new OAuth 2.0 Client ID (Web application)
3. Add authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. For local dev, also add: `http://127.0.0.1:54321/auth/v1/callback`
5. Copy the **Client ID** and **Client Secret**

### Supabase Dashboard
1. Go to Authentication → Providers → Google
2. Toggle **Enable Google provider**
3. Paste Client ID and Client Secret
4. Save

### Expo (mobile)
- The OAuth flow uses `expo-web-browser` to open the Supabase OAuth URL
- No additional Google config needed — it uses the same web client ID
- For production, set your app's scheme in `app.json`:
```json
{
  "expo": {
    "scheme": "opcost"
  }
}
```

---

## 2. Apple Sign-In

### Apple Developer Portal
1. Go to https://developer.apple.com/account/resources/identifiers
2. Register a new **Services ID** (not App ID)
3. Enable **Sign in with Apple**
4. Configure the domain: `<your-project-ref>.supabase.co`
5. Add return URL: `https://<your-project-ref>.supabase.co/auth/v1/callback`
6. Generate a **private key** for Sign in with Apple
7. Note your **Team ID**, **Services ID**, and **Key ID**

### Supabase Dashboard
1. Go to Authentication → Providers → Apple
2. Toggle **Enable Apple provider**
3. Enter: Services ID, Team ID, Key ID, and paste the private key
4. Save

### App Store Requirement
If you offer Google Sign-In, Apple requires you to also offer Apple Sign-In. This is already handled.

---

## 3. Magic Link (Email OTP)

Enabled by default in Supabase. No additional setup needed.

For production, configure a custom SMTP provider in Supabase Dashboard → Authentication → SMTP Settings to avoid Supabase's rate-limited default sender.

---

## 4. Environment Variables

After setup, fill in your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<from Supabase dashboard → Settings → API>
SUPABASE_SERVICE_ROLE_KEY=<from Supabase dashboard → Settings → API>
```

For local dev (already running via `supabase start`):
```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<printed by supabase start>
SUPABASE_SERVICE_ROLE_KEY=<printed by supabase start>
```

Copy the same values with `EXPO_PUBLIC_` prefix for mobile.

---

## 5. Redirect URLs

### Web
- OAuth callback: `<origin>/auth/callback`
- Magic link confirm: `<origin>/auth/confirm`

### Mobile
- Uses `expo-auth-session`'s `makeRedirectUri()` which generates the correct scheme-based URL
- In production with EAS builds, set `scheme: "opcost"` in `app.json`

### Supabase Dashboard
Add all redirect URLs to Authentication → URL Configuration → Redirect URLs:
- `http://localhost:3000/auth/callback` (local web)
- `http://localhost:3000/auth/confirm` (local web)
- `https://yourdomain.com/auth/callback` (production web)
- `https://yourdomain.com/auth/confirm` (production web)
- `opcost://` (mobile deep link)
- `exp://127.0.0.1:8081` (Expo Go local dev)
