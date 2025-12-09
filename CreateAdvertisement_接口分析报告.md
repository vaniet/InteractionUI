# CreateAdvertisement.jsx 接口分析报告

## 📋 文件概述
文件路径：`src/component/CreateAdvertisement.jsx`
分析重点：接口调用和可能的假数据

---

## 🔴 发现的问题

### 1. **硬编码的 API 基础 URL（假数据/开发环境配置）**

#### 问题描述
所有接口都使用硬编码的 `http://localhost:7001`，这是典型的开发环境假数据。

#### 具体位置
- **第 43 行**：获取系列列表
  ```javascript
  const res = await fetch('http://localhost:7001/series/allWithDetail');
  ```

- **第 119 行**：上传广告封面
  ```javascript
  const uploadRes = await fetch('http://localhost:7001/upload/', {
  ```

- **第 161 行**：创建广告
  ```javascript
  const res = await fetch('http://localhost:7001/advertisement/create', {
  ```

#### 问题影响
- ❌ 无法在不同环境（开发/测试/生产）之间切换
- ❌ 生产环境部署时会导致接口调用失败
- ❌ 不符合最佳实践（应使用环境变量）

#### 对比分析
项目中存在 `src/services/userApi.js`，它定义了：
```javascript
const API_BASE_URL = 'http://localhost:7001';
```
但 `CreateAdvertisement.jsx` 没有复用这个配置，而是直接硬编码。

---

### 2. **不一致的 API 调用方式**

#### 问题描述
项目中存在两种不同的 API 调用方式：
- **方式一**：使用 `userApi.js` 中的 axios 实例（统一配置、拦截器）
- **方式二**：直接使用 `fetch` + 硬编码 URL（`CreateAdvertisement.jsx` 采用此方式）

#### 问题影响
- ❌ 代码不一致，难以维护
- ❌ 缺少统一的错误处理和 token 管理
- ❌ 无法复用已有的请求拦截器（自动添加 token）

#### 建议
应该统一使用 `userApi.js` 中的 axios 实例，或者创建一个统一的 API 配置。

---

### 3. **上传接口的 name 参数可能使用假数据**

#### 问题位置
**第 118 行**：
```javascript
formData.append('name', `ad-${form.seriesId || 'unknown'}`);
```

#### 问题分析
- 如果 `form.seriesId` 为空，会使用 `'unknown'` 作为文件名的一部分
- 虽然代码在第 141 行有验证 `if (!form.seriesId)`，但在上传时如果验证失败，可能已经上传了文件
- 使用 `'unknown'` 作为标识符可能导致文件命名混乱

#### 潜在风险
- ⚠️ 如果验证逻辑有漏洞，可能上传名为 `ad-unknown` 的文件
- ⚠️ 文件命名不够语义化

---

### 4. **缺少环境变量配置**

#### 问题描述
- 项目中没有 `.env` 文件
- `vite.config.js` 中没有配置环境变量
- 所有 API URL 都是硬编码

#### 建议的解决方案
应该创建环境变量文件：
- `.env.development`：开发环境
- `.env.production`：生产环境
- 使用 `import.meta.env.VITE_API_BASE_URL` 访问

---

## 📊 接口清单

### 接口 1：获取系列列表
- **URL**：`http://localhost:7001/series/allWithDetail`
- **方法**：GET
- **位置**：第 43 行
- **用途**：获取所有系列及其详细信息，用于下拉选择框
- **问题**：硬编码 URL

### 接口 2：上传广告封面
- **URL**：`http://localhost:7001/upload/`
- **方法**：POST
- **位置**：第 119 行
- **请求体**：
  - `file`: 图片文件
  - `type`: 'advertisement'
  - `name`: `ad-${form.seriesId || 'unknown'}` ⚠️
- **问题**：
  - 硬编码 URL
  - name 参数可能使用 'unknown'

### 接口 3：创建广告
- **URL**：`http://localhost:7001/advertisement/create`
- **方法**：POST
- **位置**：第 161 行
- **请求头**：
  - `Content-Type`: 'application/json'
  - `Authorization`: `Bearer ${token}`
- **请求体**：
  ```javascript
  {
    seriesId: Number(form.seriesId),
    cover: coverPath,
    info: form.info.trim()
  }
  ```
- **问题**：硬编码 URL

---

## 🔍 与其他文件的对比

### 相似文件分析
- **CreateSeries.jsx**：同样使用硬编码 URL（第 169, 189, 218 行）
- **ManageAdvertisements.jsx**：同样使用硬编码 URL（第 42, 65, 94, 125 行）
- **userApi.js**：定义了 `API_BASE_URL` 常量，但未被 `CreateAdvertisement.jsx` 使用

### 结论
整个项目都存在硬编码 API URL 的问题，需要统一重构。

---

## ✅ 修复建议

### 1. 创建环境变量配置
```javascript
// .env.development
VITE_API_BASE_URL=http://localhost:7001

// .env.production
VITE_API_BASE_URL=https://api.yourdomain.com
```

### 2. 创建统一的 API 配置
```javascript
// src/config/api.js
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:7001';
```

### 3. 修改 CreateAdvertisement.jsx
将所有硬编码的 URL 替换为：
```javascript
import { API_BASE_URL } from '../config/api';

// 使用示例
const res = await fetch(`${API_BASE_URL}/series/allWithDetail`);
```

### 4. 改进上传文件的 name 参数
```javascript
// 确保 seriesId 存在后再上传
if (!form.seriesId) {
  throw new Error('请先选择关联的盲盒系列');
}
formData.append('name', `ad-${form.seriesId}`);
```

---

## 📝 总结

### 假数据/问题汇总
1. ✅ **硬编码的 localhost:7001** - 这是开发环境的假数据
2. ✅ **上传接口的 'unknown' 标识** - 可能产生假数据
3. ✅ **缺少环境变量配置** - 无法区分不同环境

### 优先级
- 🔴 **高优先级**：硬编码 API URL（影响生产环境部署）
- 🟡 **中优先级**：统一 API 调用方式（代码质量）
- 🟢 **低优先级**：上传文件 name 参数优化（功能正常但可改进）

---

生成时间：2024年
分析文件：CreateAdvertisement.jsx

