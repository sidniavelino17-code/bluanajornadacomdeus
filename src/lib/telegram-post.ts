export function post(link:string) {
  const m=/^https:\/\/t\.me\/(c\/[1-9]\d{0,15}|[a-z][a-z0-9_]{0,31})\/(?:([1-9]\d{0,12})\/)?([1-9]\d{0,12})\/?(?:\?single)?$/i.exec(link.trim());
  if(!m)return "";
  const name=m[1]!.toLowerCase();
  if(["c","s","joinchat","addlist","proxy","share","login","contact","invoice","addstickers","boost","confirmphone","setlanguage","socks","giftcode","m","iv","bg","nft"].includes(name))return "";
  return "https://t.me/"+(name==="cancoesiurd"?"cancoesIURD":name)+"/"+(m[2]?m[2]+"/":"")+m[3];
}
