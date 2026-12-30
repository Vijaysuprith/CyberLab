def _image_ok(image):
    if not image:
        return False
    if "@sha256:" in image:          # pinned by digest
        return True
    last = image.rsplit("/", 1)[-1]  # a registry port like :5000 sits before the last /
    if ":" not in last:
        return False                 # no tag means Kubernetes uses "latest"
    return last.rsplit(":", 1)[1] not in ("", "latest")


def _resources_ok(c):
    res = c.get("resources") or {}
    for part in ("requests", "limits"):
        values = res.get(part) or {}
        if not values.get("cpu") or not values.get("memory"):
            return False
    return True


def _non_root(pod_sc, c):
    sc = c.get("securityContext") or {}
    non_root = sc.get("runAsNonRoot", pod_sc.get("runAsNonRoot"))
    user = sc.get("runAsUser", pod_sc.get("runAsUser"))
    return non_root is True and user != 0


def check_deployment(manifest):
    """Return a sorted list of problem codes for a Deployment manifest."""
    problems = set()
    if manifest.get("kind") != "Deployment":
        problems.add("not-a-deployment")
    spec = manifest.get("spec") or {}
    if spec.get("replicas", 1) < 2:  # Kubernetes defaults a missing replicas to 1
        problems.add("replicas")

    template = spec.get("template") or {}
    labels = (template.get("metadata") or {}).get("labels") or {}
    match = (spec.get("selector") or {}).get("matchLabels") or {}
    if not match or any(labels.get(k) != v for k, v in match.items()):
        problems.add("selector")

    pod = template.get("spec") or {}
    pod_sc = pod.get("securityContext") or {}
    for c in pod.get("containers") or []:
        name = c.get("name", "?")
        if not _image_ok(c.get("image", "")):
            problems.add("image-tag:" + name)
        if not _resources_ok(c):
            problems.add("resources:" + name)
        if not c.get("livenessProbe"):
            problems.add("liveness:" + name)
        if not c.get("readinessProbe"):
            problems.add("readiness:" + name)
        if not _non_root(pod_sc, c):
            problems.add("run-as-root:" + name)
    return sorted(problems)
