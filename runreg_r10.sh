# Regresión completa · informe por archivo: código de salida, ejecutadas, fallidas, retiradas (con motivo en el bruto), excepciones,
# si terminó, y cuántos ok() hay en el código (referencia: los bucles hacen que no coincida exactamente). Salida bruta en /tmp/reg_raw/.
cd /home/claude/qa
L="t_v43.js t_v44.js t_v45.js t_v46.js t_v47.js t_v48.js t_v49.js t_v50.js t_v51.js t_v52.js t_v54.js t_v56.js t_v57.js t_v58.js t_v59.js t_v60.js t_v71.js t_v72.js t_v73.js t_v74.js t_v75.js t_v76.js t_v77samu.js t_v78.js t_v79.js t_v79b.js t_v79d.js t_v79e.js t_v79f.js t_v79hoy.js t_fase0_05c.js t_ola1.js t_ola1b.js t_ola1c.js t_ola1d.js t_ola1e_mes.js t_b2b3.js t_b2r2.js t_rx19.js t_fz2.js t_combos.js t_b2r3.js t_pdf.js t_smoke.js t_recorrido.js t_recorrido_offline.js t_hoy.js t_sync.js t_primera.js t_compat.js t_a11y_hoy.js t_freq.js t_etapa1b.js t_etapa1c.js t_etapa2.js t_audit.js t_aud2.js t_axe.js t_dx68.js t_dxapp66.js t_dxsign.js t_fix.js t_img63.js t_sec1.js t_seq.js t_seq70.js t_tpl.js t_xss.js t_xss2.js t_perf.js"
: > /tmp/reg_r10.txt; rm -rf /tmp/reg_raw; mkdir -p /tmp/reg_raw
echo "archivo | salida | ejecutadas | fallidas | retiradas | excepciones | terminó | ok() en el código" >> /tmp/reg_r10.txt
line(){ f=$1; ec=$2; out=$3; src=$4
  lr=$(echo "$out" | grep -o 'LIB-RESUMEN.*' | tail -1)
  if [ -n "$lr" ]; then ej=$(echo "$lr"|sed 's/.*ejecutadas=\([0-9]*\).*/\1/'); fa=$(echo "$lr"|sed 's/.*fallidas=\([0-9]*\).*/\1/'); ex=$(echo "$lr"|sed 's/.*excepciones=\([0-9]*\).*/\1/')
  else ok=$(echo "$out"|grep -c '^OK'); fa=$(echo "$out"|grep -c '^FAIL'); ej=$((ok+fa)); ex=$(echo "$out"|grep -ci 'excepción\|TimeoutError'); fi
  re=$(echo "$out"|grep -c '^RETIRADO'); sites=$(grep -o '\bok(' "$src" | wc -l)
  if [ "$ex" = "0" ] && { [ "$ec" = "0" ] || [ "$fa" != "0" ]; }; then te=sí; else te=NO; fi
  [ "$ej" = "0" ] && [ "$ex" = "0" ] && te="sí (formato propio: $(echo "$out"|grep -v LIB-RESUMEN|tail -1|cut -c1-70))"
  echo "$f | $ec | $ej | $fa | $re | $ex | $te | $sites" >> /tmp/reg_r10.txt
  echo "$out" | grep -E '^FAIL|EXCEPCIÓN' | sed "s#^#    [$f] #" | cut -c1-300 >> /tmp/reg_r10.txt; }
for t in $L; do out=$(TZ=America/Santiago SITE=/home/claude/ascenso timeout 1300 node $t 2>&1); ec=$?; echo "$out" > /tmp/reg_raw/$t.txt; line "$t" "$ec" "$out" "/home/claude/qa/$t"; done
for v in "DATA=ficticio FICT=con" "DATA=ficticio FICT=sin"; do out=$(env $v TZ=America/Santiago SITE=/home/claude/ascenso OUT=/tmp/inf_reg.pdf timeout 900 node t_pdf.js 2>&1); ec=$?; n="t_pdf.js[$(echo $v|tr ' ' ',')]"; echo "$out" > "/tmp/reg_raw/$n.txt"; line "$n" "$ec" "$out" /home/claude/qa/t_pdf.js; done
rm -rf /tmp/broot && mkdir -p /tmp/broot && cp -r /home/claude/ascenso /tmp/broot/ascenso && rm -rf /tmp/broot/ascenso/.git
out=$(BROOT=/tmp/broot TZ=America/Santiago timeout 300 node t_beta.js 2>&1); ec=$?; echo "$out" > /tmp/reg_raw/t_beta.js.txt; line t_beta.js "$ec" "$out" /home/claude/qa/t_beta.js
cd /home/claude/sectest && for t in t_push.js t_push2.js t_rxdias.js t_sql.js t_compat_sql.js t_pushcore.mjs; do out=$(timeout 600 node $t 2>&1); ec=$?; echo "$out" > /tmp/reg_raw/sectest_$t.txt; line "sectest/$t" "$ec" "$out" "/home/claude/sectest/$t"; done
# v78 real con lo que le entrega el SQL preparado (depende de sectest/t_compat_sql.js, que escribe /tmp/v78_view.json)
rm -rf /tmp/v78site && mkdir -p /tmp/v78site && git -C /home/claude/ascenso archive e292dd7 | tar -x -C /tmp/v78site
cd /home/claude/qa && out=$(TZ=America/Santiago timeout 600 node t_v78view.js 2>&1); ec=$?; echo "$out" > /tmp/reg_raw/t_v78view.js.txt; line t_v78view.js "$ec" "$out" /home/claude/qa/t_v78view.js
echo "" >> /tmp/reg_r10.txt; echo "OMITIDOS (con motivo):" >> /tmp/reg_r10.txt; cat /tmp/omitidos.txt >> /tmp/reg_r10.txt
echo "REV app $(git -C /home/claude/ascenso rev-parse --short HEAD) $(git -C /home/claude/ascenso status --porcelain | grep -q . && echo '(con cambios sin commit)')" >> /tmp/reg_r10.txt
echo "REV pruebas $(git -C /tmp/qac rev-parse --short HEAD)" >> /tmp/reg_r10.txt
echo FIN >> /tmp/reg_r10.txt
