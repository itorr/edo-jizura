# 绘动 JIZURA 歌词大全

一个离线组件，27 种动态歌词主题。默认透明画布为 1920 × 1080。

从 [Releases](https://github.com/itorr/edo-jizura/releases/latest) 下载 `.widget.edo`，拖入[绘动](https://edo.utae.cn/)预览，在「面捕 → 输入」开启歌词输入。

- 在「主题开关」逐个选择喜欢的主题。当前范围内全部关闭时，画面保持透明。
- 每 1～32 行切换一次，也可按开关旁的编号固定主题。调整随机种子可更换顺序。
- 支持中央留空、动效强度、色差、装饰、分镜、帧率和译文样式。使用本机字体，译文由播放器提供。

## 来源与许可

使用 hakoniwa 的 [JIZURA v0.14.0](https://github.com/852wa/JIZURA/tree/46a33b7efda08eab72c14e458394f6350959a798) 排版和渲染代码，沿用 [MIT 许可](LICENSE)。绘动版按实时歌词逐行编排，组件内含原许可全文。

## 构建

使用 Node.js 24，输出为 `dist/widgets/JIZURA-v<版本号>.widget.edo`。

```sh
git clone https://github.com/852wa/JIZURA upstream
git -C upstream checkout 46a33b7efda08eab72c14e458394f6350959a798
npm ci --ignore-scripts
npm run build
npm test
```
