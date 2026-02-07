#!/usr/bin/env node

/**
 * 生成自签名 SSL 证书用于 HTTPS
 */

const fs = require('fs');
const { execSync } = require('child_process');

const KEY_FILE = 'key.pem';
const CERT_FILE = 'cert.pem';

function generateCert() {
  // 检查是否已存在证书
  if (fs.existsSync(KEY_FILE) && fs.existsSync(CERT_FILE)) {
    console.log('✅ SSL 证书已存在');
    return;
  }

  console.log('🔐 正在生成自签名 SSL 证书...');
  
  try {
    // 使用 openssl 生成证书
    const cmd = `openssl req -x509 -newkey rsa:2048 -keyout ${KEY_FILE} -out ${CERT_FILE} -days 365 -nodes -subj "/C=CN/ST=State/L=City/O=PasteLAN/CN=localhost"`;
    execSync(cmd, { stdio: 'inherit' });
    console.log('✅ SSL 证书生成完成');
  } catch (err) {
    console.error('❌ 生成证书失败:', err.message);
    console.log('\n💡 请确保已安装 OpenSSL，或手动生成证书：');
    console.log(`   openssl req -x509 -newkey rsa:2048 -keyout ${KEY_FILE} -out ${CERT_FILE} -days 365 -nodes`);
    process.exit(1);
  }
}

generateCert();
