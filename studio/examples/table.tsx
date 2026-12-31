import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHeader,
  TableRow,
} from "../nova/table"

const invoices = [
  {
    invoice: "发票001",
    paymentStatus: "已支付",
    totalAmount: "$250.00",
    paymentMethod: "信用卡",
  },
  {
    invoice: "发票002",
    paymentStatus: "待付款",
    totalAmount: "$150.00",
    paymentMethod: "贝宝",
  },
  {
    invoice: "发票003",
    paymentStatus: "未支付",
    totalAmount: "$350.00",
    paymentMethod: "银行转账",
  },
  {
    invoice: "发票004",
    paymentStatus: "已支付",
    totalAmount: "$450.00",
    paymentMethod: "信用卡",
  },
  {
    invoice: "发票005",
    paymentStatus: "已支付",
    totalAmount: "$550.00",
    paymentMethod: "贝宝",
  },
  {
    invoice: "发票006",
    paymentStatus: "待付款",
    totalAmount: "$200.00",
    paymentMethod: "银行转账",
  },
  {
    invoice: "发票007",
    paymentStatus: "未支付",
    totalAmount: "$300.00",
    paymentMethod: "信用卡",
  },
]

import {useColumns} from '../nova/table-tools'
export function TableDemo() {
  const {header,filtered,tableProps}=useColumns(invoices,[
    {name:'发票',width:142,value:r=>r.invoice},{name:'状态',width:126,value:r=>r.paymentStatus},
    {name:'方式',width:142,value:r=>r.paymentMethod},{name:'金额',width:148,value:r=>Number(r.totalAmount.slice(1))}
  ])
  return (
    <Table {...tableProps}>
      <TableCaption>最近的发票记录</TableCaption>
      <TableHeader>
        <TableRow>
          {header}
        </TableRow>
      </TableHeader>
      <TableBody>
        {!filtered.length&&<TableRow><TableCell colSpan={4}>没有匹配的发票</TableCell></TableRow>}
        {filtered.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>合计</TableCell>
          <TableCell className="text-right">{filtered.reduce((sum,r)=>sum+Number(r.totalAmount.slice(1)),0).toLocaleString('en-US',{style:'currency',currency:'USD'})}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  )
}

