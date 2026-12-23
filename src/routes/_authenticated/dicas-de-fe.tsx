import { createFileRoute } from "@tanstack/react-router";

import { FaithTipsReader } from "@/components/faith-tips-reader";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/dicas-de-fe")({
  head: () => pageHead("Dicas de Fé", "Leia as 50 Dicas para a sua Fé ou baixe o PDF original."),
  component: FaithTipsReader,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});
