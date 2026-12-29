# 输入与导出格式 · Data contract

## 素材 · Inputs

| 文件 · File | 用法 · Use |
|---|---|
| [atoms.json](atoms.json) | 单台矢量、标记和替换规则 / One station, marker palette and replacement rule |
| [bonds.csv](bonds.csv) | 单键连接表 / Single-bond connectivity |
| [desk.svg](desk.svg) | 布局草图，示意图不用于读数 / Layout sketch, never measure its artwork |
| [symbols.svg](symbols.svg) | 常规色与非颜色标记 / Colours and redundant shape codes |
| [actions.md](actions.md) | 操作卡 / Student action card |

UTF-8。数据为题目专门构造。A 取每行 `vector` 除以 `√divisorSquared`。B 的初态只对 `reflect` 指定的坐标取反。列向量，右手系。碳位于原点。一个长度单位等于一根理想化 C–X 键。标记半径用于画球，测距只用球心。颜色为 sRGB。没有实验测量值，球半径也不代表范德华半径。

The UTF-8 data were built for this problem. Divide each input vector by `√divisorSquared` for A. Negate only the indicated coordinate for B's initial state. Use column vectors in right-handed coordinates, carbon at the origin. One unit equals one ideal C–X bond. The sRGB palette and radii are for rendering. Measure from centers. Neither coordinates nor marker sizes are empirical chemical measurements.

CSV 列 `center,terminal,order` 以槽位 id 连接两端。每座台独立应用同一张表。第二样本按 `control` 同时替换两台的元素，保留槽位和姿态。编号用来辨认球，不能约束同元素配对。距离平方和相同时，优先保留原槽顺序。三重积顺序始终为 br、cl、f、h，前三点各减去末点再按行取行列式。

CSV columns `center,terminal,order` join slot IDs. Apply the same table separately to each station. Apply `control` to both stations without moving atoms or deleting a slot. Display numbers must not constrain same-element matching. Prefer the original slot order for a tie. Compute the determinant in slot order br, cl, f, h, using the first three points minus the fourth as rows.

## 坐标与口径 · Coordinates and tolerances

- `R` 为相对各自初始模型的旋转。先算 `p = R p₀`，再算 `eye = V p`。相机共用 V，眼坐标 z 正向朝观察者。 / R acts on that model's own initial geometry. V is the shared view rotation. Positive eye z points toward the viewer.
- 令 `Δ = pB − pA`。三维偏差为 `‖Δ‖`。投影偏差为 `hypot((VΔ)x,(VΔ)y)`，纵深为 `|(VΔ)z|`。各自台面偏移不参与这些距离。 / Remove the station offsets from all three distances. Use the full norm, the norm of the first two eye components and the absolute third eye component, respectively.
- `screenCSS = centerCSS + pxPerBond × [eye.x, −eye.y]`。视口绝对位置再加 `originCSS`。 / Screen positions are local to the drawing rectangle. Add its origin for viewport coordinates.
- 重合阈值为 10⁻⁵，含等号。计算和导出不先取整。当前 RMSD 取四个末端三维偏差的平方均值再开方。 / Inclusive match tolerance 10⁻⁵. Preserve full precision in the export. RMSD is the square root of the mean squared spatial offset of the four tips.
- 四元数顺序为 `[w,x,y,z]`，矩阵按行给出。 / Serialize unit quaternions scalar first and matrices as arrays of rows.

## 可交换 JSON · Interchange format

一份导出只描述一个稳定时刻。下表规定机器可读的字段。输入素材不含已完成的导出。  
Each download describes a single settled state. The field names below support machine scoring. No solved record is included in this input set.

| 路径 · Path | 类型及约定 · Type and convention |
|---|---|
| `schema, formula, unit, epsilon` | `mirror-lab/1` · `CHBrClF` or `CH2BrCl` · `atoms.json` 中的 unit / same unit string · 0.00001 |
| `swappedLabels` | B 的氢是否重编号 / Boolean flag for B label swap |
| `projection` | `kind=orthographic`, `pose`, `rotation`, `view` 字符串 / view name, `sizeCSS=[w,h]`, `originCSS=[left,top]`, `pxPerBond`, `layout=split/single/overlay`, `shown` 台名数组 / visible stations |
| `models.A`, `models.B` | `source` 初态说明 / source description, `pose`, `rotation`, `centerCSS`, `atoms`, `triple` |
| `models.*.atoms[]` | `slot`, `element`, `label`, `xyz`, `eye`, `screenCSS`, `radius`. 显示名为元素符号，双氢用 H₁、H₂ / Basic element labels, H₁ and H₂ for the control |
| `pairs[]` | 按 A 的 br、cl、f、h 排列 / A slot order. `a,b` 为槽位 / slot IDs, `element,labelA,labelB,delta,distance,projected,depth` |
| `locks,matched` | 已固定的键用 `[a,b]` 组成的数组表示 / Locked slot pairs, and integer count of coincident terminal pairs |
| `measurement` | 未选满为 null，否则含 `endpoints=[[station,slot],[station,slot]]` 和 `distance` / Null or two endpoints and their spatial distance |
| `fit` | `rmsd,minimum,possible,bySlot,byExchange,exchangedTriple`. 当前误差、理论最小值、能否全合、按槽误差、交换误差、交换顺序后 B 的三重积。 / Current RMSD, global minimum, feasibility, RMSD by original slots, RMSD with H exchanged, B triple in exchanged order. 最后两项在没有双氢时为 null / The last two are null without two H atoms. |

A 的两个氢依槽位 f、h 显示 H₁、H₂，B 初始同序，重编号只改 B 的显示名。并排时两台原点横坐标分别在绘图区 1/4 与 3/4，合台和单台时位于 1/2。两台 y 原点一致。  
A labels the f and h slots H₁ and H₂ in that order. B starts in the same order. Renumbering only changes B's display labels. Place the split origins at one quarter and three quarters of drawing width. Use the midpoint for overlay and single views. Both stations use the same y origin.

概念索引 · Concept reference — [IUPAC Gold Book, chirality, C01058](https://goldbook.iupac.org/terms/view/C01058.html). 只供查阅，运行不依赖外部页面。 / Optional reading only. The lab must run offline.
