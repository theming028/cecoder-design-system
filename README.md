# CECoder Design System

第一次使用？下载 [Studio 产品与设计使用包 · 全局复查版](CECoder-Studio-产品与设计使用包-全局复查版.zip)，完整解压后双击 [00-从这里开始.html](00-从这里开始.html)。选场景、准备材料、复制任务说明，按清单验收。无需安装开发环境即可浏览。请保留 studio 目录，勿单独转发入口文件。

[产品与设计使用指南](01-产品与设计使用指南.html) · [组件交互预览](docs/previews/组件交互预览.html) · [超椭圆控件预览](docs/previews/超椭圆控件预览.html) · [超椭圆容器预览](docs/previews/超椭圆容器预览.html)

[打开 Studio](studio/index.html) · [公共工作空间](studio/space.html) · [新工作流与验收](studio/WORKFLOW.md) · [组件映射](studio/catalog.json)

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
