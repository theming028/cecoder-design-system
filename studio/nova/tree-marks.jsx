import React from 'react'
export function BranchIcon({folder=true}){
 return <span className="ce-branch-icon" aria-hidden="true">
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m6 4 4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
  {folder&&<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinejoin="round"><path d="M1.5 3.5q0-1 1-1h4l2 2h5q1 0 1 1v7q0 1-1 1h-11q-1 0-1-1Z" fill="var(--ce-selected)"/><path className="ce-folder-flap" d="M1.5 12.5l2-5h12l-2 6h-11Z" fill="var(--ce-selected)"/></svg>}
 </span>
}
export function LeafIcon(){return <svg aria-hidden="true" className="ce-leaf" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinejoin="round"><path d="M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3M5.5 8.5h5m-5 3h4"/></svg>}
