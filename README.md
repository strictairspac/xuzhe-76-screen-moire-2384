# 斜网版房·叠印干涉试算

斜网版房的 4 位版师为套色试样核对两层网线，过去只看角度差，把线数接近看成等密度，且容易漏掉纸向翻转后的条纹方向。制版员录入两版网线标记，印台按结果挑出要先拉样的组合。

## 业务模块

1. 套色台
2. 版角台账
3. 条纹试算
4. 拉样交接

核心数据包括 套色版对、网线参数、条纹复核单。

## 浏览器计算

沿网线的正交方向构造空间频率向量，由线数每英寸换算为周期每毫米。因线方向无正反，将一版向量翻到同半平面，再取差向量。条纹间距为差向量模长的倒数，走向垂直于差向量。该模型只对比两组一维基波，不预测墨层条纹强度。

预置方案和演示资料由 `src/domain/` 提供。记录、演算快照和交接凭证存入当前站点的浏览器存储。每次演算保存输入名称、参数和结果；签发时为单上每对网版生成仅本批有效的外发版号，并把纹距冻结到三位小数，随签发记录一起落库，中断恢复后重取、再导出都与第一次发出的那份一致。交接凭证导出为带表头的 CSV（外发版号、条纹间距、编号范围三栏），版对原名、刻号和内部签注仅留在版房；两张单的版号不能直接对照，跨班核对由版房凭留存的对照表代查。首次打开时装载样例，刷新时保留浏览器状态。

## 使用方式

```sh
docker compose up -d --build --wait
```

访问 http://localhost:18860。可在命令前添加 `FRONTEND_PORT=其他端口`。容器运行生产版静态页面，NGINX 对前端路由做回落。结束使用后执行 `docker compose down`。

本地开发使用 Node.js 22.23.4。执行 `npm ci` 和 `npm run dev`，生产构建执行 `npm run build`。

| 演示身份 | 录入记录 | 运行演算 | 签发 | 导出签发凭证 |
|---|---|---|---|---|
| 录入员 | 是 | 是 | 否 | 是 |
| 复核员 | 否 | 是 | 是 | 是 |
| 访客 | 否 | 否 | 否 | 否 |

这些身份用于离线演示流程和页面权限。同一浏览器站点上的人可通过页面切换身份，生产部署需要另行引入身份验证才能强制实施访问控制。

## 业务演练

1. 08:50 量取石纹细网的 120 与 122 线每英寸。
2. 核对青灰版和暖黄版角在同一基准线上。
3. 以原装版角检查条纹间距。
4. 用反向补偿场景回算，找出超过 4 mm 的版对。
5. 对照改角方案复核条纹走向与间距。
6. 把优先拉样清单交给当班印台。

## 技术栈

Vue 3.5.47, Vue Router 5.6.1, Pinia 4.1.0, Element Plus 2.14.9, Vite 8.4.1, TypeScript 6.0.3, Node.js 22.23.4, Web Storage, NGINX, Docker Compose

## 目录结构

```text
src/                         浏览器端应用
  main.ts                    挂载 Vue、Pinia、路由和 Element Plus 组件
  Shell.vue                  全局导航与演示身份切换
  router.ts                  四个业务页面的路由与默认跳转
  store.ts                   Pinia 工作区状态与更新订阅
  library.ts                 Element Plus 按钮与状态标签封装
  library-components.d.ts    全局组件的模板类型声明
  domain/                    本项目的业务数据和计算
    records.ts               「版角台账」的录入字段与初始样例
    controls.ts              「条纹试算」的参数与对比方案
    analysis.ts              用两组网线空间频率向量之差计算干涉条纹尺度与方向
  pages/                     路由页面
    Overview.vue             「套色台」的示例图与当前进度
    Records.vue              「版角台账」的维护、检索和分组筛选
    Workbench.vue            「条纹试算」的参数调整、选样与复核结果
    Handoff.vue              「拉样交接」的历史、签发与凭证下载
  components/                跨页面的界面组件
    FieldInput.vue           按字段类型显示数值、文本或选项输入
    MetricsStrip.vue         显示关键指标及读数口径
    PlotPanel.vue            把计算结果绘制成条形图或几何图
    RecordEditor.vue         编辑记录与确认删除
    RecordTable.vue          显示业务明细并进入编辑
    ResultPanel.vue          组织计算结论、指标、图表与逐项发现
    ScenarioPicker.vue       切换业务预设
    SectionHead.vue          统一页面标题与操作区
  core/                      共享数据模型与本地工作流
    types.ts                 录入记录、计算结果、快照和身份类型
    workspace.ts             项目信息、路由路径、角色权限与数字显示
    state.ts                 协调记录更新、演算与交接签发（多标签页合并写入）
    storage.ts               站点隔离存储、样例装载、旧凭证迁移与读写保护
    validation.ts            字段范围、选项和输入转换规则
    records.ts               记录查找、分组与选样
    voucher.ts               外发版号的签发、适用范围与对照
    exports.ts               生成和下载交接 CSV 凭证
  styles/                    界面样式
    base.css                 配色、字体、表单元素与通用样式
    layout.css               导航、页面栅格和响应式布局
    results.css              指标、分析图和复核结果的样式
brief.json                   场景信息、页面标题、主题色与演示流程
index.html                   Vite 应用入口文档
package.json                 运行脚本与锁定的直接依赖
package-lock.json            npm ci 使用的完整依赖锁
vite.config.ts               Vue 插件及生产构建配置
tsconfig.json                TypeScript 和 Vue 模板类型检查配置
Dockerfile                   Node.js 构建与 NGINX 静态发布
compose.yaml                 前端服务、监听端口与健康检查
nginx.conf                   静态资源缓存、健康检查和前端路由回落
.env.example                 前端端口 FRONTEND_PORT 的配置样例
.dockerignore                排除依赖、日志和本地构建目录
.gitignore                   排除本地开发产物与环境文件
```
