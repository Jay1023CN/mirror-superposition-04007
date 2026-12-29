# 旋转、配对和误差下限 · Rotation, correspondence and attainable error

## 能否完全叠合 · Existence of a fit

把四个末端依次写成列向量 v₁, …, v₄，对应 br、cl、f、h。令 P 以它们为列。由输入直接相乘得到 PPᵀ = (4/3)I，每点范数 1，点间内积 −1/3。B 的初始构造用 M = diag(−1,1,1)。后续姿态 U、V 都属于 SO(3)。因此 A 的世界坐标是 UP，B 的是 VMP。M 不计入 B 的姿态矩阵。

Let P have the four terminal vectors as columns in br, cl, f, h order. The inputs give PPᵀ = (4/3)I, unit radii and pairwise dot products −1/3. Initial reflection uses M = diag(−1,1,1). Subsequent poses U and V belong to SO(3). The world point sets are UP and VMP. M is excluded from B's reported pose matrix.

按原始顺序，T = det[v₁−v₄, v₂−v₄, v₃−v₄]。代入输入得 16/(3√3)。A 的 T 为正，B 为负。正旋转保持这个行列式的符号。四个末端都不同时只有一种合法配对。若四对全合，这两个行列式必相等，矛盾。这个论证排除了所有姿态，远强于试几次猜结论。

In fixed order the triple product T is the determinant of the first three tips relative to the fourth. Substitution gives 16/(3√3) for A and its negative for B. A proper rotation preserves each sign. With distinct elements only one correspondence is permitted. Equality of all four pairs would force equal determinants, which rules out every rotation. The signs refer to the chosen order and do not assign chemical R/S descriptors.

## 为什么两点对准仍留误差 · Fixing two bonds

从初态开始，取轴 n=(0,1,1)/√2。半周旋转 2nnᵀ−I 把 (x,y,z) 送到 (−x,z,y)。它的行列式是 +1。用在镜件上，合成后只交换输入的 y、z。Br、Cl 原位，另外两点互换。任意两个不同末端的距离为 √(2−2×(−1/3)) = √(8/3)。当两个末端同为 H，换配对即可使四对全部重合。只改显示编号不改变选择集合。

Starting at the initial pose, a half-turn about n=(0,1,1)/√2 has matrix 2nnᵀ−I. Its determinant is +1 and it maps (x,y,z) to (−x,z,y). Acting after reflection, this exchanges y and z on the original input. Br and Cl coincide while the two other tips trade places. Their separation is √(8/3). When both are H the exchanged correspondence supplies a constructive perfect fit. Renumbering cannot change the legal set.

两根不同的四面体键不共线。先将第一根对齐，再将第二根投影到垂直于第一根的平面。用该平面的正弦和余弦求有符号的剩余转角。两组同长度、同夹角的非共线向量定出唯一正旋转。只改变相机时不重复配准。

Any two different tetrahedral bonds are non-collinear. Align the first. Project both second vectors onto its normal plane. Their signed sine and cosine determine the remaining twist. Two ordered non-collinear vectors with the same Gram matrix determine a unique proper rotation. The camera never re-fits them.

## 定量下限 · Quantitative lower bound

记 aᵢ 为 A 的四个末端，bᵢ 为按某个合法对应关系排好的 B。由正四面体的对称性存在正交矩阵 Q 使 bᵢ=Qaᵢ。独立脚本直接从当前坐标重建 Q=(3/4) Σ bᵢaᵢᵀ，并检验每个点。  
For a legal ordering of B, let bᵢ = Qaᵢ. The ideal tetrahedron ensures an orthogonal Q. The checker reconstructs Q=(3/4) Σ bᵢaᵢᵀ directly from the clouds and checks every image.

```text
RMSD² = (1/4) Σ ‖aᵢ−bᵢ‖²
      = 2 − (1/2) Σ aᵢᵀ Q aᵢ
      = 2 − (1/2) tr(Q · (4/3)I)
      = 2 − (2/3) tr(Q)
```

若 det Q=−1，三维正交矩阵必有一个特征值为 −1，另外两个的和至多为 2。因此 tr(Q) ≤ 1。初态的平面反射达到此界。固定一根对应键后 Q 有一个 +1 特征值，其余两个为 +1 和 −1，因此绕这根键转动时总 RMSD 保持 √(4/3)。若允许同元素交换，第二种配对变号，det Q=+1。此时可通过继续正旋转令 Q=I，达到 0。当前选择使误差最小的配对与全局最优姿态中的配对可以不同。

For det Q=−1, a three-dimensional orthogonal matrix has an eigenvalue −1 and the remaining two sum to at most 2. Thus tr(Q) ≤ 1. A plane reflection attains equality. Fix one corresponding bond and Q gains an eigenvalue +1, with the other two +1 and −1. Twisting about that bond leaves RMSD at √(4/3). An allowed H exchange changes parity, permitting det Q=+1. A subsequent proper rotation can then make Q=I. The best pairing at a given pose can differ from the pairing at a global minimum.

这条闭式公式仅适用于本题的单位正四面体、等权四个末端和公共原点。一般分子须按实际坐标与权重重新求解。一般的保向最小二乘问题可参考 [Lawrence、Bernal 与 Witzgall 的 NIST 论文](https://www.nist.gov/publications/purely-algebraic-justification-kabsch-umeyama-algorithm)。本题没有调用通用 SVD 求解器。  
The closed form uses equal weights, a shared origin and a regular unit tetrahedron. Other geometries need their own fit. [The NIST paper by Lawrence, Bernal and Witzgall](https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=927254) provides background on proper least-squares alignment. This exercise uses a direct derivation.

## 视角反例 · Projection trap

记 Δ 为配对点的世界坐标差。端视选观察方向平行 Δ。与端视成 θ 的相机下，投影差为 ‖Δ‖ |sin θ|，纵深差为 ‖Δ‖ |cos θ|。两者的平方和在任何视角都等于三维距离的平方。  
With the initial sightline parallel to a residual Δ, a camera turn by θ gives screen length ‖Δ‖ |sin θ| and absolute depth ‖Δ‖ |cos θ|. The sum of their squares equals the squared spatial distance at every angle.
