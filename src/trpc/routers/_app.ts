import { videosRouter } from '@/modules/videos/server/procedures';
import { studioRouter } from '@/modules/studio/server/procedures';
import { categoriesRouter } from '@/modules/categories/server/procedures';
import { commentsRouter } from '@/modules/comments/server/procedures';
import { playlistsRouter } from '@/modules/playlists/server/procedures';
import { reactionsRouter } from '@/modules/reactions/server/procedures';
import { searchRouter } from '@/modules/search/server/procedures';
import { subscriptionsRouter } from '@/modules/subscriptions/server/procedures';
import { suggestionsRouter } from '@/modules/suggestions/server/procedures';
import { usersRouter } from '@/modules/users/server/procedures';
import { videoViewsRouter } from '@/modules/video-views/server/procedure';

import {  createTRPCRouter } from '../init';

export const appRouter = createTRPCRouter({
  categories: categoriesRouter,
  comments: commentsRouter,
  playlists: playlistsRouter,
  reactions: reactionsRouter,
  search: searchRouter,
  studio: studioRouter,
  subscriptions: subscriptionsRouter,
  suggestions: suggestionsRouter,
  users: usersRouter,
  videos: videosRouter,
  videoViews: videoViewsRouter,
});
// export type definition of API
export type AppRouter = typeof appRouter;
