# Vercel Deployment Checklist

## ✅ Code Changes Made

1. **Server Resilience**: Removed `process.exit(1)` - server now starts even without Clerk
2. **Error Handling**: Added graceful error handling for missing environment variables
3. **Vercel Config**: Created `vercel.json` for proper deployment

## 🔧 Steps to Deploy

### 1. Commit and Push Changes
```bash
git add backend/
git commit -m "Fix Vercel deployment - make server resilient to missing env vars"
git push
```

### 2. Set Environment Variables in Vercel

Go to: **Vercel Dashboard → Your Project → Settings → Environment Variables**

Add these variables:

#### Required:
- **`CLERK_SECRET_KEY`** 
  - Value: Your Clerk secret key (starts with `sk_`)
  - Environments: Production, Preview, Development

- **`MONGO_URI`**
  - Value: Your MongoDB connection string
  - Format: `mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority`
  - Environments: Production, Preview, Development

#### Optional (for full functionality):
- **`OPENAI_API_KEY`** - For chat and reports
- **`GEMINI_API_KEY`** - For affirmations

### 3. Redeploy

After adding environment variables:
1. Go to **Deployments** tab
2. Click **⋯** (three dots) on latest deployment
3. Click **Redeploy**

### 4. Verify

- Check deployment logs - should see "✅ Clerk authentication middleware applied globally" or warning messages (not crashes)
- Test health endpoint: `https://your-project.vercel.app/`
- Should return: `{"status":"Backend running"}`

## 🐛 Troubleshooting

### Still seeing crashes?
1. **Check if code is pushed**: Make sure you've committed and pushed the latest changes
2. **Check environment variables**: Verify they're set in Vercel dashboard
3. **Check deployment logs**: Look for the new warning messages (not just errors)

### Server starts but API returns 500?
- This is expected if `CLERK_SECRET_KEY` is missing
- Protected routes will return: `"Authentication service not configured"`
- Add the environment variable and redeploy

### MongoDB connection fails?
- Verify `MONGO_URI` is correct
- Check MongoDB Atlas network access (whitelist `0.0.0.0/0` for Vercel)
- Check MongoDB user permissions
