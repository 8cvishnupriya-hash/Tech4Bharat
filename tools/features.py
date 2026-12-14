import sys, glob, os, csv, json
import numpy as np, scipy.io as sio
from scipy.stats import kurtosis
from scipy.signal import welch
root = sys.argv[1]; out = sys.argv[2]
files = sorted(glob.glob(os.path.join(root, 'vibrationData', '*.mat')))
temps = list(csv.reader(open(glob.glob(os.path.join(root,'*_meanTemperatures.csv'))[0])))[1:]
ops = list(csv.reader(open(glob.glob(os.path.join(root,'*_operatingConditions.csv'))[0])))[1:]
FS = 128000; G = 10.0
rows = []
for i, f in enumerate(files):
    m = sio.loadmat(f)
    x = m['accHorizFrontal_C'].ravel() * G
    x = x - x.mean()
    rms = float(np.sqrt(np.mean(x**2)))
    pk = float(np.max(np.abs(x)))
    fr, p = welch(x, fs=FS, nperseg=8192)
    band = lambda a,b: float(np.sqrt(np.trapezoid(p[(fr>=a)&(fr<b)], fr[(fr>=a)&(fr<b)])))
    r = dict(i=i+1, file=os.path.basename(f), t=temps[i][0] if i < len(temps) else '',
             rms=rms, peak=pk, crest=pk/rms, kurt=float(kurtosis(x, fisher=False)),
             b_low=band(10,1000), b_mid=band(1000,5000), b_high=band(5000,20000),
             temp=float(temps[i][1]) if i < len(temps) else None,
             room=float(temps[i][3]) if i < len(temps) else None,
             speed=float(ops[i][6]) if i < len(ops) else None,
             load=float(ops[i][4]) + float(ops[i][2]) if i < len(ops) else None)
    rows.append(r)
json.dump(rows, open(out, 'w'))
print(len(rows), 'windows')
