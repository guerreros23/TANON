#!/bin/sh
# Une varias grabaciones en un solo vídeo de 1280x720; las del móvil van centradas.  junta.sh salida.mp4 a.mp4 b.mp4 …
O=$1; shift; I=""; F=""; n=0
for v in "$@"; do I="$I -i $v"; F="$F[$n:v]scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x1a100b,setsar=1,fps=30[v$n];[$n:a]aresample=44100[a$n];"; n=$((n+1)); done
i=0; while [ $i -lt $n ]; do F="$F[v$i][a$i]"; i=$((i+1)); done
ffmpeg -y -loglevel error $I -filter_complex "${F}concat=n=$n:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 26 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$O"
