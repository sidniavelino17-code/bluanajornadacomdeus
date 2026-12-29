export async function catalogSession(request:Request) {
  const headers={"Cache-Control":"private, no-store",Vary:"Authorization"};
  const reject=(status:number)=>new Response(null,{status,headers});
  if(request.method!=="POST") return reject(405);
  const authorization=request.headers.get("authorization");
  if(!authorization || !/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(authorization)) return reject(401);
  const origin=process.env.SUPABASE_URL?.replace(/\/+$/,"");
  const apikey=process.env.SUPABASE_PUBLISHABLE_KEY;
  if(!origin || !apikey) return Response.json({error:"config"},{status:503,headers});
  try {
    const auth=await fetch(origin+"/auth/v1/user",{
      headers:{authorization,apikey},redirect:"error",signal:AbortSignal.timeout(7000)
    });
    if(auth.status===401 || auth.status===403) return reject(401);
    if(!auth.ok) throw Error();
    const user=await auth.json() as {id?:string};
    if(!user || typeof user.id!=="string" || !user.id) return reject(401);
    return Response.json({id:user.id},{headers});
  } catch {return Response.json({error:"auth"},{status:503,headers});}
}
