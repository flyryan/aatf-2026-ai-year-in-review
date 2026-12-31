#!/bin/bash
# FFmpeg for GitHub's machines. Their nearest Ubuntu server sometimes hangs: on December 30 it took
# 16 of the 20 minutes a job has. So a download gets 90 seconds, and then Ubuntu's main server is asked.
set -u
command -v ffmpeg && command -v ffprobe && exit
fetch(){
  sudo timeout 90 apt-get -qq -o Acquire::Retries=2 -o Acquire::http::Timeout=15 -o Acquire::https::Timeout=15 update &&
  sudo timeout 90 apt-get -qq -o Acquire::Retries=2 -o Acquire::http::Timeout=15 -o Acquire::https::Timeout=15 install -y --no-install-recommends --download-only ffmpeg
}
for try in 1 2 3; do
  if fetch; then
    # Everything is here now, so this part needs no server.
    sudo apt-get -qq install -y --no-install-recommends --no-download ffmpeg && command -v ffmpeg && command -v ffprobe && exit
  fi
  echo "FFmpeg didn't arrive (try $try). Asking Ubuntu's main server."
  # A tab has to stand before the priority: with a space, apt takes it for part of the address.
  [ -f /etc/apt/apt-mirrors.txt ] && printf 'http://archive.ubuntu.com/ubuntu/\tpriority:1\n' | sudo tee /etc/apt/apt-mirrors.txt >/dev/null
  sudo sed -i 's#http://azure\.archive\.ubuntu\.com#http://archive.ubuntu.com#g' /etc/apt/sources.list /etc/apt/sources.list.d/* 2>/dev/null
done
exit 1
