# EXIF Photo Manager

一个基于 React 的照片管理应用，支持查看和编辑照片的 EXIF 元数据，包括地理定位信息显示在地图上。

## 技术栈

- **前端**: React 18 + Vite
- **后端**: Express.js
- **数据库**: SQLite (sql.js)
- **地图**: Leaflet + react-leaflet
- **EXIF 解析**: exifr

## 功能特性

- 上传和管理照片
- 查看照片 EXIF 元数据
- 在地图上显示照片拍摄位置
- 支持多种图片格式

## 安装和运行

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 启动后端服务

```bash
npm run server
```

### 构建生产版本

```bash
npm run build
```

## 使用说明

1. 点击上传按钮选择照片文件
2. 查看照片的 EXIF 信息
3. 如果照片包含 GPS 信息，将在地图上显示拍摄位置

## 项目结构

```
.
├── src/
│   ├── components/     # React 组件
│   │   ├── Map.jsx     # 地图组件
│   │   └── PhotoModal.jsx  # 照片详情弹窗
│   ├── db/             # 数据库配置
│   │   └── database.js
│   ├── App.jsx         # 主应用组件
│   ├── main.jsx        # 入口文件
│   ├── server.js       # Express 服务器
│   └── index.css       # 全局样式
├── public/             # 静态资源
├── index.html          # HTML 模板
├── vite.config.js      # Vite 配置
└── package.json        # 项目配置
```

## 许可证

MIT License