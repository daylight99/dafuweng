# 🎲 大富翁 Monopoly

一款卡通风格的大富翁（Monopoly）网页游戏，支持 **2-4 人本地轮流对战**，采用 PWA 架构，可安装到手机桌面离线游玩，也可打包为安卓 APK。

## ✨ 功能特性

- 🎨 **卡通风格美术**：AI 生成的城市棋盘背景与应用图标
- 📱 **横屏铺满布局**：地图最大化显示，侧边窄条展示玩家头像
- 👆 **点击头像看详情**：弹出面板显示玩家现金、房产估值、总资产，以及每块地产的买价、当前过路费、各等级租金、升级费
- 🙈 **金额可隐藏**：玩家可自行控制金额展开/收起，增加博弈感
- 🎲 **单骰子玩法**：掷骰前进、买地、收租、盖房
- 🃏 **完整规则**：机会/命运卡、监狱、所得税、破产判定
- 💾 **PWA 离线支持**：可添加到主屏幕，无需联网

## 📂 项目结构

```
.
├── index.html        # 入口页面
├── manifest.json     # PWA 配置
├── sw.js             # Service Worker（离线缓存）
├── css/
│   └── style.css     # 样式（含横屏布局）
├── js/
│   ├── data.js       # 棋盘地块、卡牌等游戏数据
│   ├── game.js       # 核心游戏逻辑（Game 类）
│   ├── render.js     # Canvas 棋盘渲染
│   ├── ui.js         # 界面交互、详情面板
│   └── main.js       # 入口初始化
└── assets/
    ├── board-bg.png  # 棋盘背景
    └── icons/        # 应用图标
```

## 🚀 本地运行

由于使用了相对路径资源，建议用静态服务器运行（而非直接双击打开）：

```bash
# 任选一种
npx serve .
# 或
python3 -m http.server 8080
```

然后浏览器访问 `http://localhost:8080`。

## 📱 打包为安卓 APK

项目使用 [Capacitor](https://capacitorjs.com/) 打包。需要本地安装 JDK 17 与 Android SDK：

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug
# 产物：android/app/build/outputs/apk/debug/app-debug.apk
```

## 🎮 游戏规则简介

- 玩家轮流掷骰子前进，停在无主地产可购买
- 停在他人地产需付过路费（盖房后租金递增）
- 集齐同色组地产可盖房升级
- 入狱后停一回合自动出狱
- 资金耗尽且无法变卖即破产出局，最后剩一人获胜

## 📄 License

MIT
