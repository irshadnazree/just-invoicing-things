import { createRouter } from "@tanstack/react-router";

import { NotFoundPage } from "@/shared/components/not-found-page";

import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultNotFoundComponent: NotFoundPage,
  });

  return router;
};
