import {
  Field,
  FieldDescription,
  FieldLabel,
} from "../nova/field"
import { Input, PasswordInput } from "../nova/input"

export function InputDemo() {
  return (
    <Field>
      <FieldLabel htmlFor="input-demo-api-key">接口密钥</FieldLabel>
      <PasswordInput id="input-demo-api-key" placeholder="请输入密钥" />
      <FieldDescription>密钥已加密并安全保存。</FieldDescription>
    </Field>
  )
}

