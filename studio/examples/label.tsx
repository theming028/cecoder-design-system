import { Checkbox } from "../nova/checkbox"
import { Label } from "../nova/label"

export function LabelDemo() {
  return (
    <div className="flex gap-2">
      <Checkbox id="terms" />
      <Label htmlFor="terms">同意条款和条件</Label>
    </div>
  )
}

