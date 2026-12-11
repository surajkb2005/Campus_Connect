#!/usr/bin/env bash
# Runs ON the Azure VM. GitHub Actions copies it over and executes it via SSH.
# Pulls the production/main branch, rebuilds only the images that changed,
# imports them into k3s and restarts the matching deployments.
set -euo pipefail

REPO_DIR="$HOME/Campus_Connect"
BRANCH="production/main"
NS="campus-connect"
SECRETS_BACKUP="$HOME/campus-connect-secrets.yaml"
STATE_FILE="$HOME/.campus-connect-last-deployed-sha"
FORCE_ALL="${FORCE_ALL:-false}"
BACKEND=(user-service club-service event-service registration-service api-gateway)

kc() { sudo k3s kubectl "$@"; }
log() { echo; echo "==> $*"; }
die() { echo "ERROR: $*" >&2; exit 1; }

[ -d "$REPO_DIR/.git" ] || die "Repo not found at $REPO_DIR"
[ -s "$SECRETS_BACKUP" ] || die "Missing $SECRETS_BACKUP. Create it first: cp $REPO_DIR/k8s/secrets.yaml $SECRETS_BACKUP"
if grep -q "REPLACE_WITH" "$SECRETS_BACKUP"; then
  die "$SECRETS_BACKUP still has placeholder values. Put the real secrets in it."
fi

log "Making sure swap is on"
sudo swapon /swapfile 2>/dev/null || true
if [ -f /swapfile ] && ! grep -q '^/swapfile' /etc/fstab; then
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

cd "$REPO_DIR"

if [ -f "$STATE_FILE" ]; then
  LAST_SHA="$(cat "$STATE_FILE")"
else
  LAST_SHA="$(git rev-parse HEAD)"
fi

log "Fetching origin/$BRANCH"
git fetch origin "$BRANCH"
git checkout -f -B "$BRANCH" "origin/$BRANCH"
NEW_SHA="$(git rev-parse HEAD)"
echo "Last deployed: $LAST_SHA"
echo "Now deploying: $NEW_SHA"

# The repo only holds placeholder secrets. Put the real ones back.
cp "$SECRETS_BACKUP" k8s/secrets.yaml

BUILD_BACKEND=()
BUILD_FRONTEND=false
APPLY_K8S=false

if [ "$FORCE_ALL" = "true" ] || ! git cat-file -e "${LAST_SHA}^{commit}" 2>/dev/null; then
  log "Full rebuild (forced, or last deployed commit unknown)"
  BUILD_BACKEND=("${BACKEND[@]}")
  BUILD_FRONTEND=true
  APPLY_K8S=true
else
  CHANGED="$(git diff --name-only "$LAST_SHA" "$NEW_SHA" || true)"
  echo "Changed files:"
  echo "${CHANGED:-<none>}"

  SVC_RE="$(IFS='|'; echo "${BACKEND[*]}")"
  OTHER_SVC="$(grep '^services/' <<<"$CHANGED" | grep -vE "^services/($SVC_RE)/" || true)"

  if [ -n "$OTHER_SVC" ]; then
    echo "Shared file under services/ changed, rebuilding all backend services"
    BUILD_BACKEND=("${BACKEND[@]}")
  else
    for svc in "${BACKEND[@]}"; do
      if grep -q "^services/$svc/" <<<"$CHANGED"; then
        BUILD_BACKEND+=("$svc")
      fi
    done
  fi

  if grep -q '^frontend/' <<<"$CHANGED"; then BUILD_FRONTEND=true; fi
  if grep -q '^k8s/' <<<"$CHANGED"; then APPLY_K8S=true; fi
fi

if [ "${#BUILD_BACKEND[@]}" -eq 0 ] && [ "$BUILD_FRONTEND" = false ] && [ "$APPLY_K8S" = false ]; then
  log "Nothing to deploy. No service, frontend or k8s files changed."
  echo "$NEW_SHA" > "$STATE_FILE"
  exit 0
fi

build_image() {
  local name="$1" context="$2" image="campusconnect-$1:latest"
  log "Building $image"
  sudo docker build -t "$image" "$context"
  log "Importing $image into k3s"
  sudo docker save "$image" | sudo k3s ctr images import -
}

RESTART=()

# Build one at a time (Maven is heavy). A build failure stops here, before the cluster is touched.
for svc in "${BUILD_BACKEND[@]}"; do
  build_image "$svc" "services/$svc"
  RESTART+=("$svc")
done

if [ "$BUILD_FRONTEND" = true ]; then
  build_image frontend frontend
  RESTART+=("frontend")
fi

if [ "$APPLY_K8S" = true ]; then
  log "Applying Kubernetes manifests"
  kc apply -k k8s/
fi

for d in "${RESTART[@]}"; do
  log "Restarting $d"
  kc rollout restart "deployment/$d" -n "$NS"
done

for d in "${RESTART[@]}"; do
  log "Waiting for $d"
  kc rollout status "deployment/$d" -n "$NS" --timeout=600s
done

log "Pod status"
kc get pods -n "$NS"

echo "$NEW_SHA" > "$STATE_FILE"

log "Cleaning up old images"
sudo docker image prune -f >/dev/null || true
sudo k3s crictl rmi --prune >/dev/null 2>&1 || true

log "Deploy finished: $NEW_SHA"