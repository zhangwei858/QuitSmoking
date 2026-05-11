# 戒烟打卡 App 构建说明

## 项目概述
本项目包含一个完整的Android应用，用于戒烟打卡记录。

## 目录结构
```
android-studio/
├── app/
│   ├── build.gradle          # 应用构建配置
│   ├── proguard-rules.pro
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── assets/public/    # Web应用文件 (HTML/CSS/JS)
│       ├── java/com/quitsmoking/app/
│       │   └── MainActivity.java
│       └── res/              # 资源文件 (图标/布局/字符串)
├── build.gradle              # 项目构建配置
├── gradle.properties
└── gradle/wrapper/
    └── gradle-wrapper.properties
```

## 构建步骤

### 方法一：使用Android Studio（推荐）

1. **安装Android Studio**
   - 下载地址: https://developer.android.com/studio
   - 安装完成后打开

2. **导入项目**
   - File → Open
   - 选择 `/workspace/android-studio` 文件夹
   - 点击OK

3. **同步Gradle**
   - Android Studio会自动检测build.gradle并提示同步
   - 点击"Sync Now"等待同步完成
   - 如果同步失败，检查网络连接

4. **构建APK**
   - Build → Build Bundle(s) / APK(s) → Build APK(s)
   - 等待构建完成
   - 点击"locate"查看APK文件位置

5. **安装到手机**
   - 通过USB连接手机（需开启开发者模式）
   - 或者将APK文件传输到手机直接安装

### 方法二：命令行构建

1. **安装Gradle** (如果已安装Android Studio可跳过)
   ```bash
   # macOS
   brew install gradle

   # Ubuntu
   sudo apt install gradle
   ```

2. **安装Android SDK**
   - 确保ANDROID_HOME环境变量已设置

3. **执行构建**
   ```bash
   cd /workspace/android-studio
   gradle assembleDebug
   ```

4. **APK输出位置**
   ```
   app/build/outputs/apk/debug/app-debug.apk
   ```

## 应用特性

### 离线使用
- 应用内置完整Web文件，可完全离线使用
- 所有数据存储在手机本地

### 功能模块
- **首页**: 戒烟天数统计、健康进度徽章、快捷打卡
- **抽烟记录**: 每日抽烟次数记录、统计分析
- **日历**: 历史打卡记录日历视图
- **我的**: 个人设置、重置数据

### 技术说明
- 使用原生Android WebView加载HTML5应用
- 支持JavaScript和DOM存储
- 绿色环保主题设计

## 注意事项

1. **首次安装**: 需要在手机上允许安装未知来源应用
2. **数据备份**: 定期备份`/data/data/com.quitsmoking.app/`目录
3. **卸载**: 卸载应用会清除所有本地数据

## 获取帮助
如有问题，请检查:
- Android Studio版本是否 >= 2022.3
- Gradle版本是否 >= 8.0
- Android SDK版本是否 >= 34
