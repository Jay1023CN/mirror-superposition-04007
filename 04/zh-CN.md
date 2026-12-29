# 分子镜像叠合实验评分表

每行全满足得 5 分，否则得 0 分。视觉 25 分，功能 30 分，定量 45 分。总分 100。每行单独记是或否，附实际证据。数值按未舍入导出检查，除特别标注外绝对容差为 10⁻⁵。屏幕位置用 CSS 像素。

表中路径指向参考成品的实测证据。评价新答案时需重新运行被评项目并采集同类证据。V3 和 Q5 的背视均从端视开始。Q9 检查评分过程，由评测者执行。

## 视觉 · 25

| 编号 · 需求 · 分 | 操作 | 是的条件 | 否的反例 | 实测证据 |
|---|---|---|---|---|
| V1 · R1, R8 · 5 | 1280 × 800 打开初态。 | 同屏可见 A、B 两台，各有 C 与四个带名末端，Br、Cl 不截断。每台可数四根键。 | 两台重叠或误把 Cl 标为 C。 | [split.jpg](evidence/figures/split.jpg) · [split.json](evidence/pixels/split.json) |
| V2 · R1, R8 · 5 | 390 × 844 点 A、B、叠合，切换英文与高对比。 | 页面宽度不超过 390 CSS px。单台均能读出 Br、Cl，叠合后两种符号不同且保留元素名。 | 只改球的颜色，或文字溢出。 | [phone-a.jpg](evidence/figures/phone-a.jpg) · [phone-b.jpg](evidence/figures/phone-b.jpg) · [phone-en-contrast.jpg](evidence/figures/phone-en-contrast.jpg) · [browser.txt](evidence/browser.txt) |
| V3 · R1, R5 · 5 | 依次对准 Br、Cl，沿偏差看，再转 180°。 | 重叠处先见蓝色 F 中心，再见白色 H 中心。两个朝向均只显示前球的中心字样。 | 按绘制顺序固定盖住同一颗球。 | [end.jpg](evidence/figures/end.jpg) · [back.jpg](evidence/figures/back.jpg) · [back.json](evidence/pixels/back.json) |
| V4 · R3, R5 · 5 | 两键对齐后，在两种屏宽看叠合侧视。 | A 为虚轮廓，B 为有体积的实体，两条未合连线各带一个数值。标注框互不相交，距任一抓取中心大于 8 CSS px。 | 只显示总分或标签盖住球心。 | [side.jpg](evidence/figures/side.jpg) · [phone-side.jpg](evidence/figures/phone-side.jpg) · [phone-side.json](evidence/pixels/phone-side.json) |
| V5 · R1, R5, R8 · 5 | 由坐标和视图矩阵重投，和绘图区实测轮廓及标注线端点比较。 | 九个固定视图中，逐个可测球心与线端的欧氏偏差均 ≤ 2 CSS px。 | 只比较导出里两份坐标，漏掉整层渲染错位。 | [projection.py](projection.py) · [read-pixels.js](read-pixels.js) · [projection.txt](evidence/projection.txt) |

## 功能 · 30

| 编号 · 需求 · 分 | 操作 | 是的条件 | 否的反例 | 实测证据 |
|---|---|---|---|---|
| F1 · R8 · 5 | 断网打开文件，再经本机 8291 打开。切换中英文并导出。 | 两种入口均可操作，页面异常与外部请求为零，初态下载的数值和元素一致。切换语言保留姿态。 | 本地入口空白，或切换语言清空实验。 | [browser.txt](evidence/browser.txt) · [local-http.json](evidence/poses/local-http.json) · [split.json](evidence/poses/split.json) · [english.json](evidence/poses/english.json) · [proof-en.jpg](evidence/figures/proof-en.jpg) |
| F2 · R2 · 5 | 分别拖动 A、B。窄屏触摸拖动 B。 | 每次被拖一台的旋转改变，另一台及相机保持原数值。 | 转模型实际改了相机。 | [rotated-a.json](evidence/poses/rotated-a.json) · [rotated-b.json](evidence/poses/rotated-b.json) · [touch.json](evidence/poses/touch.json) |
| F3 · R3, R4 · 5 | 量 A 上 Br 到 Cl，拖动 B 中心碳到 A。双键配准后分别点 F、H 行。 | 叠合共用原点，拖动前后姿态不变。三次下载分别记 A.Br–A.Cl、A.F–B.F、A.H–B.H，遮挡点仍可列表选择。 | 把两个台面之间的屏幕距离计入测量。 | [within-a.json](evidence/poses/within-a.json) · [dragged.json](evidence/poses/dragged.json) · [measure-f.json](evidence/poses/measure-f.json) · [measure-h.json](evidence/poses/measure-h.json) · [hidden-h.json](evidence/poses/hidden-h.json) · [interaction.mp4](evidence/interaction.mp4) |
| F4 · R2, R3 · 5 | 固定 Br，聚焦台面按一次左方向键，再固定 Cl。重做时换 F、Br 的顺序。 | 按键使 B 改变 5°，首键仍合。第二根锁定后能读出两个不同的指定约束。换序可重复。 | 第二步整体跳回默认姿态，忽略选择。 | [br.json](evidence/poses/br.json) · [twist.json](evidence/poses/twist.json) · [aligned.json](evidence/poses/aligned.json) · [f-then-br.json](evidence/poses/f-then-br.json) |
| F5 · R2, R5 · 5 | 拖动联动相机，再在两键配准后做端视、侧视、背转。 | 观察方向改变。每次仅转相机时，两组世界坐标、配对槽、逐点三维距离和重合数不变。 | 转到背面后自动换位或误差清零。 | [camera.json](evidence/poses/camera.json) · [end.json](evidence/poses/end.json) · [back.json](evidence/poses/back.json) · [side.json](evidence/poses/side.json) |
| F6 · R6, R7, R8 · 5 | 两组样本分别预测。双氢对照中换 B 编号，再重置。 | 预测后才显示依据。换号只改显示名。重置恢复原始坐标、元素、槽位配对、无约束与空测距。 | 重置后仍显示 H₂ 或沿用交换配对。 | [prediction.jpg](evidence/figures/prediction.jpg) · [double.json](evidence/poses/double.json) · [renamed.json](evidence/poses/renamed.json) · [reset.json](evidence/poses/reset.json) |

