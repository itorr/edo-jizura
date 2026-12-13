# 绘动 JIZURA 歌词组件

一个离线组件包含 27 种主题，默认透明画布 1920 × 1080，采集帧率 30 fps。解压后把 `JIZURA.widget.edo` 拖入绘动预览，在「面捕 → 输入」开启歌词输入。

- 每首歌按随机种子打乱 27 种主题，按歌词行号依次切换，轮完后循环。暂停时保持当前画面，跳播时按行号恢复对应主题。
- 组件设置可调整画布宽高。打开「中央留空」让歌词尽量避开画面中央的模型。
- 「显示翻译」使用播放器提供的译文。修改「随机种子」可更换编排，同一首歌回放时相同歌词位置沿用相同编排。
- 动效按绘动提供的行时间生成，跟随暂停、跳播和换歌。没有歌词时保持透明。组件不分析音频节拍，也不负责整曲剪辑或视频导出。
- 使用本机字体，字形可能与加载在线字体的编辑器不同。

## 来源与构建

使用 [JIZURA 0.14.0](https://github.com/852wa/JIZURA/tree/46a33b7efda08eab72c14e458394f6350959a798) 的排版、动效和绘制模块，原作者 hakoniwa，按 [MIT 许可](LICENSE) 分发。各组件内含许可全文。

用 Node.js 24，在本仓库根目录执行以下命令。构建生成 `dist/widgets/` 和 `dist/edo-jizura-v0.14.0.zip`。测试从压缩包读取实际组件，用原生 Skia 画布检查逐行播放和透明输出。

```sh
git clone https://github.com/852wa/JIZURA upstream
git -C upstream checkout 46a33b7efda08eab72c14e458394f6350959a798
npm ci --ignore-scripts
npm run build
npm test
```
