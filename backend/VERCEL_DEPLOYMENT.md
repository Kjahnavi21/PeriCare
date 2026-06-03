# Vercel Deployment Guide

## Required Environment Variables

You need to set these environment variables in your Vercel project settings:

### 1. Go to Vercel Dashboard
- Navigate to your project → **Settings** → **Environment Variables**

### 2. Add the following variables:

#### Required Variables:
- `CLERK_SECRET_KEY` - Your Clerk secret key (starts with `sk_`)
- `MONGO_URI` - Your MongoDB connection string (e.g., `mongodb+srv://...`)

#### Optional but Recommended:
- `OPENAI_API_KEY` - For chat and report generation features
- `GEMINI_API_KEY` - For affirmations and cycle insights
- `PORT` - Server port (Vercel sets this automatically, but you can override)

### 3. How to Set Environment Variables in Vercel:

1. Go to your project on Vercel
2. Click **Settings** → **Environment Variables**
3. Click **Add New**
4. Enter the variable name (e.g., `CLERK_SECRET_KEY`)
5. Enter the value
6. Select environments: **Production**, **Preview**, and **Development** (or as needed)
7. Click **Save**

### 4. After Adding Variables:

- **Redeploy** your project for changes to take effect
- Go to **Deployments** → Click the three dots on latest deployment → **Redeploy**

## Project Structure

Make sure your `vercel.json` is in the `backend` directory if deploying from a monorepo, or at the root if deploying the backend as a standalone project.

## Troubleshooting

### Server crashes on startup:
- Check that all required environment variables are set
- Check the deployment logs in Vercel dashboard
- Ensure `CLERK_SECRET_KEY` starts with `sk_` and is the full secret key (not publishable key)

### Database connection fails:
- Verify `MONGO_URI` is correct
- Check MongoDB Atlas IP whitelist (add `0.0.0.0/0` for Vercel)
- Ensure MongoDB user has proper permissions

### API routes return 500 errors:
- Check that `CLERK_SECRET_KEY` is set correctly
- Verify the key is for the correct Clerk environment (production vs development)
