# 分子镜像叠合实验

**Molecular mirror superposition**　·　#04007　·　Visual Coding　·　3D 分子结构　·　困难

把两个球棍的中心碳放在一起。对准溴和氯，转到端视，再慢慢转到侧面。四对原子可以在屏幕上都重合，真正的空间重合却只有两对。保持姿态，把氟换成氢，再查一遍。

Align Br and Cl, look end-on and move slowly to the side. Four pairs can share their projected positions while only two coincide in space. Replace F with H on both models without changing their poses, then test again.

[操作实录 · 37 s](04/evidence/interaction.mp4)　·　[入口 · Entry point](03/index.html)　·　[运行说明 · Run](03/README.md)　·　[中文评分表](04/zh-CN.md)　·　[English rubric](04/en.md)

![侧视下的两组偏差 · Side view after two bond alignments](04/evidence/figures/side.jpg)

## 一个题目，四部分 · One task in four parts

| 目录 · Folder | 内容 · Contents | 快速入口 · Start here |
|---|---|---|
| 01 | 两轮需求与修订背景 / Two-round brief and origin | [中文](01/zh-CN.md) · [English](01/en.md) |
| 02 | 原创输入数据、布局、标记和操作卡 / Input data, layout, markers and action card | [格式 · Contract](02/format.md) · [原子 · Atoms](02/atoms.json) · [键 · Bonds](02/bonds.csv) · [草图 · Sketch](02/desk.svg) |
| 03 | 完整参考成品 / Runnable reference implementation | [离线入口 · Offline entry](03/index.html) · [代码结构 · Source map](03/README.md) |
| 04 | 评分、复算、错误样本与实测 / Rubric, verifiers, negative controls and observations | [复核指南 · Evaluation](04/README.md) · [评分条目 · JSON](04/rubric.json) · [数学依据 · Derivation](04/mathematics.md) |

**用于训练或盲评时**，将一种语言的 01 和完整 02 作为问题。把本页、03、04 与来源记录留在评测侧。  
**For a blind coding exercise**, provide one language from 01 plus all of 02. Keep this overview, 03, 04 and provenance separate from the prompt.

## 干净启动 · Clean start

下载完整目录后双击 `03/index.html`。支持 WebGL 2 的现代浏览器即可。无编译、依赖安装或外部请求。GitHub 文件页只展示源码。  
Download the directory and open `03/index.html` locally in a WebGL 2 browser. No build, install or network access is required. A repository file page displays source code.

也可从根目录运行以下命令，再访问 [127.0.0.1:8291](http://127.0.0.1:8291/)。 / Optional loopback launch from the repository root

```sh
cd 03
python3 -m http.server 8291 --bind 127.0.0.1
```

实测 Edge 159.0.4402.72、WebGL 2.0、macOS 27.3 arm64。离线文件和本机 HTTP 初态导出一致。1280 × 800 桌面及 390 × 844 浏览器触控模拟均记录到页面异常 0、外部请求 0。 / See [browser.txt](04/evidence/browser.txt) for the two launch paths and the emulated touch viewport.

## 可判定条件 · Examples of binary checks

- **视觉 25 分 · Visual**　V5 把导出坐标重投到实测画面。逐点与连线端点误差均须 ≤ 2 CSS px。 / Each measured center and connector endpoint must be within 2 CSS px.
- **功能 30 分 · Functional**　F5 相机转半周，世界坐标、配对、距离与重合数全部不变。 / Reversing the camera preserves both poses, pairing, distances and count.
- **定量 45 分 · Quantitative**　Q4 对准 Br 与 Cl 后的四个偏差为 0、0、√(8/3)、√(8/3)。Q6 换为双氢且允许交换后四个偏差均为 0。容差 10⁻⁵。 / The two remaining offsets are √(8/3) before substitution. Both vanish after the permitted H exchange.

在仓库根目录执行，使用 Python 3.9+ 标准库。 / From the repository root, Python 3.9+ standard library

```sh
python3 -B 04/replay.py
```

[实测输出节选 · Recorded output](04/evidence/replay.txt)

```text
PASS alternate order, locked twist and Br/Cl alignment  F=H=1.63299316  RMSD=1.15470054
PASS 0/45/90/180 degrees  projected offsets 0.00000000 1.15470054 1.63299316 0.00000000
PASS 49 raster centers max 0.3660 CSS px, 20 SVG endpoints max 0.0006 CSS px
PASS rejected reflection.json for determinant
PASS rejected fixed-hydrogens.json for nonminimal element pairing
```

[逐文件来源 · Provenance](sources.csv)　·　[使用权 · Rights](RIGHTS.md)　·　[场景区别 · Distinctness](04/distinct.md)
