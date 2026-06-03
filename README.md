# PeriCare

A wellness app for women navigating perimenopause. Track how you feel day to day, watch your own patterns emerge, and ask questions in a calm, non-medical space built around your data instead of a one-size-fits-all standard.

Built at HackViolet 2026.

## About

Women over 40 going through perimenopause often have very little in the way of clear, accessible support. Most apps and advice feel overwhelming, overly medical, or flat-out contradictory. PeriCare is meant to be a safe, accessible space where someone can understand her own body without pressure or confusion.

The core idea is learning from yourself rather than comparing to a norm. Instead of telling users what is "normal," PeriCare surfaces the correlations in their own logs, like how certain nutrition habits line up with their energy, so each person can figure out what actually works for her body. Everything stays strictly non-medical and reflective by design.

## Demo

[![Watch the PeriCare demo](https://img.youtube.com/vi/iTDbtoGeGgw/maxresdefault.jpg)](https://youtu.be/iTDbtoGeGgw)

▶️ **[Watch the demo on YouTube](https://youtu.be/iTDbtoGeGgw)**

The video walks through the full flow end to end. To run it yourself, see [Running locally](#running-locally).

## What it does

- **Quick daily logging.** Track energy, mood, movement, nutrition, sleep, and symptoms in a few taps, so check-ins stay easy to keep up with.
- **Pattern-based insights and reports.** Rather than scoring you against a standard, PeriCare looks for correlations in your own data and turns them into reports that teach you about your own experience.
- **Cycle tracking.** A tracker that gives the rest of the app context about where you are.
- **A growing plant.** Your progress is visualized as a plant that grows with consistent check-ins, a gentle motivator rather than streak pressure.
- **Non-medical AI chat.** A friendly chatbot answers questions and explains your patterns using your own data, while staying firmly out of medical-advice territory.

## Tech stack

**Frontend** (`empowerment-app/`)
- React Native with Expo, targeting iOS, Android, and Web, written in TypeScript
- React Navigation (native stack and bottom tabs)
- Clerk for authentication, with tokens cached via expo-secure-store
- react-native-svg for the plant and botanical visualizations

**Backend** (`backend/`)
- Node.js and Express REST API
- MongoDB Atlas with Mongoose
- Clerk SDK for verifying auth on protected routes
- Google Gemini (gemini-1.5-flash) for the chatbot, insights, and reports

Deployment was handled through Railway (backend) and Vercel (frontend web export).

## Architecture

```
pericare/
├── backend/                 Express API
│   ├── server.js            app setup, route mounting, Clerk + Mongo
│   ├── middleware/auth.js    Clerk auth, resolves the request to a user
│   ├── models/              Mongoose schemas (User, DailyLog, CycleData, ChatHistory, MonthlyReport)
│   └── routes/              logs, cycle, chat, insights, reports, plant, affirmations
└── empowerment-app/         Expo / React Native client
    ├── screens/             Home, Cycle, DailyLog, Chat, Insights, Garden, Login, Signup
    ├── components/          animations and shared UI
    ├── config/api.ts        backend base URL resolution
    └── hooks/useAuthFetch.ts authenticated fetch wrapper
```

The frontend talks to the backend over a REST API. Every data route is behind auth, so requests carry a Clerk token that the backend verifies and maps to the signed-in user. Each feature reads from the same per-user data, which is what keeps the feedback consistent across the chat, insights, and reports.

## How the AI works

The chat, insights, and reports call Google Gemini. Before each request, the backend assembles context from the user's recent logs and cycle data and passes it to the model. That grounding is what lets the chatbot explain your patterns from your own data, and the prompt is shaped to keep responses supportive and non-medical rather than prescriptive.

When no Gemini key is configured, the app falls back to context-aware scripted responses built from the same user data. This keeps things working in local development and demos without a key, and degrades gracefully instead of erroring out.

## Running locally

You need Node 18 or newer, a MongoDB connection string (MongoDB Atlas works), and a Clerk project. A Gemini key is optional, without it the AI uses the scripted fallback described above.

**Backend**

```bash
cd backend
npm install
cp .env.example .env   # then fill in your own values
npm start
```

The API runs on port 5000 by default. Required environment variables are listed in `backend/.env.example`:

- `CLERK_SECRET_KEY` for verifying auth
- `MONGO_URI` for the database
- `GEMINI_API_KEY` for live AI responses (optional, falls back to scripted responses if unset)

**Frontend**

```bash
cd empowerment-app
npm install
npm start
```

This opens Expo. Press `w` for web, or scan the QR code with the Expo Go app on your phone. Point the client at your backend with the `EXPO_PUBLIC_API_URL` environment variable, or rely on the localhost default in `config/api.ts` for local development. You will also need a Clerk publishable key for the client.

## Challenges and what we learned

The hardest part was balancing meaningful insight with emotional safety. We wanted to give people something useful without slipping into medical advice, without overwhelming them, and with visual rewards that motivate instead of pressure. Building for a sensitive user group taught us a lot about calm, reassuring UI and about using AI to support reflection rather than to prescribe or judge.

## What's next

- A community aspect so users do not feel alone in it
- Deeper nutrition and movement tracking
- Connecting users with the right medical resources and professionals when they want personalized, expert support

## My role

PeriCare was built by a team at HackViolet 2026. I was the **Backend Lead**, responsible for the Express REST API, the MongoDB Atlas data models, the Clerk-protected routes, and the AI integration (assembling user context, the Gemini calls, and the non-medical scripted fallback).


## Notes

This is a hackathon project, so some areas are rougher than others and a little scaffolding is still in the tree. It is shared as a portfolio piece to show how it was built, not as production software.
