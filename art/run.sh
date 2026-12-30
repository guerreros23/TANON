# Rehace todos los dibujos. Despues, para pasarlos al juego: python3 pack.py
# y python3 laminas.py vuelo suelo fuego reposo posado tropa llama humo torre muralla mercado cuartel templo canon bichos espia carreta caras gigante barco
# Los de siempre son unos 15 minutos con 2 nucleos; el tercer grupo, el de las animaciones, tarda bastante mas
B=${B:-/home/claude/bvenv/bin/python}
( $B tiles.py bosque:0 bosque:1 bosque:2 cantera:0 cantera:1 cantera:2 campo:0 campo:1 campo:2 prado:0 prado:1 prado:2 circulo:0 circulo:1 circulo:2 guarida:0; $B island.py 2; $B island.py 3; $B island.py 4 ) > r1.log 2>&1 &
( $B pieces.py v:0 v:1 v:2 v:3 v:4 v:5 v:6 v:7 c:0 c:1 c:2 c:3 c:4 c:5 c:6 c:7 r:0 r:1 r:2 r:3 r:4 r:5 r:6 r:7 e:muralla e:mercado e:torre e:cuartel e:templo e:canon s:0 s:1 s:2 s:3 s:4 s:5 s:6 s:7 a tok ) > r2.log 2>&1 &
( $B dragon.py v:-90 v:-60 v:-30 v:0 v:30 v:60 v:90 t l s z h r b p; $B tropa.py s e o b j c; $B roto.py torre muralla mercado cuartel templo canon; $B humo.py; $B bichos.py oveja langosta espia carreta; $B caras.py; $B gigante.py g; $B gigante.py carta; $B barco.py h c:0 c:1 c:2 c:3 c:4 c:5 c:6 c:7 i cofre traicion piratas ) > r3.log 2>&1 &
wait; echo listo > done.txt
