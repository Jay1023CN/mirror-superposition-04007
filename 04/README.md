# 评测与复算 · Evaluation

[中文评分表](zh-CN.md) · [English rubric](en.md) · [机器可读条目 / JSON](rubric.json) · [数学推导 / Derivation](mathematics.md) · [独立性核查 / Distinctness](distinct.md)

## 用作编程样本 · Use as a coding task

给被评模型 **01 中的一种语言和整个 02**。单独保存 03 作为参考实现，04 作为评测包。根说明、来源目录和证据也留在评测侧，以免透露答案。两种语言、两组样本和两个反例均属同一题。每行记录是或否及证据。观察新实现时重新采样。

Give the solver **one language from 01 and all of 02**. Keep the reference code, evaluation materials, root notes and provenance on the evaluator side. The languages, control specimen and negative records belong to one task. Record a yes/no decision and observed evidence per row. Recollect evidence for each candidate.

## 一分钟复核 · Quick verification

在仓库根目录运行。复算只需 Python 3.9+ 标准库，未导入网页 JavaScript。  
From the repository root, use Python 3.9+ with its standard library. No browser code is imported by the numerical checker.

```sh
python3 -B 04/replay.py
python3 -B 04/check.py 04/evidence/poses/side.json 04/evidence/poses/double.json
python3 -B 04/projection.py 04/evidence/poses/back.json 04/evidence/pixels/back.json
python3 -B 04/graph.py
```

实测输出节选 / Excerpt from [replay.txt](evidence/replay.txt)

```text
PASS alternate order, locked twist and Br/Cl alignment  F=H=1.63299316  RMSD=1.15470054
PASS 0/45/90/180 degrees  projected offsets 0.00000000 1.15470054 1.63299316 0.00000000
PASS 49 raster centers max 0.3660 CSS px, 20 SVG endpoints max 0.0006 CSS px
```

## 如何检出错误 · Negative calibration

下面这条命令专门输入错误文件。实测退出码为 1。两个文件均应分别拒绝。  
This command intentionally passes invalid records. It returned exit status 1 with two separate rejections.

```sh
python3 -B 04/check.py 04/controls/fixed-hydrogens.json 04/controls/reflection.json
```

- [reflection.json](controls/reflection.json) 把 B 的变换改为反射并伪造零偏差。刚体内部距离仍对，但行列式为 −1。没有任何单位四元数可表示这个矩阵。 / A second reflection fakes a perfect match without changing internal distances. Its determinant is −1 and it cannot come from a unit quaternion.
- [fixed-hydrogens.json](controls/fixed-hydrogens.json) 在双氢时强按槽配对，随之重算每对距离。表内数值自洽，代价却高于最小值。 / A consistent distance table for a nonminimal forced assignment, even though a zero-cost exchange exists.

[原始拒绝输出 / Rejections](evidence/rejections.txt) · [构造过程 / Generator](make_controls.py). `python3 -B 04/make_controls.py rebuilt-controls` writes a new directory. `replay.py` compares both saved controls with the deterministic mutations and checks the rejection reasons.

## 重新采样 · Fresh capture

直接双击 [03 入口](../03/index.html) 操作，静止后导出。用 `python3 -B 04/check.py path/to/download.json` 检查任意一次实验。下列自动采集仅供希望按同一序列重放的评测者使用。运行网页、读取本包证据或用 Python 复算均不需要 Playwright。

Open the [local entry](../03/index.html), use the controls, then download a settled state. Check that download with the command above. The following optional browser capture is for reproducing the recorded UI sequence. It requires Node, Playwright and Microsoft Edge already available locally. These tools are unnecessary for opening the page or replaying the saved numerical observations.

在第一个终端从仓库根目录启动回环服务。 / Terminal one, from the repository root

```sh
cd 03
python3 -m http.server 8291 --bind 127.0.0.1
```

第二个终端从仓库根目录运行。输出目录必须是新路径。完成后回到第一个终端按 Ctrl+C。 / Terminal two, from the repository root. Use a fresh output path. Stop the server when done.

```sh
node 04/collect.cjs new-evidence
python3 -B 04/replay.py new-evidence
```

实测于 macOS 27.3 arm64、Edge 159.0.4402.72、WebGL 2.0 / GLSL ES 3.00、Python 3.9.6、Node 20.20.2、Playwright 1.62.1。桌面 1280 × 800 开启动画。390 × 844 采用浏览器触控模拟、DPR 1、减少动态效果。未在实体手机上测试。实测启动与动作日志见 [browser.txt](evidence/browser.txt)。

