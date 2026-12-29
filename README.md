# MeTube

A full-stack YouTube clone where people can upload, watch and share videos.

**Live site:** https://me-tube-sand-delta.vercel.app

## Features

**Watching**
- Video player with view counts, likes and dislikes
- Comments with replies and reactions
- Suggested videos from the same category
- Channel subscriptions

**Browsing**
- Home feed with category filters
- Trending and subscriptions feeds
- Search by title, description or channel
- Channel pages with custom banners

**Library**
- Watch history
- Liked videos
- Custom playlists

**Creator studio**
- Drag-and-drop video uploads
- Automatic thumbnails, hover previews and English subtitles
- AI-generated titles, descriptions and thumbnails
- Public and private videos
- View, comment and like counts for each video

## Tech stack

| Area | Technology | Used for |
| --- | --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript | Pages, server rendering and API routes |
| Styling | Tailwind CSS, shadcn/ui, Radix UI, Lucide | Interface, components and icons |
| API | tRPC, TanStack Query, Zod | Type-safe API, caching and validation |
| Database | Neon Postgres, Drizzle ORM | Users, videos, comments, playlists and more |
| Authentication | Clerk | Sign-up, sign-in and user profiles |
| Video | Mux | Uploads, processing, streaming and subtitles |
| Images | UploadThing | Thumbnails, previews and channel banners |
| Background jobs | Upstash Workflow, QStash | Running AI tasks outside the request |
| Rate limiting | Upstash Redis | Limiting requests per user |
| AI | OpenAI | Titles, descriptions and thumbnails |
| Forms | React Hook Form | Form state and error messages |
| Hosting | Vercel | Automatic deployment on every push |

## How a video gets published

1. The browser uploads the file directly to Mux.
2. Mux processes it and notifies the app through a signed webhook.
3. The app saves the video details and stores a thumbnail and preview in UploadThing.
4. The creator adds a title, or generates one with AI from the subtitles, and makes the video public.

## Project structure

```
src/
  app/          Pages, API routes, webhooks and AI workflows
  modules/      Features, each with its own server and UI code
  components/   Shared UI components
  db/           Database schema and connection
  trpc/         API setup, client and routers
  lib/          Service clients and helpers
```

## Credits

Based on the [Full Stack YouTube Clone tutorial](https://www.youtube.com/watch?v=ig26iRcMavQ) by Code With Antonio, with its own additions and changes.
