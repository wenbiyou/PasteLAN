#!/usr/bin/env node

/**
 * PasteLAN - 局域网代码同步服务器
 * 支持 PC/手机 实时互传代码，保持格式完整
 */

const express = require('express');
const WebSocket = require('ws');
const https = require('https');
const http = require('http');
const fs = require('fs');
const os = require('os');
const qrcode = require('qrcode-terminal');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 强制使用 HTTP 模式（局域网场景下更方便，避免自签名证书问题）
// 设置 FORCE_HTTP=true 可强制使用 HTTP，或删除证书文件
const FORCE_HTTP = process.env.FORCE_HTTP === 'true';

// 获取本机局域网 IP（优先常见 WiFi/以太网网卡）
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  
  // 优先检查的网卡名称（常见 WiFi 和以太网适配器）
  const priorityNames = ['wlan', 'wi-fi', 'wifi', 'eth', 'en0', 'en1', 'en2', 'en3'];
  
  // 收集所有非内部 IPv4 地址
  const candidates = [];
  
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        // 跳过虚拟网卡（Docker、VMware 等常见虚拟网卡前缀）
        if (/^(docker|vmnet|vboxnet|virbr|lo|tun|tap|utun)/i.test(name)) {
          continue;
        }
        
        // 跳过链路本地地址 (169.254.x.x)
        if (iface.address.startsWith('169.254.')) {
          continue;
        }
        
        candidates.push({ name: name.toLowerCase(), address: iface.address });
      }
    }
  }
  
  // 按优先级排序并返回最佳匹配
  for (const prefix of priorityNames) {
    const match = candidates.find(c => c.name.includes(prefix));
    if (match) return match.address;
  }
  
  // 返回第一个候选，如果没有则返回 localhost
  return candidates.length > 0 ? candidates[0].address : 'localhost';
}

const LOCAL_IP = getLocalIP();
// URL 将在下方根据协议动态设置

// 提供静态文件
app.use(express.static(path.join(__dirname)));

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', ip: LOCAL_IP, port: PORT, protocol: 'https' });
});

// 检查 SSL 证书
const KEY_FILE = 'key.pem';
const CERT_FILE = 'cert.pem';

let server;
let protocol;

// 优先判断：如果强制 HTTP 或没有证书，使用 HTTP
if (FORCE_HTTP || !fs.existsSync(KEY_FILE) || !fs.existsSync(CERT_FILE)) {
  // 使用 HTTP（局域网推荐，避免证书问题）
  server = http.createServer(app);
  protocol = 'http';
  if (FORCE_HTTP) {
    console.log('📡 强制使用 HTTP 模式 (FORCE_HTTP=true)');
  } else {
    console.log('📡 使用 HTTP 模式 (如需要 HTTPS，请运行 `node generate-cert.js` 生成证书)');
  }
  console.log('💡 HTTP 模式下手机可直接扫码访问，无需处理证书警告\n');
} else {
  // 使用 HTTPS
  const options = {
    key: fs.readFileSync(KEY_FILE),
    cert: fs.readFileSync(CERT_FILE)
  };
  server = https.createServer(options, app);
  protocol = 'https';
  console.log('🔐 使用 HTTPS 模式');
  console.log('⚠️  注意: 自签名证书需要手机浏览器中点击"高级"->"继续访问"或"信任此证书"\n');
}

const IS_HTTPS = protocol === 'https';
const FINAL_URL = `${protocol}://${LOCAL_IP}:${PORT}`;
const URL = FINAL_URL;  // 保持兼容性

// WebSocket 服务器
const wss = new WebSocket.Server({ server });

// 存储连接的用户
const clients = new Map();
let clientIdCounter = 0;

