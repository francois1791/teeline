#!/bin/bash
# PROVISOIRE : le code compile-t-il pour une vraie montre ? S'arrête là sinon. Essai 3.
D="ios/App/TeeLineMontre Watch App"
xcrun -sdk watchos swiftc -typecheck -parse-as-library -swift-version 5 -target arm64_32-apple-watchos11.0 "$D"/*.swift > /tmp/c.txt 2>&1; R=$?
grep -E "error|warning" /tmp/c.txt | sort -u | head -60
[ $R = 0 ] && echo "MONTRE : compile" || echo "MONTRE : NE COMPILE PAS"
exit $R
