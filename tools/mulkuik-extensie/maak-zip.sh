#!/bin/sh
# Maakt de downloadbare zip voor Smulmul: public_html/smulmul/mulkuik-extensie.zip
# (De oude app public_html/boodschappen houdt zijn eigen, oudere zip.)
cd "$(dirname "$0")/.." && rm -f ../public_html/smulmul/mulkuik-extensie.zip && \
  zip -q -r -X ../public_html/smulmul/mulkuik-extensie.zip mulkuik-extensie -x 'mulkuik-extensie/maak-zip.sh' && \
  echo "klaar: public_html/smulmul/mulkuik-extensie.zip"