// 广播消息给所有客户端（除了发送者）
function broadcast(message, excludeWs = null) {
  const data = typeof message === 'string' ? message : JSON.stringify(message);
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

// 广播在线用户列表
function broadcastUserList() {
  const users = Array.from(clients.values()).map(c => ({
    id: c.id,
    name: c.name,
    device: c.device
  }));
  broadcast({ type: 'users', data: users });
}

wss.on('connection', (ws, req) => {
  const clientId = ++clientIdCounter;
  const clientInfo = {
    id: clientId,
    name: `用户${clientId}`,
    device: '未知设备',
    ws: ws
  };
  clients.set(ws, clientInfo);

  console.log(`[+] 新连接 #${clientId} from ${req.socket.remoteAddress}`);

  // 发送欢迎消息
  ws.send(JSON.stringify({
    type: 'connected',
    data: {
      id: clientId,
      server: { ip: LOCAL_IP, port: PORT, protocol: protocol }
    }
  }));

  // 广播用户加入
  broadcast({
    type: 'system',
    data: { message: `用户${clientId} 加入`, time: Date.now() }
  }, ws);

  broadcastUserList();

  // 接收消息
  ws.on('message', (rawData) => {
    try {
      const message = JSON.parse(rawData);
      const client = clients.get(ws);

      // 更新用户信息
      if (message.type === 'register') {
        client.name = message.data.name || client.name;
        client.device = message.data.device || client.device;
        broadcastUserList();
        return;
      }

      // 普通消息，广播给其他人
      if (message.type === 'code' || message.type === 'text') {
        console.log(`[→] #${client.id} 发送 ${message.type}: ${message.data.content?.substring(0, 50)}...`);
        
        broadcast({
          ...message,
          data: {
            ...message.data,
            from: client.name,
            fromId: client.id,
            time: Date.now()
          }
        }, ws);
      }

      // 心跳
      if (message.type === 'ping') {
        ws.send(JSON.stringify({ type: 'pong', time: Date.now() }));
      }

    } catch (err) {
      console.error('[-] 消息解析错误:', err.message);
    }
  });

  // 断开连接
  ws.on('close', () => {
    const client = clients.get(ws);
    console.log(`[-] 断开连接 #${client?.id}`);
    clients.delete(ws);
    
    broadcast({
      type: 'system',
      data: { message: `${client?.name || '用户'} 离开`, time: Date.now() }
    });
    
    broadcastUserList();
  });

  // 错误处理
  ws.on('error', (err) => {
    console.error(`[-] WebSocket 错误 #${clientId}:`, err.message);
  });
});

// 启动服务器
server.listen(PORT, '0.0.0.0', () => {
  const secureTag = IS_HTTPS ? '🔒' : '⚠️ ';
  const protocolName = IS_HTTPS ? 'HTTPS' : 'HTTP';
  
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log(`║     🚀 PasteLAN 服务器已启动 (${protocolName} 模式)      ║`);
  console.log('╠════════════════════════════════════════════════╣');
  console.log(`║  📍 本地访问: ${protocol}://localhost:${PORT}            ║`);
  console.log(`║  ${secureTag} 局域网访问: ${FINAL_URL.padEnd(35)}║`);
  console.log('║                                                ║');
  console.log('║  📱 手机扫描二维码快速连接:                      ║');
  console.log('╚════════════════════════════════════════════════╝\n');

  // 显示二维码
  qrcode.generate(FINAL_URL, { small: true }, (qrcode) => {
    console.log(qrcode);
    if (IS_HTTPS) {
      console.log('\n⚠️  手机访问时如遇证书警告，请点击"高级"->"继续访问"或"忽略警告"');
    } else {
      console.log('\n✅ HTTP 模式：手机可直接扫码访问，无需处理证书问题');
    }
    console.log('\n💡 提示: 确保手机和电脑连接同一 WiFi\n');
  });
});

// 优雅退出
process.on('SIGINT', () => {
  console.log('\n\n👋 正在关闭服务器...');
  wss.clients.forEach((ws) => ws.close());
  server.close(() => {
    console.log('✅ 服务器已关闭');
    process.exit(0);
  });
});
