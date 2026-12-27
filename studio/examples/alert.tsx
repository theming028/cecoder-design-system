import { CheckCircle2Icon, InfoIcon, TriangleAlert, CircleX } from "lucide-react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "../nova/alert"

export function AlertDemo() {
  return (
    <div className="grid w-full max-w-md items-start gap-4">
      <Alert variant="success">
        <CheckCircle2Icon />
        <AlertTitle>支付成功</AlertTitle>
        <AlertDescription>已支付 29.99 美元，收据已发送至你的邮箱。</AlertDescription>
      </Alert>
      <Alert variant="warning"><TriangleAlert/><AlertTitle>存储空间即将用完</AlertTitle><AlertDescription>剩余空间不足 10%，请及时清理文件。</AlertDescription></Alert>
      <Alert variant="error"><CircleX/><AlertTitle>保存失败</AlertTitle><AlertDescription>更改已保留在本地，请检查网络后重试。</AlertDescription></Alert>
      <Alert variant="info">
        <InfoIcon />
        <AlertTitle>新功能可用</AlertTitle>
        <AlertDescription>现已支持深色模式，可在账户设置中开启。</AlertDescription>
      </Alert>
    </div>
  )
}

