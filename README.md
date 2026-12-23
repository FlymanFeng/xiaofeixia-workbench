# 小飞侠的工作台

一个本地优先的个人工作与认知中枢，用清晰的界面承载工作推进、定期复盘、外部洞察与 AI 产品学习。

> 当前仓库使用中性演示内容，不包含真实公司数据、业务文档、个人信息或内部系统配置。

## 页面

### 个人工作台

- 本周焦点与待确认事项
- 周度推进、月度认知与季度升华
- 专项筛选与项目证据
- 外部洞察与课题归档
- 核心文库与全文搜索
- 深浅色与移动端适配

### AI+

- 本周值得关注
- 产品与运营案例
- Data Agent 与 FDE 独立视图
- AI 评测与因果价值
- 前沿课题库：方向、层级、关键词筛选和原始来源
- 个人认知与待验证假设

## 本地运行

无需安装依赖，直接用浏览器打开 `index.html`。

也可启动普通静态预览：

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory .
```

打开 `http://127.0.0.1:8765`。

## 重建演示数据

修改 `content/` 下的 JSON 或 Markdown 后运行：

```bash
python3 scripts/build.py
```

脚本使用 Python 标准库，生成 `data.js` 和 `ai-data.js`。没有文件监听、后台轮询或浏览器长连接。

## 项目结构

```text
.
├── index.html              # 个人工作台
├── ai.html                 # AI+ 模块
├── styles.css / ai.css     # 视觉与响应式样式
├── app.js / ai.js          # 交互逻辑
├── content/                # 可维护的中性内容与演示数据
├── scripts/build.py        # 标准库构建脚本
├── tests/                  # 结构与内容校验
└── .github/                # PR 与协作模板
```

## 贡献

欢迎通过 Pull Request 迭代。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，并确保：

- 不提交真实公司数据、内部链接、个人路径或凭证。
- 新内容使用中性示例，保留来源与未验证边界。
- 修改页面后运行构建脚本与 `tests/check.py`。
- 一个 PR 聚焦一个明确改动，避免混入无关格式化或重构。

## License

MIT
