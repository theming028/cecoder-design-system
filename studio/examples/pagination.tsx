import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../nova/pagination"

import {useState} from "react"
export function PaginationDemo() {
  const [page,setPage]=useState(2)
  const link=(n:number)=>({href:"#nova/pagination",onClick:(e:React.MouseEvent)=>{e.preventDefault();setPage(Math.min(9,Math.max(1,n)))}})
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious {...link(page-1)} aria-disabled={page===1} />
        </PaginationItem>
        {(page<5?[1,2,3,4,0,9]:page>5?[1,0,6,7,8,9]:[1,0,4,5,6,0,9]).map((n,i)=><PaginationItem key={i}>{n?<PaginationLink {...link(n)} isActive={page===n}>{n}</PaginationLink>:<PaginationEllipsis/>}</PaginationItem>)}
        <PaginationItem>
          <PaginationNext {...link(page+1)} aria-disabled={page===9} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