## 定量 · 45

| 编号 · 需求 · 分 | 操作 | 是的条件 | 否的反例 | 实测证据 |
|---|---|---|---|---|
| Q1 · R1 · 5 | 从输入重新生成两台初态，读出导出坐标。 | 单台 5 点 4 键，C=(0,0,0)，四根键长均为 1，六组键角余弦均为 −1/3。B 初态仅 x 反号。 | 镜像时把全部三轴取反。 | [split.json](evidence/poses/split.json) · [graph.py](graph.py) · [graphs.txt](evidence/graphs.txt) |
| Q2 · R2, R8 · 5 | 对任意稳定姿态重算坐标、矩阵和全部点对距离。 | 四元数范数 1，RᵀR=I，det R=+1。Rp₀ 与各点坐标逐分量一致。每台 10 个点对距离都守恒。 | 允许缩放、剪切或把镜像乘进旋转。 | [check.py](check.py) · [rotated-b.json](evidence/poses/rotated-b.json) · [geometry.txt](evidence/geometry.txt) |
| Q3 · R6, R7 · 5 | 按 br、cl、f、h 槽位，用前三点分别减末点，再求三重积。 | A 为 +3.07920144，B 为 −3.07920144。刚体旋转、改显示编号和替换元素都不改固定槽的符号。 | 只报绝对值，或因 H 换号而悄悄改槽序。 | [aligned.json](evidence/poses/aligned.json) · [renamed.json](evidence/poses/renamed.json) · [geometry.txt](evidence/geometry.txt) |
| Q4 · R3, R4 · 5 | 重置，对准 Br、Cl，检查 B 旋转和四个偏差。 | B 的姿态矩阵将镜件的 (x,y,z) 变为 (−x,z,y)。按上述顺序的偏差为 0、0、√(8/3)、√(8/3)，两次单查也为 √(8/3)。 | 按同一顶点位置把 F 和 H 错配。 | [aligned.json](evidence/poses/aligned.json) · [measure-f.json](evidence/poses/measure-f.json) · [measure-h.json](evidence/poses/measure-h.json) |
| Q5 · R5 · 5 | 记 d=√(8/3)，读 F 和 H 两对在 0°、45°、90° 和端视背面的量。 | 投影依次 0、d/√2、d、0。纵深为 d、d/√2、0、d。三维均为 d，始终 2/4。 | 把同一像素误判成三维重合。 | [end.json](evidence/poses/end.json) · [half.json](evidence/poses/half.json) · [side.json](evidence/poses/side.json) · [back.json](evidence/poses/back.json) |
| Q6 · R6 · 5 | 保持 Q4 姿态换双氢，独立枚举同元素双射并重编号。 | 按 A 槽顺序的 B 槽为 br、cl、h、f。四个距离均为 0，换号前后都为 4/4。 | 逐行最近点复用同一颗氢。 | [double.json](evidence/poses/double.json) · [renamed.json](evidence/poses/renamed.json) |
| Q7 · R7 · 5 | 在初态、锁 Br、再转动、锁两键和双氢状态，比较当前 RMSD 与全局最小值。 | 前四个指定状态 RMSD 及下限均为 √(4/3)，全合不可达。双氢正确配对在 Q4 姿态达到 0。仅按原槽仍为 √(4/3)。 | 把一次没对准当作不存在可行姿态。 | [proof-en.jpg](evidence/figures/proof-en.jpg) · [br.json](evidence/poses/br.json) · [twist.json](evidence/poses/twist.json) · [double.json](evidence/poses/double.json) |
| Q8 · R3, R5, R8 · 5 | 另取已转动的 A、B，先定 F 再定 Br。检查导出与测量。 | F、Br 均合，Cl、H 均差 √(8/3)。每行投影²加纵深²等于三维偏差²，三位小数显示误差 ≤ 0.000501。 | 只为默认的两键顺序写死答案。 | [f-then-br.json](evidence/poses/f-then-br.json) · [side.json](evidence/pixels/side.json) · [projection.txt](evidence/projection.txt) |
| Q9 · R2, R6, R8 · 5 | 将两份错误样本与未修改的真实下载送入同一复算器。 | 真实下载通过。反射因 det=−1 被拒，锁死氢编号因误差平方和 16/3 高于可达的 0 被拒。 | 只看文件名或 4/4 字样就给分。 | [reflection.json](controls/reflection.json) · [fixed-hydrogens.json](controls/fixed-hydrogens.json) · [rejections.txt](evidence/rejections.txt) · [check.py](check.py) |
