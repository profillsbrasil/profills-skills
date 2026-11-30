#!/usr/bin/env bash
# Extrai as skills e os evals de um ref git num layout só: <destino>/skills/<skill>/ e <destino>/evals/<skill>/.
# Uso: bash evals/snapshot-baseline.sh <repo> <ref> <destino>   (refazer no mesmo destino troca as pastas)
# Acha os três layouts que o histórico tem: skills/<s>/evals, plugins/profills/skills/<s>/evals e evals/<s>.
# Com plugins/profills/ no ref, o plugin inteiro vai para <destino>/plugin/, para os caminhos que as skills
# fazem a partir da própria pasta (../../scripts/, ../../docs/harness/) acharem os arquivos daquele ref.
# Num ref de antes dos renomeios de 2026-11-30, monta também as pastas com os nomes novos (ver o fim do script).
# Imprime a pasta das skills, que é o campo snapshot do runner.
set -euo pipefail
repo=$1 ref=$2 destino=$3

rm -rf "$destino/skills" "$destino/plugin" "$destino/evals"
mkdir -p "$destino"
tmp=$(mktemp -d "$destino/.tmp-XXXX")
if git -C "$repo" cat-file -e "$ref:plugins/profills/skills" 2>/dev/null; then
  git -C "$repo" archive "$ref" plugins/profills | tar -x -C "$tmp"
  mv "$tmp/plugins/profills" "$destino/plugin"
  pasta_skills="$destino/plugin/skills"
else
  git -C "$repo" archive "$ref" skills | tar -x -C "$tmp"
  mv "$tmp/skills" "$destino/skills"
  pasta_skills="$destino/skills"
fi

mkdir -p "$destino/evals"
if git -C "$repo" cat-file -e "$ref:evals" 2>/dev/null; then
  git -C "$repo" archive "$ref" evals | tar -x -C "$tmp"
  for d in "$tmp"/evals/*/; do
    mv "$d" "$destino/evals/"
  done
else
  for d in "$pasta_skills"/*/evals; do
    [ -d "$d" ] || continue
    mv "$d" "$destino/evals/$(basename "$(dirname "$d")")"
  done
fi
rm -rf "$tmp"

# Ref de antes dos renomeios de 2026-11-30: monta, ao lado das pastas antigas, as pastas com os nomes novos,
# para o runner achar <snapshot>/<skill nova>/. As antigas ficam, porque as skills daquele ref se invocam e
# se leem pelos nomes antigos (../profills-setup/scripts/mapa.js). Ref já renomeado não passa por aqui.
# A identidade foi renomeada duas vezes (profills-voz → voz → identidade): o par voz:profills-voz vem antes,
# para o par identidade:voz achar a voz também num ref do primeiro renomeio.
for par in criar-post:profills-post pautas:profills-boletim preparar:profills-setup voz:profills-voz navegador:profills-navegador identidade:voz; do
  novo=${par%%:*} antigo=${par#*:}
  if [ ! -e "$pasta_skills/$novo" ] && [ -d "$pasta_skills/$antigo" ]; then
    cp -a "$pasta_skills/$antigo" "$pasta_skills/$novo"
  fi
done
# A acompanhar junta a profills-radar (passo lista) e a profills-garimpo (passo coleta). O SKILL.md abaixo
# só escolhe o passo, como a porta da acompanhar faz; o corpo de cada passo é o SKILL.md antigo, intacto.
a="$pasta_skills/acompanhar"
if [ ! -e "$a" ] && [ -d "$pasta_skills/profills-radar" ] && [ -d "$pasta_skills/profills-garimpo" ]; then
  mkdir -p "$a"
  for antigo in profills-radar profills-garimpo; do
    for sub in references assets scripts; do
      [ -d "$pasta_skills/$antigo/$sub" ] || continue
      mkdir -p "$a/$sub"
      cp -a "$pasta_skills/$antigo/$sub/." "$a/$sub/"
    done
  done
  cp "$pasta_skills/profills-radar/SKILL.md" "$a/lista.md"
  cp "$pasta_skills/profills-garimpo/SKILL.md" "$a/coleta.md"
  cat > "$a/SKILL.md" <<'FIM'
---
name: acompanhar
description: Baseline montado pelo evals/snapshot-baseline.sh com a profills-radar e a profills-garimpo de um ref anterior ao renomeio de 2026-11-30.
---

# acompanhar (baseline)

Esta pasta junta duas skills de antes do renomeio. Pedido sobre a lista de empresas (adicionar, remover, atualizar, listar, importar planilha) ou sem `selection.md` da rodada: leia `lista.md`, que é o SKILL.md da profills-radar daquele ref, e siga. Pedido de ver o que as empresas postam (catalogar, monitorar, leitura de tendência): leia `coleta.md`, que é o SKILL.md da profills-garimpo, e siga. Os caminhos relativos dos dois valem a partir desta pasta, e as skills que eles invocam estão ao lado, com os nomes antigos.
FIM
fi
echo "$pasta_skills"
