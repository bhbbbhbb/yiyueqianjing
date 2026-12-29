# 一月千境

七首诗、七个月相与七重粒子山水。左右探身可以改变观察角度，走远换景，站定三秒读诗。

## 观看

打开 GitHub Pages 发布的 HTTPS 网址，建议使用桌面版 Chrome 并开启图形加速。首次访问需要加载点云。点击画面启动配乐，按 M 静音，按 F 全屏。

- 移动鼠标或挥动手指扰动粒子，长按画面进入近景。
- 滚轮、方向键、左右滑动或底部月相均可换景。点击月亮或按 P 展开和收起诗词。
- 点击摄像头图标或按 C 并授权，开启人体与手势感应。模型在首次开启时加载，图像在浏览器内处理。再次按 C 关闭感应。
- 网站地址末尾加 `?compat=1` 可切换到简化的实时点云渲染。加 `?scene=3` 可从第三幕开始。

## 部署

这是静态网站，可直接部署到 GitHub Pages。将 `index.html`、`src/`、`assets/`、`README.md` 放在发布分支根目录，保留子目录结构。可同时提交 `.nojekyll` 跳过 Jekyll 构建。

在仓库的 **Settings → Pages** 选择 **Deploy from a branch**，选中存放上述文件的分支和 **/(root)**，保存后点击 **Visit site**。详见 [GitHub Pages 发布源设置](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 素材与依赖

- 月面纹理来自 [NASA Scientific Visualization Studio, CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/)，Ernie Wright，NASA/GSFC，Arizona State University，LROC。
- 本地识别使用 [MediaPipe Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) 及 Pose Landmarker Lite、BlazeFace、Hand Landmarker 模型。相关许可与声明见 [LICENSE](assets/vision/LICENSE) 和 [NOTICE](assets/vision/NOTICE)。
- 七段配乐与对应诗景一同加载。音乐和视觉素材的使用权归各自权利人所有。
