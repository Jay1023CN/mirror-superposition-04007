# 场景与独立性 · Scope and distinctness

本题只有一组任务。两种分子共用同一组四面体槽位，第二种只作识别同元素置换的对照。以下旧题只用来划清边界，未收录其源码、数据表、画面或题面。  
There is one exercise. The second specimen is a control for interchangeable elements. The prior examples below are comparison points only. Their source, input tables, images and briefs are excluded.

## 分子图与操作 · Graph and operation

| 检查项 · Test | 本题 #04007 · This exercise | 同场景旧题 [#04008](https://github.com/Jay1023CN/butane-conformation-lab/tree/89cdca5b3f0189b9dd0c0dcb0be917d545451b2e) · Prior example |
|---|---|---|
| 单台输入 · Per model | 1 C 与四个末端，4 键，度序列 4,1,1,1,1 / One carbon, four tips and four edges | 4 C、10 H、13 键，4 个四度顶点、10 个叶节点 / Four carbon vertices of degree four and ten leaves |
| 哪些点会动 · Motion | 同一矩阵转动整座模型。全部十个点对距离守恒。 / One matrix rotates the entire model. All ten internal distances stay fixed. | 绕指定中键扭转一侧。端点之间的距离可以变化。 / A subset rotates about the central bond. The end-to-end distance changes. |
| 不能缺少的输出 · Observable | 同元素双射、每对的三维残差、槽位取向与最小可达偏差 / Element bijection, spatial residuals, ordered orientation and minimum attainable RMSD | 有符号二面角、端距与纽曼投影 / Signed dihedral, end distance and Newman projection |
| 最快的区分动作 · Discriminator | 保持姿态换 F，再给 H 重编号。错误的逐编号匹配会暴露。 / Replace F without moving the model, then exchange H labels. | 转动中键，观察构象与投影。 / Change the central torsion and observe the conformation. |

`python3 04/graph.py` 从本题输入计算当前图，与上表的公开摘要比较。顶点重命名保留度序列，因此不同度序列足以排除同构。度序列相同则不能据此判同构。

For a fresh comparison, supply a local copy of the [published comparator's input](https://github.com/Jay1023CN/butane-conformation-lab/blob/89cdca5b3f0189b9dd0c0dcb0be917d545451b2e/02-input/molecule.json) to `python3 04/graph.py path/to/molecule.json` or use `-` for standard input. [graphs.txt](evidence/graphs.txt) records the latter, using the corresponding saved release input. The default command works offline against the aggregate signature. A different degree sequence rules out graph isomorphism. Equal sequences alone would be inconclusive.

## 其他交付 · Other examples in the batch

| 样本 · Sample | 输入 · Input | 核心操作 · Operation | 评分量 · Observable |
|---|---|---|---|
| [#04684 布料 · Cloth](https://github.com/Jay1023CN/cloth-simulation-04684/tree/bfb729be3c653adcaf010658a5e0e970241e7f7f) | 布网、夹点和风载 / Fabric mesh, clamps, wind | 抓取、释放和约束求解 / Grab, release, solve constraints | 材料点位移、应变和回落 / Displacement, strain and settling |
| [#02098 能耗 · Energy](https://github.com/Jay1023CN/meterfold-energy/tree/0e6669ea3e07d376ecc8709560391d5f0f4b247a) | 计量时间序列 / Meter readings | 时间窗、补录与分项核对 / Windowing, late readings, reconciliation | 电量差额、覆盖率 / Energy balance and interval coverage |
| #04007 分子镜像 · Molecular mirrors | 两个带元素标签的刚性四面体 / Two labelled rigid tetrahedra | 正旋转配准和同元素置换 / Proper rotations and permitted permutations | 取向、三维距离与全局最小偏差 / Orientation, distances and attainable minimum |

本题与同批样本的独立性核查限于上述可查材料，未对外部全部作品作唯一性声明。 / The comparison is limited to the identified examples.
