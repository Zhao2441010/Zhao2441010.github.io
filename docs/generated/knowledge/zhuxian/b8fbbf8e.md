---
title: "Markdown用法"
permalink: "/article/b8fbbf8e/"
layout: "KnowledgeLayout"
domain: "zhuxian"
articleId: "b8fbbf8e"
created: "2026-07-03T12:12:30.252Z"
updated: "2026-12-21T14:21:29.536Z"
---
******加粗**

```cpp
```cpp 代码
```


---
\--- 分割线

特殊标识
> \>
-   -空格
- [ ] -空格[] +描述


## ##标题

$ 之间数学符号
x^a   $x^a$
x_2   $x_2$
c^n_m $c^n_m$

表格| 内容 |+最后一行 |---|

| 姓名  | 班级  | 学号  |
| --- | --- | --- |

$$
| \text{姓名}  | \text{班级}  | \text{学号}  |
\\
| --- | --- | --- |
$$


矩阵标识$ \begin{bmatrix}
$$ \begin {bmatrix}
1 & 2 & 3\\
4 & 5 & 6
\end{bmatrix} $$
分式$ \frac {}{}
 $\frac{}{}  $\frac{4}{5}$

求和 `$\sum_{i=}^{} 公式`
$\sum_{i=1}^{5} 2*i$

累乘`$\prod_^ 公式`
$\prod_{i=1}^{5}\frac{n-i+1}{i}$


对齐操作
\begin{align*}
part1&+part2   &  part3&*part4 \\
2x&3y&-1  & 4x
\end{align*}
$$
\begin{align*}
part1&+part2   &   part3&*part4 \\
2x&-3y-1  & 4x
\end{align*}
$$
