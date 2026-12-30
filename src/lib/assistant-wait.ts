// Bound the UI wait without retrying a potentially billable request.
export async function waitForAssistant<T>(request:Promise<T>,ms=45000):Promise<T>{
  let timer:ReturnType<typeof setTimeout>|undefined;
  try {
    return await Promise.race([request,new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>reject(new Error("Tempo de espera esgotado")),ms);
    })]);
  } finally {
    clearTimeout(timer);
  }
}
