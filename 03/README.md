# 分子镜像叠合实验 · Molecular mirror lab

## 直接打开 · Open locally

双击 [index.html](index.html)。需要允许 JavaScript 和 WebGL 2。页面本身不需要构建、包管理器、账户、CDN 或本地服务器。正常的断网路径是浏览器直接打开文件。显示“未能启动 WebGL 2”时，请检查当前浏览器的图形加速与 WebGL 支持。

Open [index.html](index.html) with JavaScript and WebGL 2 enabled. There is no build step, package install, account, CDN or server requirement. A WebGL availability message means the browser has not supplied the required graphics context.

## 本机 HTTP · Optional loopback server

从本仓库根目录执行。 / From the repository root run

```sh
cd 03
python3 -m http.server 8291 --bind 127.0.0.1
```

打开 [本机实验台 / local lab](http://127.0.0.1:8291/)。按 Ctrl+C 停止服务。网址后加 `?lang=en` 或点 EN 使用英文。 / Open the link, then press Ctrl+C to stop the server. Append `?lang=en` or use EN for English.

## 操作 · Controls

| 任务 · Task | 方法 · Action |
|---|---|
| 旋转 · Rotate | 分开时拖各自的球棍。叠合时转 B。按 Shift 拖动或点相机可联动观察。 / Drag either station in split mode or B in overlay. Shift-drag or use Camera to move the view. |
| 叠合 · Overlay | 桌面把 B 的中心碳拖到 A。窄屏点 A、B 或叠合。虚线为原件，实体为镜件。 / Drag the B carbon onto A. On narrow screens choose A, B or Overlay. A is outlined and B solid. |
| 配准 · Align | 点逐点偏差右端准星。第一根键固定后，可拖动、用偏角尺转动或直接选择第二根键。点勾解锁。 / Use the crosshairs. After one bond is fixed, drag, use the angle control or select another bond. Click a check mark to release. |
| 观察 · Inspect | 端视后拖动 0°–90° 的相机标尺，180° 从当前方向转到背面。 / End-on opens the view slider. The 180° control reverses the current sightline. |
| 测距 · Measure | 点两颗露出的球、用列表选任意两点，或直接点偏差行。回到“转模型”结束测距。 / Pick visible spheres, choose any two atoms from the lists or click a row. Return to Model to leave Measure. |
| 预测 · Predict | 先选能或不能，再转动模型，比较即时误差与最小值。每种样本各记一次当前选择，重置即清空。 / Choose an answer, then rotate the model. The current and best possible errors can differ. Choices remain in memory per specimen until reset. |
| 键盘 · Keyboard | Tab 聚焦台面。A、B 选台，O 叠合，方向键和 Q/E 每次 5°，Shift 转相机，Esc 解锁。Tab 访问按钮、标尺与列表。 / Tab to the stage. Use A/B, O, arrows and Q/E, Shift for camera and Esc to release. Tab reaches buttons, sliders and lists. |
| 导出 · Export | 静止后点导出数据。记录保留数值和配对，排除个人信息和预测选项。 / Download JSON once motion stops. It includes geometry and correspondence, omitting prediction choices and personal data. |

## 结构 · Files

- [specimen.js](specimen.js) 是 [atoms.json](../02/atoms.json) 和 [bonds.csv](../02/bonds.csv) 的离线数据副本。修改输入时同步更新副本。 / Inline data copy for local file access. Update it with any source-data change.
- [geometry.js](geometry.js) 处理四元数、配准和同元素配对。 / Quaternion, alignment and correspondence routines.
- [glass.js](glass.js) 建球面和圆柱网格，用原生 WebGL 2 着色、深度测试。 / Mesh construction, shading and depth testing in WebGL 2.
- [drawing.js](drawing.js) 将同一批三维点投到 CSS 坐标，绘制参考轮廓、标记和测距线。 / Orthographic projection, reference outlines and measurement overlays.
- [desk.js](desk.js) 负责交互、双语文案、动画与下载。[desk.css](desk.css) 负责双台和窄屏布局。 / Interaction, localisation, transitions, export and responsive layout.

实测环境、操作序列、原始输出和复算方法见 [评测说明 / Evaluation](../04/README.md)。
