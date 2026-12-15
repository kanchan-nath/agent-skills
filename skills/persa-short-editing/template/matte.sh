#!/bin/bash
# Chunked RVM matte -> gray alpha.mkv. Chunks keep peak PNG usage ~1.6GB (disk is tight).
set -e
export PATH="$HOME/.nvm/versions/node/v24.18.0/bin:$HOME/.local/bin:$PATH"
cd "$(dirname "$0")"
source ~/.cache/nextphase/rvm_env/bin/activate
SK=../../.claude/skills/persa-short-editing/scripts
NF=$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 assets/recording.mp4)
CH=700
mkdir -p work/alpha_parts
rm -f work/alpha_parts/*.mkv
i=0
for (( s=0; s<NF; s+=CH )); do
  n=$(( NF - s )); [ $n -gt $CH ] && n=$CH
  rm -rf work/frames_rvm; mkdir -p work/frames_rvm
  echo "=== chunk $i  start=$s  frames=$n ==="
  python "$SK/rvm-matte.py" --src assets/recording.mp4 --out work/frames_rvm \
         --frames "$n" --start "$s" --downsample 0.4
  ffmpeg -v error -y -framerate 30 -i work/frames_rvm/%05d.png \
         -vf "alphaextract,format=gray" -c:v ffv1 -level 3 "work/alpha_parts/p$(printf %02d $i).mkv"
  rm -rf work/frames_rvm
  i=$(( i + 1 ))
done
(cd work/alpha_parts && ls p*.mkv | sed "s|^|file '|;s|$|'|" > list.txt)
ffmpeg -v error -y -f concat -safe 0 -i work/alpha_parts/list.txt -c copy assets/alpha.mkv
echo "DONE alpha.mkv"
ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 assets/alpha.mkv