Recorded on macOS 27.3 arm64 with the versions above. Desktop motion was enabled at 1280 × 800. The 390 × 844 capture used browser touch emulation, DPR 1 and reduced motion. No physical phone was tested. [collect.cjs](collect.cjs) exercises the reference controls. Adapt its selectors for a different UI, keeping the same gestures, data contract and tolerances. A visual pass still requires inspection of the actual candidate.

## 操作顺序与取证 · Sequence and evidence

| 场景 · Case | 动作 · Procedure | 原始材料 · Record |
|---|---|---|
| 文件与本机服务 · Launch | 禁网打开本地文件，再以回环地址重开 / Open offline and compare a fresh loopback launch | [split](evidence/poses/split.json) · [local-http](evidence/poses/local-http.json) |
| 非默认姿态 · Free poses | 量距，分别拖两台，合台，转相机，先 F 后 Br / Measure, drag A and B, overlay, orbit and fit F then Br | [geometry.txt](evidence/geometry.txt) · [f-then-br](evidence/poses/f-then-br.json) |
| 约束 · Constraints | 重置，预测，定 Br，键盘转 5°，定 Cl，逐点测 F 和 H / Reset, predict, fix Br, twist 5°, fix Cl, measure both remaining pairs | [twist](evidence/poses/twist.json) · [aligned](evidence/poses/aligned.json) |
| 遮挡 · Occlusion | 端视，列表选 H，背转，回端视，转 45° 和 90° / End-on, select hidden H, reverse, return, then 45° and 90° | [hidden H](evidence/poses/hidden-h.json) · [back](evidence/figures/back.jpg) · [side](evidence/figures/side.jpg) |
| 置换 · Permutation | 换 F，交换 H 编号，切英文，重置 / Replace F, swap labels, switch language, reset | [double](evidence/poses/double.json) · [renamed](evidence/poses/renamed.json) · [English](evidence/poses/english.json) · [reset](evidence/poses/reset.json) |
| 触屏 · Touch | 切换台面，触摸拖 B，重置后叠合，切换高对比和样本 / Switch stations, touch-drag B, reset, overlay, change contrast and specimen | [touch](evidence/poses/touch.json) · [contrast](evidence/figures/phone-en-contrast.jpg) |

[连续操作实录](evidence/interaction.mp4) 是单独一次实际浏览器操作。为看清按下与拖动，录制时附加跟随指针的光圈。未替换模型帧。约第 18 秒切至端视，第 20–25 秒连续转相机，第 25 秒开始替换 F。视频不含声音。  
The [continuous capture](evidence/interaction.mp4) is a separate browser run with a cursor halo. It shows the real rendered sequence. See [action times](evidence/cues.csv) and [media metadata](evidence/video.json). The numerical data come from direct downloads, not video sampling.

## 画面复核的边界 · Pixel checks

[read-pixels.js](read-pixels.js) 在标准颜色、静止状态下连续两次切换标记，要求浏览器同步重绘，然后从 WebGL 读出逐行透明边界、蓝色边界与球心颜色。另从 SVG 读取文字中心、路径首尾和标注框。脚本不读取网页的配准结果。用 [projection.py](projection.py) 从独立下载的视图重新投影，以字样为搜索区域线索，用轮廓点最小二乘拟圆。背视时白色小球挡在蓝球前，分开拟合白蓝交界和外轮廓。

The probe samples actual pixels before the drawing buffer is discarded. The checker fits circles to measured contours, using labels to locate search regions. At the reverse view the smaller white H lies inside the outline of the blue F. Both boundaries are measured. [projection.txt](evidence/projection.txt) covers nine specified poses only. Fully hidden centers without an exposed contour are checked through the model coordinates and visibility order, never counted as directly measured raster centers. The extractor assumes this reference's colours, markup and known camera cases. Different renderers require equivalent observation methods.

## 形成记录 · Development evidence

原始投影试算 [sightline.py](evidence/origin/sightline.py) 与 [输出](evidence/origin/sightline.txt) 保留了第二轮问题的数值起点。[早期双台](evidence/origin/first-pair.png) 只检查实体球棍。[早期侧视](evidence/origin/early-side.png) 中 Cl 靠近 C，误差线穿过中心。终版改用正交转向，分开标注投影与纵深，遮掉实体内部的连线。上述两图只用于追溯，不参加终版评分。

The early projection calculation, unlabelled render and early side view document the revision. Crowding around Cl and C and lines crossing atom centers led to the revised side camera, separate depth readings and masked lines. The early illustrations are excluded from scoring.
