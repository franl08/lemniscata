/** Fórmulas usadas nos testes; as três primeiras são as dos critérios de aceitação. */
const r = String.raw;
export const FORMULAS = {
  resolvente: r`x=\frac{-b\pm\sqrt{b^2-4ac}}{2a}`,
  matriz3x3: r`A=\begin{pmatrix}1&2&3\\4&5&6\\7&8&9\end{pmatrix}`,
  integralDefinido: r`\int_{0}^{1}x^2\,\differentialD x=\frac{1}{3}`,
  somatorio: r`\sum_{n=1}^{\infty}\frac{1}{n^2}=\frac{\pi^2}{6}`,
  integralDuplo: r`\int_0^1\int_0^x xy\,dy\,dx`,
  integralSemDiferencial: r`\oint_C F+1=0`,
  limite: r`\lim_{x\to0}\frac{\sin x}{x}=1`,
  funcoes: r`\sin^2\theta+\cos^2\theta=1,\ \log_2 8=\ln(e^3)`,
  parenteses: r`\left(1+\frac{1}{n}\right)^n+\left|x\right|+\left\lfloor x\right\rfloor+x\in[0,1)`,
  casos: r`|x|=\begin{cases}x&\text{se } x\ge0\\-x&\text{se } x<0\end{cases}`,
  alinhado: r`\begin{aligned}a&=b+c\\d&=e\end{aligned}`,
  determinante: r`\det\begin{vmatrix}a&b\\c&d\end{vmatrix}=ad-bc`,
  binomio: r`(a+b)^n=\sum_{k=0}^{n}\binom{n}{k}a^{n-k}b^{k}`,
  raizes: r`\sqrt[3]{x}+\sqrt{\sqrt{y}}`,
  acentos: r`\vec{v}+\hat{x}+\bar{y}+\overline{AB}+\underline{x}+\dot{q}+\ddot{q}+\tilde{a}+f'(x)`,
  chavetas: r`\underbrace{a+b}_{n}+\overbrace{c+d}^{m}+A\xrightarrow{f}B+C\xleftarrow[g]{h}D`,
  indices: r`x_i^2+{}_{6}^{14}C+\prod_{i=1}^{n}i=n!`,
  letras: r`\mathbb{R}\;\mathbf{v}\;\mathcal{F}\;\mathrm{kg}\;\Gamma\alpha\;\text{área}\;50\%\;a<b\;\&\;c`,
  caixas: r`\boxed{E=mc^2}+\cancel{x}+\phantom{x}+\left(a\middle|b\right)`,
};
