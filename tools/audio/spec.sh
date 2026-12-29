#!/bin/bash
# spec.sh out.png a.wav b.wav ...   a wall of spectrograms, 40 Hz to 10 kHz, log scale, left to right then down
o="$1"; shift; a=(); f=""; n=0; l=""
W=${W:-420}; H=${H:-300}; C=${C:-4}
for x in "$@"; do a+=(-i "$x"); f+="[${n}:a]aformat=channel_layouts=mono,showspectrumpic=s=${W}x${H}:legend=0:scale=log:fscale=log:drange=80:start=40:stop=10000[s${n}];"; l+="[s${n}]"; n=$((n+1)); done
if [ $n = 1 ]; then ffmpeg -v error -y "${a[@]}" -filter_complex "${f%;}" -map "[s0]" -frames:v 1 "$o"; else ffmpeg -v error -y "${a[@]}" -filter_complex "${f}${l}xstack=inputs=${n}:grid=${C}x$(( (n+C-1)/C )):fill=black" -frames:v 1 "$o"; fi
