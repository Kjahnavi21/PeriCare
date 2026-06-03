# Railway Deployment Guide

## ✅ Code is Ready

The server is now configured to:
- Start even without Clerk configured (shows warnings instead of crashing)
- Listen on the PORT that Railway provides automatically
- Handle missing environment variables gracefully

## 🚀 Deployment Steps

### 1. Connect Your Repository to Railway

1. Go to [Railway Dashboard](https://railway.app)
2. Click **New Project**
3. Select **Deploy from GitHub repo**
4. Choose your repository (`peri`)
5. Railway will detect it's a Node.js project

### 2. Configure the Project

Railway should auto-detect:
- **Root Directory**: Set to `backend` (if deploying just the backend)
- **Start Command**: `npm start` (already in package.json)
- **Build Command**: Not needed (no build step)

### 3. Set Environment Variables

In Railway Dashboard → Your Project → **Variables** tab, add:

#### Required Variables:

1. **`CLERK_SECRET_KEY`**
   - Value: Your Clerk secret key (starts with `sk_`)
   - Get it from: [Clerk Dashboard](https://dashboard.clerk.com) → API Keys

2. **`MONGO_URI`**
   - Value: Your MongoDB connection string
   - Format: `mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority`
   - Get it from: MongoDB Atlas → Connect → Connect your application

#### Optional Variables (for full functionality):

3. **`OPENAI_API_KEY`**
   - For chat and report generation features
   - Get it from: [OpenAI Platform](https://platform.openai.com/api-keys)

4. **`GEMINI_API_KEY`**
   - For affirmations and cycle insights
   - Get it from: [Google AI Studio](https://makersuite.google.com/app/apikey)

### 4. Deploy

Railway will automatically:
- Install dependencies (`npm install`)
- Run `npm start` (which runs `node server.js`)
- Expose your app on a public URL

### 5. Verify Deployment

1. Check the **Deployments** tab for build logs
2. Look for: `✅ Clerk authentication middleware applied globally` or warnings (not crashes)
3. Check the **Logs** tab - should see: `🚀 Server running on port XXXX`
4. Test the health endpoint: `https://your-app.railway.app/`
   - Should return: `{"status":"Backend running"}`

## 🔧 Railway-Specific Settings

### Port Configuration
- Railway automatically sets `PORT` environment variable
- The server listens on `0.0.0.0` to accept external connections
- No manual port configuration needed

### Root Directory
If your repo has both frontend and backend:
- In Railway project settings, set **Root Directory** to `backend`
- Or deploy backend as a separate service

## 🐛 Troubleshooting

### Server keeps crashing?
- Check **Logs** tab in Railway
- Look for error messages about missing environment variables
- Verify all required variables are set in Railway dashboard

### "Cannot find module" errors?
- Make sure **Root Directory** is set to `backend` in Railway settings
- Railway should run `npm install` automatically

### API returns 500 errors?
- Check if `CLERK_SECRET_KEY` is set correctly
- Protected routes will return: `"Authentication service not configured"` if Clerk isn't set up
- Add the environment variable and Railway will auto-redeploy

### MongoDB connection fails?
- Verify `MONGO_URI` is correct
- Check MongoDB Atlas → Network Access → Add IP `0.0.0.0/0` (allow all)
- Check MongoDB user has read/write permissions

### Port already in use?
- Railway handles this automatically
- Don't hardcode ports - always use `process.env.PORT`

## 📝 Notes

- Railway provides `PORT` automatically - don't hardcode it
- Server listens on `0.0.0.0` to accept external connections
- Environment variables are set in Railway dashboard, not `.env` file
- Railway auto-redeploys when you push to your connected branch
