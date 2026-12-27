import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../nova/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../nova/tabs"

export function TabsDemo() {
  return (
    <Tabs defaultValue="overview" className="w-[400px] max-w-full">
      <TabsList>
        <TabsTrigger value="overview">概览</TabsTrigger>
        <TabsTrigger value="analytics">分析</TabsTrigger>
        <TabsTrigger value="reports">报告</TabsTrigger>
        <TabsTrigger value="settings">设置</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">
        <Card>
          <CardHeader>
            <CardTitle>概览</CardTitle>
            <CardDescription>查看关键指标与项目动态，跟踪各个项目的进度。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">当前有 12 个进行中的项目和 3 个待处理任务。</CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="analytics">
        <Card>
          <CardHeader>
            <CardTitle>分析</CardTitle>
            <CardDescription>跟踪性能和用户参与度，观察趋势，发现增长机会。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">页面浏览量比上月增长 25%。</CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="reports">
        <Card>
          <CardHeader>
            <CardTitle>报告</CardTitle>
            <CardDescription>生成并下载详细报告，可导出多种格式用于分析。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">有 5 份报告可导出。</CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="settings">
        <Card>
          <CardHeader>
            <CardTitle>设置</CardTitle>
            <CardDescription>管理账户偏好，按需调整使用体验。</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">配置通知、安全与主题。</CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}

