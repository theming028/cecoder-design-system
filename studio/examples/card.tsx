import { Button } from "../nova/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../nova/card"
import { Input, PasswordInput } from "../nova/input"
import { Label } from "../nova/label"

import {useId,useState} from 'react'
export function CardDemo() {
  const id=useId(),[message,set]=useState('')
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>登录账户</CardTitle>
        <CardDescription>输入邮箱和密码以登录账户</CardDescription>
        <CardAction>
          <Button variant="link" onClick={()=>set('演示模式未开放注册。')}>注册</Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <form id={id} onSubmit={e=>{e.preventDefault();set('格式校验通过，仅本地示例，未登录。');e.currentTarget.reset()}}>
          <div className="flex flex-col gap-6">
            <div className="grid gap-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                type="email"
                placeholder="请输入邮箱地址"
                required
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password">密码</Label>
                <a
                  href="#nova/card" onClick={e=>{e.preventDefault();set('演示模式未连接密码找回服务。')}}
                  className="ml-auto inline-block text-sm hover:no-underline"
                >忘记密码？</a>
              </div>
              <PasswordInput id="password" required />
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2">
        <Button form={id} type="submit" className="w-full">登录</Button>
        <Button variant="outline" className="w-full" onClick={()=>set('演示模式未连接第三方登录。')}>使用谷歌账户登录</Button>
        {message&&<output>{message}</output>}
      </CardFooter>
    </Card>
  )
}

