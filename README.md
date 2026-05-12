这是一款自己闲暇时做来给自己用的，全AI流程，GLM5.1
技术架构
┌─────────────────────────────────┐
│         Android 壳层             │
│  MainActivity (AppCompatActivity)│
│  WebView 加载本地 HTML 资源       │
└──────────────┬──────────────────┘
               │ file:///android_asset/public/
┌──────────────▼──────────────────┐
│         前端应用层               │
│  HTML5 + CSS3 + JavaScript      │
│  离线优先，PWA 风格              │
├─────────────────────────────────┤
│  index.html  页面结构            │
│  style.css   样式               │
│  config.js   配置常量            │
│  state.js    全局状态            │
│  utils.js    工具函数            │
│  api.js      数据层(离线+在线)   │
│  app.js      业务逻辑           │
│  sw.js       Service Worker     │
└─────────────────────────────────┘

文件架构
android-studio/
├── app/
│   ├── build.gradle                    # 应用构建配置
│   └── src/main/
│       ├── AndroidManifest.xml         # 应用清单
│       ├── java/.../MainActivity.java  # Android 壳层
│       ├── res/                        # Android 资源
│       │   ├── layout/activity_main.xml
│       │   ├── mipmap-*/ic_launcher*.png
│       │   └── values/strings.xml
│       └── assets/public/              # 前端资源
│           ├── index.html              # 页面结构
│           ├── manifest.json           # PWA 清单
│           ├── sw.js                   # Service Worker
│           ├── css/style.css           # 样式
│           └── js/
│               ├── config.js           # 配置常量
│               ├── state.js            # 全局状态
│               ├── utils.js            # 工具函数
│               ├── api.js              # 数据层
│               └── app.js              # 业务逻辑
├── build.gradle                        # 根构建配置
├── settings.gradle                     # 项目设置
├── gradle/wrapper/                     # Gradle Wrapper
├── .gitignore
├── DESIGN.md                           # 本文档
└── README.md                           # 项目说明
