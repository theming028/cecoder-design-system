import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../nova/accordion"

export function AccordionDemo() {
  return (
    <Accordion defaultValue={["shipping"]} className="max-w-lg">
      <AccordionItem value="shipping">
        <AccordionTrigger>有哪些配送方式？</AccordionTrigger>
        <AccordionContent>可选标准配送（5 至 7 天）、加急配送（2 至 3 天）或次日达。国际订单免运费。</AccordionContent>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionTrigger>可以退货吗？</AccordionTrigger>
        <AccordionContent>30 天内可退货，商品须未经使用且保留原包装。退款将在 5 至 7 个工作日内处理。</AccordionContent>
      </AccordionItem>
      <AccordionItem value="support">
        <AccordionTrigger>如何联系客服？</AccordionTrigger>
        <AccordionContent>可通过邮件、在线聊天或电话联系。工作日内我们会在 24 小时内回复。</AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}

