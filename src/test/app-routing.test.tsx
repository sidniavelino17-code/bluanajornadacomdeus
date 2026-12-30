import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("Navegação do BluAna",()=>{
 const router=createRouter({routeTree,context:{queryClient:new QueryClient()}});
 const pages=["/","/agenda","/ajustes","/assistente","/biblia","/biblioteca","/diario","/dicas-de-fe","/dinamicas","/mensagens","/tocando"];
 it.each(pages)("encontra a página protegida %s",path=>{
   const matches=router.matchRoutes(path);
   expect(matches.map(m=>m.routeId)).toContain("/_authenticated");
   expect(matches.at(-1)?.routeId).toBe("/_authenticated"+path);
 });
 it.each(["/auth","/redefinir-senha"])("abre %s sem depender da área privada",path=>{
   const ids=router.matchRoutes(path).map(m=>m.routeId);
   expect(ids).not.toContain("/_authenticated");
   expect(ids.at(-1)).toBe(path);
 });
 it.each(["/reuniao/prosperidade","/mensagens/teste/pulpito"])("reconhece os parâmetros de %s",path=>{
   const leaf=router.matchRoutes(path).at(-1);
   expect(leaf?.routeId).not.toBe(rootRouteId);
   expect(Object.values(leaf?.params??{})).toContain(path.split("/")[2]);
 });
});
