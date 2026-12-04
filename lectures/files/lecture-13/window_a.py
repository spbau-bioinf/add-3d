"""Проверка чисел лекции 13 по карте EMD-2984: заголовок MRC, счетчики узлов, окно А и связность.

Карта: https://ftp.ebi.ac.uk/pub/databases/emdb/structures/EMD-2984/map/emd_2984.map.gz (90 969 436 байт).
Запуск: python3 window_a.py emd_2984.map.gz
Нужен numpy; для проверки связности (последний блок) еще scipy.
Индексы с нуля, порядок осей массива (Z, Y, X), сравнение с уровнем f >= t.
"""
import gzip
import struct
import sys

import numpy as np

_, path = sys.argv
raw = gzip.open(path, "rb").read()
nx, ny, nz, mode = struct.unpack_from("<4i", raw, 0)
mx, = struct.unpack_from("<i", raw, 28)
cella_x, = struct.unpack_from("<f", raw, 40)
mapc = struct.unpack_from("<3i", raw, 64)
nsymbt, = struct.unpack_from("<i", raw, 92)
assert mode == 2 and mapc == (1, 2, 3), "Другая карта: проверьте тип данных и порядок осей"
print("NX NY NZ:", nx, ny, nz, " MX:", mx, " CELLA x, Å:", round(cella_x, 3), " шаг, Å:", round(cella_x / mx, 3))

f = np.frombuffer(raw, "<f4", nx * ny * nz, 1024 + nsymbt).reshape(nz, ny, nx)
print("узлов всего:", f.size)
for t in (0.04, 0.05, 0.06):
    print(f"узлов с f >= {t}:", int((f >= t).sum()))

# Окно А: X 178–182, Y 144–148, срезы Z 145–147 (25 значений на срез).
for z in (145, 146, 147):
    w = f[z, 144:149, 178:183]
    print(f"Z = {z}: f >= 0,05 у {int((w >= 0.05).sum())}, f >= 0,06 у {int((w >= 0.06).sum())} из 25")
    for y, row in zip(range(144, 149), w):
        print(f"  Y = {y}:", " ".join(f"{v:7.4f}" for v in row))

from scipy import ndimage

for name, conn in (("6", 1), ("26", 3)):
    labels, n = ndimage.label(f >= 0.05, structure=ndimage.generate_binary_structure(3, conn))
    sizes = np.bincount(labels.ravel())
    a = labels[146, 146, 179]
    small = int((sizes[1:] <= 10).sum())
    print(f"{name}-связность, уровень 0,05: компонент {n}, компонента окна А - {sizes[a]} узла, "
          f"узлы {[tuple(int(i) for i in p) for p in np.argwhere(labels == a)]} (Z, Y, X); компонент не больше 10 узлов: {small}")

st = ndimage.generate_binary_structure(3, 3)
for t in (0.045, 0.04, 0.0375):
    labels, _ = ndimage.label(f >= t, structure=st)
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    a = labels[146, 146, 179]
    print(f"26-связность, уровень {t}: компонента окна А - {sizes[a]} узлов, крупнейшая - {sizes.max()}")
