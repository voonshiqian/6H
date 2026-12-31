# 毕业回忆录 ✨

一个用于展示毕业季照片、视频、留言和背景音乐的相册网站。

## 功能

- 🖼️ 照片库 - 按年级（1H-6H）分类展示
- 🎬 视频库 - 回放毕业典礼等视频  
- 💬 留言板 - 毕业祝福留言
- 🎵 音乐条 - 背景音乐播放器
- 🌐 语言选择 - 中文/英文

## 项目结构

```
.
├── index.html          # 主页面
├── photo-manifest.json # 照片清单
└── images/
    ├── 1H/action/, 1H/static/, ...
    ├── 2H/...
    └── ... (1H-6H，每个年级包含 action 和 static 两类文件夹)
```

- `images/<grade>/<kind>/`：按年级（1H-6H）和类型（action/static）组织图片

## 如何使用

1. 打开 `index.html` 在浏览器查看
2. 点击 **"进入回忆"** 选择班级和照片类型
3. 点击 **"留言板"** 留下祝福
4. 点击 **"音乐条"** 播放背景音乐
5. 底部右上角 🔒 为管理菜单（需 Supabase 账号）

## 本地预览

在项目根目录启动一个静态服务器即可预览：

```bash
python3 -m http.server 8000
```

然后浏览器打开 <http://localhost:8000>

## 技术栈

HTML5 + CSS3 + JavaScript + Supabase