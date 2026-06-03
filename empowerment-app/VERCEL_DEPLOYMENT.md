# Vercel Deployment Guide for Frontend

## Prerequisites

1. **Railway Backend**: Make sure your backend is deployed on Railway at `https://peri-production.up.railway.app`
2. **Vercel Account**: Sign up at [vercel.com](https://vercel.com) if you don't have one
3. **GitHub Repository**: Your code should be pushed to GitHub

## Step 1: Install Vercel CLI (Optional but Recommended)

```bash
npm install -g vercel
```

## Step 2: Deploy via Vercel Dashboard

### Option A: Deploy from GitHub (Recommended)

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Click **"Add New..."** → **"Project"**
3. Import your GitHub repository (`peri`)
4. Configure the project:
   - **Framework Preset**: Other (or Expo)
   - **Root Directory**: `empowerment-app`
   - **Build Command**: `npm run web` (or `expo export:web` if available)
   - **Output Directory**: `.expo/web-build` (or `web-build`)
   - **Install Command**: `npm install`

### Option B: Deploy via CLI

```bash
cd empowerment-app
vercel
```

Follow the prompts:
- Link to existing project or create new
- Set root directory to `empowerment-app`
- Override build settings if needed

## Step 3: Set Environment Variables

In Vercel Dashboard → Your Project → **Settings** → **Environment Variables**, add:

### Required Variables:

1. **`EXPO_PUBLIC_API_URL`**
   - Value: `https://peri-production.up.railway.app`
   - Environments: Production, Preview, Development

2. **`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`**
   - Value: Your Clerk publishable key (starts with `pk_`)
   - Get it from: [Clerk Dashboard](https://dashboard.clerk.com) → API Keys
   - Environments: Production, Preview, Development

### Optional Variables:

- **`EXPO_PUBLIC_ENVIRONMENT`**: Set to `production` for production builds

## Step 4: Update Build Settings (if needed)

If Vercel doesn't auto-detect Expo, manually set:

- **Build Command**: `npm run web` or `npx expo export:web`
- **Output Directory**: `.expo/web-build` or `web-build`
- **Install Command**: `npm install`

## Step 5: Deploy

1. Click **"Deploy"** (if deploying from dashboard)
2. Or push to your connected branch (auto-deploys)
3. Wait for build to complete

## Step 6: Verify Deployment

1. Check deployment logs for errors
2. Visit your Vercel URL (e.g., `https://your-app.vercel.app`)
3. Test the app:
   - Should load the login screen
   - Should be able to connect to Railway backend
   - API calls should work

## Troubleshooting

### Build Fails

- **Error: "Cannot find module"**
  - Make sure `Root Directory` is set to `empowerment-app`
  - Check that all dependencies are in `package.json`

- **Error: "Expo not found"**
  - Make sure you're in the `empowerment-app` directory
  - Try: `npm install` locally first

### App Loads but API Calls Fail

- **Check `EXPO_PUBLIC_API_URL`**: Should be `https://peri-production.up.railway.app`
- **Check CORS**: Make sure Railway backend allows requests from your Vercel domain
- **Check Network Tab**: Look for CORS errors in browser console

### Clerk Authentication Not Working

- **Verify `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`** is set correctly
- **Check Clerk Dashboard**: Make sure your Vercel domain is added to allowed origins
- **Check API Keys**: Ensure publishable key matches your Clerk environment

### Environment Variables Not Working

- **Redeploy**: Environment variables require a new deployment
- **Check Variable Names**: Must start with `EXPO_PUBLIC_` for Expo to expose them
- **Check Environments**: Make sure variables are set for Production, Preview, and Development

## Custom Domain (Optional)

1. Go to **Settings** → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions

## Continuous Deployment

Vercel automatically deploys when you push to:
- `main` branch → Production
- Other branches → Preview deployments

## Notes

- The app uses Expo web, which builds a static web version
- For mobile apps (iOS/Android), use Expo's EAS Build service
- API calls go to Railway backend at `https://peri-production.up.railway.app`
- All environment variables must be prefixed with `EXPO_PUBLIC_` to be accessible in the app
