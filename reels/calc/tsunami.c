/* Linear shallow-water waves on the turning grid of the globe, for the reel "orphan": the Cascadia earthquake of 26 January 1700 and the wave that reached Japan about ten hours later.
 * gcc -O3 -march=native -ffast-math -fopenmp calc/tsunami.c -o tsunami -lm; tsunami <world.h16> <out dir> <cells per side, 1 or 2> <plan.txt>
 * World heights: 8192 x 4096 half floats, metres, from 180 W / 90 N (calc/relief_tex.py, ETOPO 2022). Cut 118 E - 246 E, 15 S - 62 N, cells of 2.6'.
 * plan.txt: "part <name> <lon0> <lon1> <lat0> <lat1> <block>" (longitudes 118 - 246, block x block cells become one pixel), then "at <name> <number> <seconds>" for every picture that the film needs,
 * so nothing is blended between two moments. Writes <name>_00000.h16 (half floats, m), max.f32 (highest water, m), arr.f32 (first arrival, h), meta.json, gauges.csv */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <stdint.h>
#include <string.h>
static float half(uint16_t h) { int s = h >> 15, e = h >> 10 & 31, m = h & 1023; float v = e ? ldexpf(1 + m / 1024.f, e - 15) : ldexpf(m / 1024.f, -14); return s ? -v : v; }
static uint16_t tohalf(float f) { uint32_t x; memcpy(&x, &f, 4); uint32_t s = x >> 16 & 0x8000; int e = (int)(x >> 23 & 255) - 112; uint32_t m = x & 0x7fffff; if (e <= 0) { if (e < -10) return s; m |= 0x800000; int k = 14 - e; return s | ((m + (1u << (k - 1))) >> k); } if (e > 30) return s | 0x7bff; uint32_t h = s | e << 10 | m >> 13; return h + (m >> 12 & 1); }
typedef struct { char n[32]; int x, y, w, h, b; } Part; typedef struct { int p, i; double t; } At; static int byT(const void *a, const void *b) { double d = ((At *)a)->t - ((At *)b)->t; return d < 0 ? -1 : d > 0; }
#define R 6371000.0
#define G 9.81f
int main(int c, char **v) {
  const int W = 8192, H = 4096, f = atoi(v[3]); const double L0 = 118, L1 = 246, B0 = -15, B1 = 62, cell = 360.0 / W * f; int nx = (int)((L1 - L0) / cell), ny = (int)((B1 - B0) / cell); int x0 = (int)((L0 + 180) / 360 * W), y0 = (int)((90 - B1) / 180 * H);
  uint16_t *w = malloc((size_t)W * H * 2); FILE *F = fopen(v[1], "rb"); if (!F || fread(w, 2, (size_t)W * H, F) != (size_t)W * H) return 1; fclose(F); char p[600];
  size_t N = (size_t)nx * ny; float *d = calloc(N, 4), *e = calloc(N, 4), *u = calloc(N, 4), *q = calloc(N, 4), *mx = calloc(N, 4), *ar = calloc(N, 4), *sp = calloc(N, 4); float *cu = malloc(ny * 4), *cv = malloc(ny * 4), *cs = malloc(ny * 4), *ce = malloc(ny * 4);
  for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) { double s = 0; int n = 0; for (int b = 0; b < f; b++) for (int a = 0; a < f; a++) { float z = half(w[(size_t)(y0 + j * f + b) * W + (x0 + i * f + a) % W]); if (z < 0) { s -= z; n++; } } d[(size_t)j * nx + i] = n * 2 >= f * f ? fmaxf(12, s / n) : 0; int k = nx - 1 - i < i ? nx - 1 - i : i, l = ny - 1 - j; if (j < l) l = j; if (l < k) k = l; sp[(size_t)j * nx + i] = k < 40 ? 1 - .06f * (40 - k) / 40 : 1; }
  // the sea floor jumps: a strip 1,100 km long, up to 4.5 m up near the trench, down 1.5 m under the coast
  static const double T[][2] = {{40.2, -124.95}, {41.5, -125.15}, {43, -125.35}, {44.5, -125.45}, {46, -125.75}, {47.2, -126.25}, {48.3, -127.15}, {49.2, -128.1}, {50.0, -129.0}}; const int NT = 9; double up = 0;
  for (int j = 0; j < ny; j++) { double la = B1 - (j + .5) * cell; if (la < 39.6 || la > 50.6) continue; double lc = la < 40.2 ? 40.2 : la > 50 ? 50 : la, lt = 0, sl = 0; for (int k = 0; k < NT - 1; k++) if (lc >= T[k][0] && lc <= T[k + 1][0]) { double g = (lc - T[k][0]) / (T[k + 1][0] - T[k][0]); lt = T[k][1] + g * (T[k + 1][1] - T[k][1]); sl = (T[k + 1][1] - T[k][1]) * cos(la * M_PI / 180) / (T[k + 1][0] - T[k][0]); }
    double en = 1; if (la < 40.6) en = fmax(0, (la - 39.6)); if (la > 49.4) en = fmax(0, (50.6 - la) / 1.2); en = en * en * (3 - 2 * en);
    for (int i = 0; i < nx; i++) { size_t k = (size_t)j * nx + i; if (!d[k]) continue; double lo = L0 + (i + .5) * cell - 360, x = (lo - lt) * 111.19 * cos(la * M_PI / 180) / sqrt(1 + sl * sl); if (x < -18 || x > 230) continue; double z = x < 0 ? 4.5 * exp(-x * x / 60) : x < 30 ? 4.5 : x < 95 ? 4.5 * .5 * (1 + cos(M_PI * (x - 30) / 65)) - 1.5 * (x - 30) / 65 * (x > 60 ? (x - 60) / 35 : 0) : -1.5 * exp(-(x - 95) * (x - 95) / 3500); e[k] = z * en; if (e[k] > up) up = e[k]; } }
  float dt = 4.5f * f; { double mn = 1e9; for (int j = 0; j < ny; j++) { double la = B1 - (j + .5) * cell, dx = cell * M_PI / 180 * R * cos(la * M_PI / 180), dy = cell * M_PI / 180 * R; for (int i = 0; i < nx; i++) { double cc = sqrt(G * d[(size_t)j * nx + i]); if (cc > 0) { double k = 1 / (cc * sqrt(1 / dx / dx + 1 / dy / dy)); if (k < mn) mn = k; } } } if (dt > .75 * mn) dt = .75 * mn; else dt = .75 * mn; printf("grid %d x %d, limit of the step %.1f s, used %.1f s, highest rise of the floor %.1f m\n", nx, ny, mn, dt, up); fflush(stdout); }
  Part P[8]; int np = 0, na = 0, ca = 1024; At *A = malloc(ca * sizeof(At)); { FILE *I = fopen(v[4], "r"); char k[16], n[32]; while (fscanf(I, "%15s %31s", k, n) == 2) { if (!strcmp(k, "part")) { double a, b, c0, c1; int bl; if (fscanf(I, "%lf %lf %lf %lf %d", &a, &b, &c0, &c1, &bl) != 5) return 2; Part *q = &P[np++]; strcpy(q->n, n); q->b = bl; q->x = (int)((a - L0) / cell); q->y = (int)((B1 - c1) / cell); if (q->x < 0) q->x = 0; if (q->y < 0) q->y = 0; q->w = (int)((b - a) / cell) / bl; q->h = (int)((c1 - c0) / cell) / bl; while (q->x + q->w * bl > nx) q->w--; while (q->y + q->h * bl > ny) q->h--; } else { int i; double t; if (fscanf(I, "%d %lf", &i, &t) != 2) return 3; if (na == ca) A = realloc(A, (ca *= 2) * sizeof(At)); int w = 0; while (strcmp(P[w].n, n)) w++; A[na++] = (At){w, i, t}; } } fclose(I); } qsort(A, na, sizeof(At), byT); double T_END = na ? A[na - 1].t + dt : 12.5 * 3600; if (c > 5) T_END = atof(v[5]) * 3600; int steps = (int)(T_END / dt + 1), ia = 0;
  for (int j = 0; j < ny; j++) { double la = B1 - (j + .5) * cell, dx = cell * M_PI / 180 * R * cos(la * M_PI / 180), dy = cell * M_PI / 180 * R; cu[j] = dt * G / dx; cv[j] = dt * G / dy; ce[j] = dt / dx; cs[j] = cos((la - cell / 2) * M_PI / 180); }
  float *du = calloc(N, 4), *dq = calloc(N, 4), *wet = calloc(N, 4); for (int j = 0; j < ny; j++) for (int i = 0; i < nx; i++) { size_t k = (size_t)j * nx + i; if (d[k] && i < nx - 1 && d[k + 1]) du[k] = cu[j] * .5f * (d[k] + d[k + 1]); if (d[k] && j < ny - 1 && d[k + nx]) dq[k] = cv[j] * .5f * (d[k] + d[k + nx]); wet[k] = d[k] ? sp[k] : 0; }
  float *old = calloc(N, 4); uint16_t *o = malloc(N * 2);
  static const struct { const char *n; double la, lo; } GA[] = {{"Kuwagasaki", 39.65, 142.35}, {"Otsuchi", 39.35, 142.35}, {"Nakaminato", 36.33, 141.1}, {"Miho", 34.9, 138.75}, {"Tanabe", 33.6, 135.2}, {"Hilo", 19.95, 205.2}, {"Copalis", 47.1, 235.0}, {"Seaside", 46.0, 235.3}, {"Midway", 28.0, 182.8}}; const int NG = 9; int gi[9]; for (int g = 0; g < NG; g++) { int bi = -1, a = (int)((GA[g].lo - L0) / cell), b = (int)((B1 - GA[g].la) / cell); double bd = 1e9; for (int y = -8; y <= 8; y++) for (int x = -8; x <= 8; x++) { int i = a + x, j = b + y; if (i < 0 || j < 0 || i >= nx || j >= ny || !d[(size_t)j * nx + i]) continue; double r = x * x + y * y; if (r < bd) { bd = r; bi = j * nx + i; } } gi[g] = bi; } snprintf(p, 600, "%s/gauges.csv", v[2]); FILE *C = fopen(p, "w"); fprintf(C, "h"); for (int g = 0; g < NG; g++) fprintf(C, ",%s", GA[g].n); fprintf(C, "\n");
  for (int s = 0; s <= steps; s++) {
    while (ia < na && A[ia].t <= s * dt + 1e-6) { Part *q = &P[A[ia].p]; float g = s ? (float)((A[ia].t - (s - 1) * dt) / dt) : 1;   // straight line between two steps of a few seconds
#pragma omp parallel for schedule(static)
      for (int j = 0; j < q->h; j++) for (int i = 0; i < q->w; i++) { float a = 0; int n = 0; for (int y = 0; y < q->b; y++) for (int x = 0; x < q->b; x++) { size_t k = (size_t)(q->y + j * q->b + y) * nx + q->x + i * q->b + x; if (d[k]) { a += old[k] + (e[k] - old[k]) * g; n++; } } o[(size_t)j * q->w + i] = tohalf(n ? a / n : 0); }
      snprintf(p, 600, "%s/%s_%05d.h16", v[2], q->n, A[ia].i); FILE *O = fopen(p, "wb"); fwrite(o, 2, (size_t)q->w * q->h, O); fclose(O); ia++; }
    if (ia < na && A[ia].t <= (s + 1) * dt + 1e-6) memcpy(old, e, N * 4);
    if (s % 7 == 0) { fprintf(C, "%.4f", s * dt / 3600); for (int g = 0; g < NG; g++) fprintf(C, ",%.4f", e[gi[g]]); fprintf(C, "\n"); }
#pragma omp parallel
    {
#pragma omp for schedule(static)
      for (int j = 0; j < ny; j++) { float *U = u + (size_t)j * nx, *Q = q + (size_t)j * nx, *E = e + (size_t)j * nx, *A = du + (size_t)j * nx, *B = dq + (size_t)j * nx;
#pragma omp simd
        for (int i = 0; i < nx - 1; i++) U[i] -= A[i] * (E[i + 1] - E[i]);
        if (j < ny - 1)
#pragma omp simd
          for (int i = 0; i < nx; i++) Q[i] -= B[i] * (E[i + nx] - E[i]); }
#pragma omp for schedule(static)
      for (int j = 1; j < ny - 1; j++) { size_t r = (size_t)j * nx; float ca = cosf((B1 - (j + .5) * cell) * M_PI / 180), kn = dt / (float)(cell * M_PI / 180 * R) / ca; float *U = u + r, *Q = q + r, *E = e + r, *Wt = wet + r, *X = mx + r, *Ar = ar + r, k1 = ce[j], a1 = kn * cs[j], a0 = kn * cs[j - 1], th = s * dt / 3600;
#pragma omp simd
        for (int i = 1; i < nx - 1; i++) { float z = (E[i] - k1 * (U[i] - U[i - 1]) - (a1 * Q[i] - a0 * Q[i - nx])) * Wt[i], m = fabsf(z); E[i] = z; X[i] = m > X[i] ? m : X[i]; Ar[i] = (Ar[i] == 0 && m > .01f) ? th : Ar[i]; } }
    }
  }
  fclose(C); snprintf(p, 600, "%s/max.f32", v[2]); F = fopen(p, "wb"); fwrite(mx, 4, N, F); fclose(F); snprintf(p, 600, "%s/arr.f32", v[2]); F = fopen(p, "wb"); fwrite(ar, 4, N, F); fclose(F); snprintf(p, 600, "%s/dep.f32", v[2]); F = fopen(p, "wb"); fwrite(d, 4, N, F); fclose(F);
  snprintf(p, 600, "%s/meta.json", v[2]); F = fopen(p, "w"); fprintf(F, "{\"nx\": %d, \"ny\": %d, \"lon0\": %.6f, \"lat1\": %.6f, \"cell\": %.8f, \"parts\": {", nx, ny, x0 / (double)W * 360 - 180, 90 - y0 / (double)H * 180, cell);
  for (int k = 0; k < np; k++) fprintf(F, "%s\"%s\": {\"w\": %d, \"h\": %d, \"lon0\": %.6f, \"lat1\": %.6f, \"dlon\": %.6f, \"dlat\": %.6f}", k ? ", " : "", P[k].n, P[k].w, P[k].h, x0 / (double)W * 360 - 180 + P[k].x * cell, 90 - y0 / (double)H * 180 - P[k].y * cell, P[k].w * P[k].b * cell, P[k].h * P[k].b * cell); fprintf(F, "}}\n"); fclose(F); printf("%d pictures, %d steps\n", ia, steps); return 0; }
