// Zeichnet Pferd und Jockey als weiche 3D-Form (Raymarching) und schreibt je Bildpunkt Stoff, Licht und Glanz.
// gcc -O3 -march=native -ffast-math -fopenmp pferd.c -o pferd -lm && ./pferd <bild 0..15> <breite> <hoehe> > bild.roh
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V;
static V v(float x, float y, float z) { V r = {x, y, z}; return r; }
static V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
static V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
static V mul(V a, float s) { return v(a.x * s, a.y * s, a.z * s); }
static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static float len(V a) { return sqrtf(dot(a, a)); }
static V norm(V a) { return mul(a, 1 / len(a)); }
static V mix3(V a, V b, float t) { return add(a, mul(sub(b, a), t)); }
static float cl(float x, float a, float b) { return x < a ? a : x > b ? b : x; }
enum { FELL, HAAR, HUF, SEIDE, WEISS, STIEFEL, HAUT, DECKE, LEDER, AUGE, ZAUM };
typedef struct { V a, b; float ra, rb, k; int m; float sz; } P; // Kegel mit runden Enden, sz staucht in der Tiefe
typedef struct { P p[600]; int n; V mitte; float rad; } G;
static G fest, haar, reiter;
static void kegel(G *g, V a, V b, float ra, float rb, float k, int m) { P *p = &g->p[g->n++]; p->a = a; p->b = b; p->ra = ra; p->rb = rb; p->k = k; p->m = m; p->sz = 1; }
static float dk(const P *p, V q) {
  V pa = sub(q, p->a), ba = sub(p->b, p->a); float h = cl(dot(pa, ba) / (dot(ba, ba) + 1e-9f), 0, 1);
  return len(sub(pa, mul(ba, h))) - (p->ra + (p->rb - p->ra) * h);
}
static float grp(const G *g, V q, int *m, float weit) {
  float d0 = len(sub(q, g->mitte)) - g->rad; if (d0 > weit) return d0 + 0.05f;
  float d = 1e9; int mm = 0; float best = 1e9;
  for (int i = 0; i < g->n; i++) { float e = dk(&g->p[i], q), k = g->p[i].k; if (e < best) { best = e; mm = g->p[i].m; } if (e - k > d) continue; if (e + k < d) { d = e; continue; } float h = cl(0.5f + 0.5f * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h); }
  *m = mm; return d;
}
static float karte(V q, int *m) {
  int a = 0, b = 0, c = 0; float d = grp(&fest, q, &a, 0.15f), e = grp(&haar, q, &b, 0.15f), f = grp(&reiter, q, &c, 0.15f); *m = a;
  if (e < d) { d = e; *m = b; } if (f < d) { d = f; *m = c; } return d;
}
static float rnd(int i) { float s = sinf(i * 127.1f + 311.7f) * 43758.5453f; return s - floorf(s); }
static float hash3(int x, int y, int z) { unsigned h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 65535.f; }
static float rausch(V p) {
  int X = floorf(p.x), Y = floorf(p.y), Z = floorf(p.z); float x = p.x - X, y = p.y - Y, z = p.z - Z; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z); float r = 0;
  for (int i = 0; i < 8; i++) r += hash3(X + (i & 1), Y + (i >> 1 & 1), Z + (i >> 2)) * (i & 1 ? x : 1 - x) * (i & 2 ? y : 1 - y) * (i & 4 ? z : 1 - z);
  return r;
}
static float kurve(const float (*t)[5], int n, float p, int s) { // Schlüsselbilder, weich und ringförmig
  p -= floorf(p); int i = 0; while (i < n - 1 && t[i + 1][0] <= p) i++;
  #define T(j) (t[((j) + n) % n][0] + ((j) < 0 ? -1 : (j) >= n ? 1 : 0))
  #define W(j) t[((j) + n) % n][s]
  float t0 = T(i), t1 = T(i + 1), h = t1 - t0, u = (p - t0) / h, m0 = (W(i + 1) - W(i - 1)) / (t1 - T(i - 1)) * h, m1 = (W(i + 2) - W(i)) / (T(i + 2) - t0) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * W(i) + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * W(i + 1) + (u3 - u2) * m1;
}
static const float VORN[7][5] = {{0, 34, 34, 60}, {.12, 2, 2, 52}, {.25, -34, -40, -30}, {.38, -22, -98, -140}, {.53, 22, -86, -120}, {.7, 56, -18, -50}, {.87, 52, 40, 30}};
static const float HINTEN[7][5] = {{0, 58, -4, 34, 60}, {.12, 34, -34, 6, 50}, {.25, 6, -58, -40, -40}, {.38, 2, -80, -74, -120}, {.55, 34, -66, -34, -90}, {.72, 66, -34, 14, -30}, {.88, 72, -4, 38, 30}};
static V ab(V a, float grad, float l) { float w = grad * 0.0174533f; return v(a.x + sinf(w) * l, a.y - cosf(w) * l, a.z); }
static float KIPP, HOCH, HUB; static V dreh(V q) { V m = v(-0.05, 1.15, 0); float s = sinf(KIPP), c = cosf(KIPP), x = q.x, y = q.y - m.y; return v(x * c - y * s, m.y + HOCH + x * s + y * c, q.z); }
static float tief;
static void huf(V f, float w, float r) { V e = ab(f, w, 0.1), h = ab(e, w, 0.055); kegel(&fest, f, e, r * 0.9f, r * 0.86f, 0.03, FELL); kegel(&fest, e, h, r * 1.02f, r * 1.42f, 0.006, HUF); if (h.y - r < tief) tief = h.y - r; }
static void vorderbein(float p, float z, int steht) {
  float a = 3, b = 0, c = 32; if (!steht) { a = kurve(VORN, 7, p, 1); b = kurve(VORN, 7, p, 2); c = kurve(VORN, 7, p, 3); }
  V s = dreh(v(0.52, 1.18, z * 0.8f)), o = dreh(v(0.40, 0.95, z)); o.x += a * 0.0014f; V k = ab(o, a, 0.40), f = ab(k, b, 0.31);
  kegel(&fest, s, o, 0.17, 0.125, 0.1, FELL); kegel(&fest, o, mix3(o, k, 0.5), 0.112, 0.072, 0.07, FELL); kegel(&fest, mix3(o, k, 0.4), k, 0.074, 0.05, 0.04, FELL); kegel(&fest, k, k, 0.056, 0.056, 0.03, FELL);
  kegel(&fest, k, f, 0.043, 0.036, 0.03, FELL); V hs = add(ab(k, b - 90, 0.022), v(0, 0, 0)), hf = ab(f, b - 90, 0.02); kegel(&fest, hs, hf, 0.024, 0.026, 0.02, FELL); kegel(&fest, f, f, 0.046, 0.046, 0.03, FELL); huf(f, c, 0.04);
}
static void hinterbein(float p, float z, int steht) {
  float a = 24, b = -36, c = 6, d = 34; if (!steht) { a = kurve(HINTEN, 7, p, 1); b = kurve(HINTEN, 7, p, 2); c = kurve(HINTEN, 7, p, 3); d = kurve(HINTEN, 7, p, 4); }
  V h = dreh(v(-0.60, 1.20, z * 0.8f)), k = ab(h, a, 0.38); k.z = z; V s = ab(k, b, 0.44), f = ab(s, c, 0.36);
  kegel(&fest, h, k, 0.215, 0.135, 0.12, FELL); V po = dreh(v(-0.80, 1.12, z * 0.85f)); kegel(&fest, po, mix3(k, s, 0.35), 0.13, 0.085, 0.1, FELL);
  kegel(&fest, k, mix3(k, s, 0.55), 0.125, 0.07, 0.07, FELL); kegel(&fest, mix3(k, s, 0.45), s, 0.07, 0.046, 0.04, FELL); V fe = ab(s, b + 0, -0.0f); fe = add(fe, mul(norm(sub(s, k)), 0.035)); kegel(&fest, s, fe, 0.054, 0.04, 0.03, FELL);
  kegel(&fest, s, f, 0.047, 0.038, 0.03, FELL); kegel(&fest, ab(s, c - 90, 0.024), ab(f, c - 90, 0.02), 0.024, 0.026, 0.02, FELL); kegel(&fest, f, f, 0.047, 0.047, 0.03, FELL); huf(f, d, 0.041);
}
static void straehne(V a, V r, V fall, float l, float ra, int seed, float t) {
  V p = a; float w = rnd(seed) * 6.28f; for (int j = 0; j < 5; j++) { float u = j / 5.f; V d = norm(add(mix3(r, fall, u * u), v(sinf(w + j * 1.3f + t) * 0.16f, cosf(w * 1.7f + j * 1.1f + t) * 0.16f, sinf(w * 2.3f + j) * 0.12f))); V q = add(p, mul(d, l / 5)); kegel(&haar, p, q, ra * (1 - u * 0.6f), ra * (1 - (u + 0.2f) * 0.75f), 0.008, HAAR); p = q; }
}
static void baue(int bild) {
  int steht = bild == 15; float t = bild / 15.f, w = t * 6.28318f; KIPP = steht ? 0 : 0.055f * sinf(w - 0.6f); HOCH = steht ? 0 : 0.0f; tief = 9;
  // Rumpf
  kegel(&fest, dreh(v(-0.52, 1.20, 0)), dreh(v(0.30, 1.16, 0)), 0.25, 0.275, 0.1, FELL); kegel(&fest, dreh(v(0.0, 1.13, 0)), dreh(v(0.36, 1.08, 0)), 0.262, 0.275, 0.14, FELL);
  for (int s = -1; s < 2; s += 2) { kegel(&fest, dreh(v(-0.62, 1.28, 0.1 * s)), dreh(v(-0.74, 1.16, 0.13 * s)), 0.2, 0.17, 0.12, FELL); kegel(&fest, dreh(v(0.44, 1.36, 0.06 * s)), dreh(v(0.60, 1.05, 0.13 * s)), 0.1, 0.155, 0.1, FELL); }
  kegel(&fest, dreh(v(0.24, 1.40, 0)), dreh(v(0.44, 1.44, 0)), 0.07, 0.08, 0.14, FELL);
  if (steht) { vorderbein(0, 0.13, 1); vorderbein(0, -0.13, 1); hinterbein(0, 0.14, 1); hinterbein(0, -0.14, 1); }
  else { hinterbein(t, -0.14, 0); hinterbein(t - 0.09, 0.14, 0); vorderbein(t - 0.36, -0.13, 0); vorderbein(t - 0.47, 0.13, 0); }
  // Hals und Kopf
  float nick = steht ? 0 : sinf(w - 1.2f); V u = dreh(v(0.50, 1.24, 0)), n = steht ? v(1.02, 1.86, 0) : dreh(v(1.16 + 0.03 * nick, 1.70 - 0.05 * nick, 0)); V mi = add(mix3(u, n, 0.5), v(-0.02, 0.05, 0));
  kegel(&fest, u, mi, 0.235, 0.145, 0.12, FELL); kegel(&fest, mi, n, 0.142, 0.1, 0.08, FELL); kegel(&fest, add(u, v(0.06, -0.12, 0)), add(mix3(u, n, 0.8), v(0.06, -0.08, 0)), 0.16, 0.075, 0.1, FELL);
  float kw = steht ? 0.95f : 0.72f + 0.05f * nick; V kr = v(cosf(kw), -sinf(kw), 0), un = v(-sinf(kw), -cosf(kw), 0);
  #define K(l, h, z) add(add(add(n, mul(kr, l)), mul(un, h)), v(0, 0, z))
  kegel(&fest, K(0.02, 0.02, 0), K(0.26, 0.03, 0), 0.098, 0.08, 0.06, FELL); kegel(&fest, K(0.1, 0.1, 0.045), K(0.17, 0.09, 0.045), 0.088, 0.07, 0.05, FELL); kegel(&fest, K(0.1, 0.1, -0.045), K(0.17, 0.09, -0.045), 0.088, 0.07, 0.05, FELL);
  kegel(&fest, K(0.2, 0.03, 0), K(0.5, 0.05, 0), 0.078, 0.056, 0.06, FELL); kegel(&fest, K(0.5, 0.045, 0), K(0.555, 0.06, 0), 0.066, 0.056, 0.04, FELL); kegel(&fest, K(0.4, 0.11, 0), K(0.52, 0.115, 0), 0.03, 0.034, 0.03, FELL);
  for (int s = -1; s < 2; s += 2) { kegel(&fest, K(0.17, -0.02, 0.074 * s), K(0.18, -0.02, 0.074 * s), 0.024, 0.024, 0.02, FELL); kegel(&fest, K(0.178, -0.012, 0.086 * s), K(0.18, -0.012, 0.086 * s), 0.0185, 0.0185, 0.001, AUGE); kegel(&fest, K(0.555, 0.03, 0.045 * s), K(0.57, 0.045, 0.045 * s), 0.012, 0.012, 0.004, HUF);
    V o = K(-0.02, -0.07, 0.05 * s), oe = add(o, steht ? v(0.03, 0.17, 0.02 * s) : v(-0.10, 0.12, 0.02 * s)); kegel(&fest, o, mix3(o, oe, 0.45), 0.024, 0.032, 0.02, FELL); kegel(&fest, mix3(o, oe, 0.45), oe, 0.032, 0.006, 0.015, FELL); }
  // Zaumzeug und Zügel
  for (int j = 0; j < 12; j++) { float a = j * 0.5236f, b = a + 0.5236f; kegel(&reiter, K(0.4, 0.055 + cosf(a) * 0.082, sinf(a) * 0.07), K(0.4, 0.055 + cosf(b) * 0.082, sinf(b) * 0.07), 0.009, 0.009, 0.002, ZAUM); }
  for (int s = -1; s < 2; s += 2) { kegel(&reiter, K(0.4, 0.07, 0.072 * s), K(0.12, 0.02, 0.118 * s), 0.008, 0.008, 0.002, ZAUM); kegel(&reiter, K(0.12, 0.02, 0.118 * s), K(-0.02, -0.07, 0.08 * s), 0.008, 0.008, 0.002, ZAUM); }
  V hand = dreh(v(0.62, 1.62, 0)); if (steht) hand = v(0.52, 1.66, 0); hand.x += 0.02f * nick; for (int s = -1; s < 2; s += 2) { V m = K(0.44, 0.1, 0.06 * s); kegel(&reiter, m, add(hand, v(0, 0, 0.09 * s)), 0.007, 0.007, 0.001, ZAUM); }
  // Mähne und Schweif
  V kamm[2] = {add(dreh(v(0.44, 1.46, 0)), v(0, 0, 0)), add(n, v(-0.05, 0.085, 0))};
  for (int j = 0; j < 56; j++) { float q = j / 55.f; V p = add(mix3(kamm[0], kamm[1], q), v(-0.035f * sinf(q * 3.14f), 0.055f * sinf(q * 3.14f), (rnd(j) - 0.3f) * 0.06f)); V r = steht ? v(-0.35, 0.25, 0.75) : v(-0.9, 0.42, 0.25), f = steht ? v(-0.12, -1, 0.12) : v(-1, -0.05 - 0.25f * rnd(j + 9), 0.1); straehne(p, r, f, 0.2 + 0.1 * rnd(j + 50), 0.0145, j, w); }
  for (int j = 0; j < 6; j++) straehne(add(n, v(0.0, 0.09, (j - 2.5f) * 0.012f)), steht ? v(0.6, 0.1, 0) : v(-0.5, 0.7, 0), steht ? v(0.4, -1, 0) : v(-1, 0, 0), 0.15, 0.014, j + 300, w);
  V sw = dreh(v(-0.90, 1.32, 0)); for (int j = 0; j < 50; j++) { V r = steht ? v(-0.75, -0.2, 0) : v(-1, 0.42, 0), f = steht ? v(-0.02, -1, 0) : v(-1, -0.42 + 0.2f * sinf(w) - 0.25f * rnd(j + 7), 0); straehne(add(sw, v(0, (rnd(j) - 0.5f) * 0.05f, (rnd(j + 20) - 0.5f) * 0.06f)), r, f, (steht ? 0.78 : 0.86) * (0.75f + 0.3f * rnd(j + 30)), 0.019, j + 100, w); }
  // Sattel, Decke, Jockey
  kegel(&reiter, dreh(v(-0.04, 1.47, 0)), dreh(v(0.24, 1.48, 0)), 0.075, 0.06, 0.03, LEDER);
  float wi = steht ? 0 : 0.03f * sinf(w + 0.8f); V be = dreh(steht ? v(0.02, 1.58, 0) : v(-0.04, 1.72, 0)); be.y += wi; V ru = add(be, steht ? v(0.13, 0.34, 0) : v(0.42, 0.13, 0)); V hk = add(ru, steht ? v(0.05, 0.19, 0) : v(0.17, 0.11, 0));
  kegel(&reiter, be, be, 0.118, 0.118, 0.03, WEISS);
  for (int s = -1; s < 2; s += 2) { V kn = dreh(steht ? v(0.28, 1.36, 0.27 * s) : v(0.30, 1.52, 0.24 * s)), fu = dreh(steht ? v(0.16, 0.99, 0.33 * s) : v(0.02, 1.27, 0.31 * s)); kegel(&reiter, add(be, v(0, -0.01, 0.07 * s)), kn, 0.094, 0.066, 0.04, WEISS); kegel(&reiter, kn, mix3(kn, fu, 0.25), 0.064, 0.062, 0.02, WEISS); kegel(&reiter, mix3(kn, fu, 0.25), fu, 0.063, 0.04, 0.006, STIEFEL); kegel(&reiter, fu, add(fu, v(0.13, -0.02, 0)), 0.04, 0.032, 0.02, STIEFEL); kegel(&reiter, add(fu, v(0.06, -0.035, 0)), dreh(v(0.12, 1.44, 0.2 * s)), 0.007, 0.007, 0.001, ZAUM);
    V sch = add(ru, v(0.02, 0, 0.13 * s)), ha = add(hand, v(0, 0, 0.09 * s)), el = add(mix3(sch, ha, 0.5), steht ? v(-0.08, -0.08, 0.04 * s) : v(-0.07, -0.09, 0.05 * s)); kegel(&reiter, sch, el, 0.066, 0.052, 0.04, SEIDE); kegel(&reiter, el, mix3(el, ha, 0.88), 0.052, 0.034, 0.03, SEIDE); kegel(&reiter, ha, ha, 0.036, 0.036, 0.004, STIEFEL); }
  kegel(&reiter, add(be, v(0.03, 0.04, 0)), mix3(be, ru, 0.55), 0.108, 0.128, 0.04, SEIDE); kegel(&reiter, mix3(be, ru, 0.55), ru, 0.128, 0.116, 0.05, SEIDE); kegel(&reiter, add(ru, v(0, 0, -0.09)), add(ru, v(0, 0, 0.09)), 0.08, 0.08, 0.05, SEIDE);
  kegel(&reiter, ru, hk, 0.052, 0.05, 0.02, HAUT); kegel(&reiter, add(hk, v(0.035, -0.02, 0)), add(hk, v(0.05, -0.055, 0)), 0.068, 0.05, 0.01, HAUT); kegel(&reiter, add(hk, v(0, 0.035, 0)), add(hk, v(-0.015, 0.03, 0)), 0.1, 0.098, 0.004, SEIDE); kegel(&reiter, add(hk, v(0.066, 0.022, -0.045)), add(hk, v(0.066, 0.022, 0.045)), 0.037, 0.037, 0.006, STIEFEL);
  // Füße auf den Boden: nur das tiefste Bein berührt ihn, in der Schwebephase fliegt das Pferd.
  float hub = -tief; if (!steht && hub < 0) hub = hub * 0.55f; HUB = hub; G *g[3] = {&fest, &haar, &reiter};
  for (int i = 0; i < 3; i++) { V lo = v(9, 9, 9), hi = v(-9, -9, -9); for (int j = 0; j < g[i]->n; j++) { P *p = &g[i]->p[j]; p->a.y += hub; p->b.y += hub; V e[2] = {p->a, p->b}; for (int q = 0; q < 2; q++) { lo = v(fminf(lo.x, e[q].x), fminf(lo.y, e[q].y), fminf(lo.z, e[q].z)); hi = v(fmaxf(hi.x, e[q].x), fmaxf(hi.y, e[q].y), fmaxf(hi.z, e[q].z)); } } g[i]->mitte = mul(add(lo, hi), 0.5); g[i]->rad = len(sub(hi, lo)) * 0.5f + 0.3f; }
  fprintf(stderr, "bild %d tief %.3f teile %d %d %d\n", bild, tief, fest.n, haar.n, reiter.n);
}
static V normale(V q) { int m; float e = 0.0025f, a = karte(add(q, v(e, -e, -e)), &m), b = karte(add(q, v(-e, -e, e)), &m), c = karte(add(q, v(-e, e, -e)), &m), d = karte(add(q, v(e, e, e)), &m); return norm(v(a - b - c + d, -a - b + c + d, -a + b - c + d)); }
static float schatten(V o, V r) { float s = 1, t = 0.03f; int m; for (int i = 0; i < 28 && t < 1.6f; i++) { float d = karte(add(o, mul(r, t)), &m); if (d < 0.0015f) return 0; s = fminf(s, 9 * d / t); t += cl(d, 0.02f, 0.2f); } return s; }
int main(int argc, char **argv) {
  int bild = atoi(argv[1]), B = atoi(argv[2]), H = atoi(argv[3]); baue(bild); float *aus = calloc(B * H * 6, 4); // Stoff, Streulicht, Glanz, Kante, x, y
  V blick = norm(v(-0.20, -0.17, -1)), rechts = norm(v(1, 0, -0.20)), hoch = v(rechts.y * blick.z - rechts.z * blick.y, rechts.z * blick.x - rechts.x * blick.z, rechts.x * blick.y - rechts.y * blick.x); if (hoch.y < 0) hoch = mul(hoch, -1);
  V sonne = norm(v(0.42, 0.85, 0.62)), kante = norm(v(-0.6, 0.55, -0.75));
  #pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < H; y++) for (int x = 0; x < B; x++) {
    float X = ((x + 0.5f) / B - 0.5f) * 3.9f + 0.08f, Y = 1.05f - ((y + 0.5f) / H - 0.5f) * 3.9f * H / B; V o = add(add(add(v(0, 0, 0), mul(rechts, X)), mul(hoch, Y - 0.0f)), mul(blick, -3)), q; float t = 1.5f, d = 1; int m = 0;
    for (int i = 0; i < 90 && t < 5; i++) { q = add(o, mul(blick, t)); d = karte(q, &m); if (d < 0.0012f) break; t += d * 0.92f; } if (d > 0.004f) continue;
    if (m == FELL) { // Satteldecke liegt auf dem Rumpf, mit heller Borte
      float c = cosf(-KIPP), s = sinf(-KIPP), a = q.x + 0.05f, b = q.y - HUB - 1.15f, u = a * c - b * s - 0.05f, w = 1.15f + a * s + b * c, r = fmaxf(fabsf(u - 0.1f) - 0.29f, fmaxf(1.07f - w, w - 1.7f)); if (r < 0) m = r > -0.022f ? WEISS : DECKE;
    }
    V n = normale(q); V rq = m == HAAR ? v(q.x * 9, q.y * 60, q.z * 60) : v(q.x * 7, q.y * 7, q.z * 7); float r1 = rausch(rq), r2 = rausch(mul(rq, m == HAAR ? 2.2f : 3.1f));
    if (m == SEIDE) n = norm(add(n, v((rausch(v(q.x * 26, q.y * 13, q.z * 13)) - 0.5f) * 0.7f, (rausch(v(q.x * 26 + 9, q.y * 13, q.z * 13)) - 0.5f) * 0.6f, 0))); else if (m == FELL) n = norm(add(n, v((r1 - 0.5f) * 0.2f, (r2 - 0.5f) * 0.16f, 0)));
    float nl = dot(n, sonne), dif = fmaxf(0, nl); if (dif > 0) dif *= schatten(add(q, mul(n, 0.008f)), sonne); float ao = 0, g = 1; for (int i = 1; i < 6; i++) { int mm; float h = 0.035f * i; ao += g * (h - karte(add(q, mul(n, h)), &mm)); g *= 0.72f; } ao = cl(1 - 2.4f * ao, 0.08f, 1);
    float him = 0.5f + 0.5f * n.y, bo = 0.5f - 0.5f * n.y; V hv = norm(sub(sonne, blick)); float gl = powf(fmaxf(0, dot(n, hv)), m == FELL ? 26 : m == HAAR ? 16 : 40) * (dif > 0 ? cl(dif * 3, 0, 1) : 0), fr = powf(1 - fmaxf(0, -dot(n, blick)), 3), ka = powf(fmaxf(0, dot(n, kante)), 2) * ao;
    float *a = aus + (y * B + x) * 6; a[0] = m + 1; a[1] = 1.12f * dif + ao * (0.34f * him + 0.17f * bo) ; a[1] *= 0.86f + 0.28f * (m == HAAR ? r1 * r2 * 2.4f : r1); a[2] = gl * (0.6f + 0.8f * r2) + 0.25f * fr * ao * him; a[3] = ka; a[4] = q.x; a[5] = q.y;
  }
  fwrite(aus, 4, B * H * 6, stdout); return 0;
}
