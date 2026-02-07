# 📋 PasteLAN

> 局域网代码同步工具 - 保持格式，拒绝乱码

在 PC 和手机之间实时同步代码，**完美保留缩进、换行和特殊字符**，彻底解决微信传代码格式错乱的问题。

![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D14-blue)

## ✨ 特性

- 🚀 **零配置** - 一键启动，自动生成二维码
- 📱 **跨平台** - 支持 PC、手机、平板，只要有浏览器
- 🔄 **实时同步** - WebSocket 毫秒级延迟
- 🎨 **代码高亮** - 支持 10+ 编程语言
- 💾 **本地历史** - 自动保存，断电不丢
- 🔒 **局域网内** - 数据不走公网，安全隐私
- 🌙 **暗黑主题** - 护眼的深色界面

## 🚀 快速开始

### 1. 安装依赖

```bash
cd PasteLAN
npm install
```

### 2. 启动服务器

```bash
npm start
```

**推荐：HTTP 模式（手机可直接访问，无证书警告）**

```bash
# 强制使用 HTTP 模式，手机扫码即可访问，无需处理证书问题
FORCE_HTTP=true npm start
```

启动后会显示：

```
╔════════════════════════════════════════════════╗
║           🚀 PasteLAN 服务器已启动              ║
╠════════════════════════════════════════════════╣
║  📍 本地访问: http://localhost:3000            ║
║  🌐 局域网访问: http://192.168.x.x:3000        ║
║                                                ║
║  📱 手机扫描二维码快速连接:                      ║
╚════════════════════════════════════════════════╝

[二维码图片]

✅ HTTP 模式：手机可直接扫码访问，无需处理证书问题
```

> 💡 **提示**: 如果之前生成过证书，默认会使用 HTTPS。建议用 `FORCE_HTTP=true npm start` 启动，避免手机端的证书警告问题。

### 3. 手机连接

- **方式1**：手机相机扫描二维码
- **方式2**：手机浏览器输入显示的局域网地址

> 💡 确保手机和电脑连接 **同一 WiFi**

## 📖 使用说明

### PC 端

1. 在左侧编辑器编写代码（支持 VS Code 同款 Monaco 编辑器）
2. 选择代码语言
3. 点击「发送代码」或按 `Ctrl + Enter`
4. 手机端立即收到

### 手机端

1. 在上方文本框输入内容
2. 点击「发送代码」
3. PC 端立即收到并显示在右侧历史区

### 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Ctrl + Enter` | 发送代码 |
| `Ctrl + Shift + Enter` | 发送文本 |

## 🛠️ 技术栈

- **前端**: Monaco Editor + Prism.js + 原生 JS
- **后端**: Node.js + Express + WebSocket
- **通信**: WebSocket (ws 库)

## 📂 项目结构

```
PasteLAN/
├── server.js       # WebSocket 服务器
├── index.html      # 客户端页面
├── package.json    # 依赖配置
└── README.md       # 说明文档
```

## 🔧 配置

### 修改端口

```bash
PORT=8080 npm start
```

或在 `server.js` 中修改：

```javascript
const PORT = process.env.PORT || 8080;
```

### 支持的语言

- JavaScript / TypeScript
- Python
- Java
- Go
- Rust
- HTML / CSS / JSON
- SQL / Bash
- Markdown

## ❓ 常见问题

**Q: 手机无法连接 / 扫码后网页打不开？**

A: 最常见原因是 **HTTPS 证书问题**。请使用以下任一方法解决：

**方法 1（推荐）: 使用 HTTP 模式**
```bash
FORCE_HTTP=true npm start
```
手机可直接扫码访问，无需处理证书警告。

**方法 2: 删除证书文件**
```bash
rm cert.pem key.pem
npm start
```

**方法 3: 如果必须使用 HTTPS**
手机浏览器访问时，点击"高级"→"继续访问"或"忽略警告"来信任自签名证书。

**其他检查项：**
1. 手机和电脑是否连接同一 WiFi
2. 防火墙是否放行了 3000 端口
3. 尝试用电脑浏览器访问 `http://localhost:3000` 确认服务器正常

**Q: 历史记录保存在哪里？**

A: 保存在浏览器 LocalStorage 中，清理浏览器数据会丢失。

**Q: 如何清空历史？**

A: 点击「消息历史」标题旁的「清空历史」按钮。

## 📄 License

MIT License © 2024
