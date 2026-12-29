#!/bin/sh
# Pone los cuadros de una grabación en una hoja para mirarlos.  tira.sh carpeta.cuadros salida.jpg [desde] [hasta] [cada] [columnas] [ancho] [recorte ancho:alto:x:y]
D=$1; O=$2; A=${3:-0}; B=${4:-9999}; C=${5:-3}; N=${6:-5}; W=${7:-480}; R=${8:+crop=$8,}
n=$(ls "$D" | wc -l); [ "$B" -ge "$n" ] && B=$((n-1)); T=$(( (B-A)/C+1 )); F=$(( (T+N-1)/N ))
ffmpeg -y -loglevel error -start_number 0 -i "$D/%04d.jpg" -vf "select='between(n,$A,$B)*not(mod(n-$A,$C))',${R}scale=$W:-1,drawtext=text='%{pts\:hms}':fontsize=16:x=6:y=6:fontcolor=white:box=1:boxcolor=black@.6,tile=${N}x$F" -frames:v 1 -q:v 3 "$O"
