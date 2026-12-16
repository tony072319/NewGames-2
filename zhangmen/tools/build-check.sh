#!/bin/bash
# 多人同时写内容时用：加锁后重建 content.js 并跑检查，避免互相覆盖。
# 用法：bash zhangmen/tools/build-check.sh
cd "$(dirname "$0")/.." || exit 1
exec 9>/tmp/zhangmen-build.lock
flock 9
node build-after.mjs && node check.mjs | tail -15 && node links.mjs | tail -15
