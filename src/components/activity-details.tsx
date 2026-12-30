import { useState, type ReactNode } from "react";

export function ActivityDetails({summary,children}:{summary:ReactNode;children:()=>ReactNode}) {
  const [visited,visit]=useState(false);
  return (
    <details onToggle={event=>{if(event.currentTarget.open)visit(true)}}
      className="min-w-0 [overflow-wrap:anywhere] [content-visibility:auto] [contain-intrinsic-size:auto_88px] rounded-2xl border bg-card open:border-primary/50">
      {summary}
      {visited && children()}
    </details>
  );
}
