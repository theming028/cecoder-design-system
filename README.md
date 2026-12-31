# CECoder Design System

[下载离线交付包](CECoder-Studio-产品原型高保真翻新版.zip) · [翻新我的 HTML](02-翻新我的HTML.html) · [AI 组件识别审计](docs/CECoder-AI组件识别审计.html)

产品经理已有 AI 生成的 HTML？打开 [HTML 高保真翻新](studio/index.html#start/upgrade)，先查看[原型](studio/prototype.html)和[翻新结果](studio/upgraded.html)，再选择自己的文件。只需保留原视觉并原位换件时，选择[原位换件](studio/index.html#start/transform)。

完整解压后双击 [00-从这里开始.html](00-从这里开始.html)。选场景、准备材料、复制任务说明，按清单验收。无需安装开发环境即可浏览。请保留 studio 目录，勿单独转发入口文件。

[产品与设计使用指南](01-产品与设计使用指南.html) · [组件交互预览](docs/previews/组件交互预览.html) · [超椭圆控件预览](docs/previews/超椭圆控件预览.html) · [超椭圆容器预览](docs/previews/超椭圆容器预览.html)

[打开 Studio](studio/index.html) · [公共工作空间](studio/space.html) · [新工作流与验收](studio/WORKFLOW.md) · [组件映射](studio/catalog.json)

## AI 组件查询

先盘点原型的操作行为或设计稿的实例名称，再按实例查询组件。`--compact` 只返回机器可读结果。省略它可同时读取工作流规范。

```sh
node studio/context.mjs html-renovation --compact 搜索框 文字按钮 多行文本框
node studio/context.mjs mastergo-to-html --compact "Button / Primary / Disabled"
```

批量输入格式和歧义处理见 [组件决策](studio/WORKFLOW.md#设计基础与组件决策)。

## 使用与开发

让 AI 先读 [SKILL.md](SKILL.md) 和 [router.json](router.json)，按任务选择工作流。浏览组件和预览页时，请先下载并解压到本地。

- `studio/nova/` 存放组件实现，`studio/base.css` 和 `studio/brand.css` 定义主题。
- `studio/contracts/` 提供构建需要的组件定义、语义与色板数据。迁移对照信息仅用于识别输入和核对覆盖范围。
- `studio/fixtures/` 存放原型翻新与回归测试所需的样本和样式。
- `docs/previews/` 提供可离线打开的交互示例。

在仓库根目录使用 Node.js 22、Python 3 和 Chrome 进行开发和发布验证。

```sh
npm --prefix studio ci
npm --prefix studio run build
python3 -B studio/release.py use --validate
```
