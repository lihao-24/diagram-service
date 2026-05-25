# Data And Storage

## 数据定位

`diagram-service` 保存的是用户图表源文件和历史记录。

- XML：可编辑源文件，是最重要的数据。
- SVG：用于列表页、详情页和快速预览。
- PNG：可选，用于缩略图、分享图或兼容场景。
- 导入文件：只作为输入，不长期保留原始上传文件，除非后续明确需要。

## SQLite 表

当前第一版已经从 SQLite 起步。schema 位于 `src/lib/db/schema.sql`，连接和迁移入口位于 `src/lib/db/`。

```text
diagrams
  id
  user_id
  title
  current_version_id
  created_at
  updated_at
  deleted_at

diagram_versions
  id
  diagram_id
  version_number
  xml
  svg_preview_path
  png_preview_path
  save_reason
  created_at

diagram_autosaves
  id
  diagram_id
  xml
  client_session_id
  created_at
```

可选扩展：

```text
diagram_exports
  id
  diagram_id
  version_id
  format
  file_path
  created_at
```

## 保存策略

当前实现区分三类保存：

- `manual`：用户显式点击保存，形成正式版本。
- `autosave`：编辑过程中自动保存草稿，默认不进入正式版本列表。
- `restore`：从历史版本恢复，形成新的正式版本。

当前策略：

- 手动保存永久保留。
- 自动保存只保留每个图表最新一份草稿。
- 编辑页当前优先加载草稿；“草稿比正式版本新时让用户选择继续草稿或使用上次保存版本”的 UI 尚未落地。
- 历史恢复不覆盖旧版本，而是生成一个新版本。
- 历史恢复会清理该图表现有草稿，避免旧草稿在刷新后覆盖恢复出的正式版本。

## 预览策略

列表页不直接解析完整 XML。目标策略是保存时尽量生成 SVG 预览：

```text
diagram-service 保存 XML
  -> 请求 draw.io iframe 导出 SVG
  -> SVG 写入本地预览目录
  -> diagram_versions.svg_preview_path 指向预览文件
```

当前真实 draw.io 资源尚未 vendored，SVG 预览生成尚未完成；列表页使用占位预览。

## 存储路径建议

运行时数据不要进入 Git。

```text
/Users/hao/Desktop/lihao-data/diagram-service/sqlite/
/Users/hao/Desktop/lihao-data/diagram-service/previews/
/Users/hao/Desktop/lihao-data/diagram-service/exports/
```

后续 Docker 挂载建议：

```text
host data dir -> container /app/data
```

## 备份建议

最小备份范围：

- SQLite 数据库。
- `previews/` 中的预览文件。
- `exports/` 如果被设计为长期保存，也要备份。

如果导出文件可以随时从 XML 再生成，`exports/` 可以视为缓存，不作为核心备份对象。

## 隐私边界

- 图表 XML 可能包含项目名、架构、密钥名称、私有 URL 或业务细节。
- 日志不得记录完整 XML、导入文件正文或导出内容。
- API 错误可以记录 diagram id、user id、版本号、XML 长度和错误类型，但不要记录 XML 内容。
