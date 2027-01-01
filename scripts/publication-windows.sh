#!/usr/bin/env bash
# Entrée : les deux fichiers vérifiés par le job Windows du même workflow.
set -euo pipefail
[[ "$GITHUB_REF" == refs/heads/main && "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ ]]
repo="repos/$GH_REPO"
base="https://github.com/$GH_REPO/releases"
tag="windows-${GITHUB_SHA:0:7}"
version=$(jq -er .version package.json)
cd portables
client="Quai-07-Client-v${version}-Windows-x64.exe"
server="Quai-07-Serveur-v${version}-Windows-x64.exe"
files=(*.exe)
if [[ ${#files[@]} != 2 || ! -s "$client" || ! -s "$server" ]]; then
  echo "Publication refusée. Les deux fichiers attendus sont $client et $server." >&2
  exit 1
fi
sha256sum "$client" "$server" > SHA256SUMS
{
  echo "Windows x64 · v$version · $tag"
  echo
  echo "Installez le [jeu]($base/download/$tag/$client) sur chaque PC et le [serveur dédié]($base/download/$tag/$server) sur le PC hôte si nécessaire."
  echo
  echo 'Empreintes SHA-256'
  echo '~~~'
  cat SHA256SUMS
  echo '~~~'
} > notes.md

check_head() {
  local head
  head=$(gh api "$repo/git/ref/heads/main" --jq .object.sha)
  if [[ "$head" != "$GITHUB_SHA" ]]; then
    echo "La branche main a avancé. Publication ignorée."
    exit 0
  fi
}

check_head
# Une relance peut reprendre un brouillon abandonné, sans écraser une publication publique.
id=$(gh api "$repo/releases?per_page=100" --jq ".[] | select(.tag_name == \"$tag\") | .id")
if [[ -z "$id" ]]; then
  id=$(gh api "$repo/releases" -f tag_name="$tag" -f target_commitish="$GITHUB_SHA" \
    -f name="Quai 07 · v$version · Windows ${GITHUB_SHA:0:7}" -F draft=true --jq .id)
fi
[[ "$id" =~ ^[0-9]+$ ]]
release="$repo/releases/$id"
gh api "$release" > release.json
jq -e --arg sha "$GITHUB_SHA" '.target_commitish == $sha and (.prerelease | not)' release.json >/dev/null
if jq -e .draft release.json >/dev/null; then
  gh release upload "$tag" "$client" "$server" --clobber
  gh api "$release" > release.json
  jq -e '.draft and (.assets | length == 2)' release.json >/dev/null
  while read -r hash file; do
    jq -e --arg name "$file" --arg digest "sha256:$hash" \
      --argjson size "$(stat -c %s "$file")" \
      '.assets[] | select(.name == $name) | .state == "uploaded" and .size == $size and .digest == $digest' \
      release.json >/dev/null
  done < SHA256SUMS
  check_head
  gh api --method PATCH "$release" -F body=@notes.md -F draft=false -f make_latest=true --silent
else
  # Une recompilation peut avoir d’autres horodatages. Recontrôler les fichiers déjà diffusés.
  echo "Publication existante, vérification des deux téléchargements."
fi

# Les redirections /latest peuvent rester brièvement sur le tag précédent.
for delay in 0 3 6 12 24 48; do
  sleep "$delay"
  check_head
  if gh api "$repo/releases/latest" > latest.json &&
    jq -e --argjson id "$id" '.id == $id and (.assets | length == 2)' latest.json >/dev/null; then
    break
  fi
done
jq -e --argjson id "$id" '.id == $id and (.assets | length == 2)' latest.json >/dev/null
for file in "$client" "$server"; do
  digest=$(jq -er --arg name "$file" '.assets[] | select(.name == $name) | .digest' latest.json)
  [[ "$digest" =~ ^sha256:[a-f0-9]{64}$ ]]
  url="$base/download/$tag/$file"
  echo "Contrôle du lien direct · $url"
  for delay in 0 5 10 20 40; do
    sleep "$delay"
    if curl -fsSL --max-time 180 "$url" -o "$file.download" &&
      echo "${digest#sha256:}  $file.download" | sha256sum --check; then
      break
    fi
    if [[ $delay == 40 ]]; then exit 1; fi
  done
done
