#!/bin/sh
# Maakt de downloadbare zip voor de app: public_html/boodschappen/mulkuik-extensie.zip
cd "$(dirname "$0")/.." && rm -f ../public_html/boodschappen/mulkuik-extensie.zip && \
  zip -q -r -X ../public_html/boodschappen/mulkuik-extensie.zip mulkuik-extensie -x 'mulkuik-extensie/maak-zip.sh' && \
  cp ../public_html/boodschappen/mulkuik-extensie.zip ../public_html/mulschappen-ah/mulkuik-extensie.zip && echo "klaar: public_html/boodschappen/ en public_html/mulschappen-ah/mulkuik-extensie.zip"
