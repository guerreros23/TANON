import sys
from PIL import Image
n=int(sys.argv[2]); fs=sys.argv[3:]; ims=[Image.open('out/'+f+'.png').convert('RGBA') for f in fs]; w=max(i.width for i in ims);h=max(i.height for i in ims)
W=Image.new('RGBA',(w*n,h*((len(ims)+n-1)//n)),(38,92,112,255))
for i,m in enumerate(ims): W.alpha_composite(m,(w*(i%n),h*(i//n)))
W.convert('RGB').save(sys.argv[1])
